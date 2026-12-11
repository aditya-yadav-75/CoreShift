import { calculateLegacyCobolOutput } from './legacyEngine.js';
import { calculateModernCoreOutput } from './modernEngine.js';
import { formatPaiseINR } from './money.js';
import type {
  AccountCalculationInput,
  AccountReconciliationComparison,
  ReconciliationRunOptions,
} from './types.js';

/**
 * Compares independent Legacy COBOL and Modern CoreShift calculation outputs.
 * Enforces zero unexplained financial difference: even a 1-paisa variance is flagged
 * as MISMATCH unless covered by an explicitly authorized rounding rule.
 */
export function reconcileAccount(
  input: AccountCalculationInput,
  options: ReconciliationRunOptions
): AccountReconciliationComparison {
  const legacy = calculateLegacyCobolOutput(input, options.simulateQuirks);
  const modern = calculateModernCoreOutput(input);

  const diffInterestPaise = modern.interestPaise - legacy.interestPaise;
  const diffPenaltyPaise = modern.penaltyPaise - legacy.penaltyPaise;
  const diffEodPaise = modern.endOfDayBalancePaise - legacy.endOfDayBalancePaise;

  const absEodDiff = diffEodPaise < 0n ? -diffEodPaise : diffEodPaise;

  if (diffInterestPaise === 0n && diffPenaltyPaise === 0n && diffEodPaise === 0n) {
    return {
      accountId: input.accountId,
      accountNumber: input.accountNumber,
      productCode: input.productCode,
      legacy,
      modern,
      diffInterestPaise,
      diffPenaltyPaise,
      diffEodPaise,
      status: 'MATCHED',
      errorCategory: 'NONE',
      authorizedRuleApplied: false,
      explanation: 'Zero-paisa exact match across interest, penalty, and EOD balance.',
    };
  }

  // Classify root cause of discrepancy
  if (
    diffPenaltyPaise === 0n &&
    absEodDiff === 1n &&
    legacy.appliedRounding !== modern.appliedRounding &&
    legacy.appliedDayBasis === modern.appliedDayBasis
  ) {
    const isAuthorizedHalfEvenVsHalfUp =
      options.allowAuthorizedRounding &&
      legacy.appliedRounding === 'HALF_UP' &&
      modern.appliedRounding === 'HALF_EVEN';

    if (isAuthorizedHalfEvenVsHalfUp) {
      return {
        accountId: input.accountId,
        accountNumber: input.accountNumber,
        productCode: input.productCode,
        legacy,
        modern,
        diffInterestPaise,
        diffPenaltyPaise,
        diffEodPaise,
        status: 'AUTHORIZED_ROUNDING',
        errorCategory: 'ROUNDING_VARIANCE',
        authorizedRuleApplied: true,
        explanation:
          '1-paisa midpoint difference explained by authorized Rule RBI-RND-01 (COBOL ROUNDED HALF_UP vs Modern HALF_EVEN).',
      };
    }

    return {
      accountId: input.accountId,
      accountNumber: input.accountNumber,
      productCode: input.productCode,
      legacy,
      modern,
      diffInterestPaise,
      diffPenaltyPaise,
      diffEodPaise,
      status: 'MISMATCH',
      errorCategory: 'ROUNDING_VARIANCE',
      authorizedRuleApplied: false,
      explanation: `Flagged 1-paisa rounding divergence (${legacy.appliedRounding} vs ${modern.appliedRounding}) without active rounding waiver.`,
    };
  }

  if (diffPenaltyPaise !== 0n) {
    return {
      accountId: input.accountId,
      accountNumber: input.accountNumber,
      productCode: input.productCode,
      legacy,
      modern,
      diffInterestPaise,
      diffPenaltyPaise,
      diffEodPaise,
      status: 'MISMATCH',
      errorCategory: 'PENALTY_THRESHOLD_MISMATCH',
      authorizedRuleApplied: false,
      explanation: `Penalty mismatch of ${formatPaiseINR(diffPenaltyPaise)}: legacy ${legacy.ruleTrace.join(' | ')} vs modern ${modern.ruleTrace.join(' | ')}.`,
    };
  }

  if (legacy.appliedDayBasis !== modern.appliedDayBasis || input.hasLegacyQuirk) {
    return {
      accountId: input.accountId,
      accountNumber: input.accountNumber,
      productCode: input.productCode,
      legacy,
      modern,
      diffInterestPaise,
      diffPenaltyPaise,
      diffEodPaise,
      status: 'MISMATCH',
      errorCategory: 'LEGACY_QUIRK_UNDOCUMENTED',
      authorizedRuleApplied: false,
      explanation: `Undocumented legacy rule divergence (${formatPaiseINR(diffEodPaise)}): ${legacy.ruleTrace[0] ?? 'COBOL patch'}.`,
    };
  }

  return {
    accountId: input.accountId,
    accountNumber: input.accountNumber,
    productCode: input.productCode,
    legacy,
    modern,
    diffInterestPaise,
    diffPenaltyPaise,
    diffEodPaise,
    status: 'MISMATCH',
    errorCategory: diffInterestPaise !== 0n ? 'INTEREST_RULE_DRIFT' : 'EOD_BALANCE_MISMATCH',
    authorizedRuleApplied: false,
    explanation: `Unexplained EOD variance of ${formatPaiseINR(diffEodPaise)} detected during parallel run.`,
  };
}

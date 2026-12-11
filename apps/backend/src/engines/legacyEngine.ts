import { computeInterestPaise, type RoundingMode } from './money.js';
import type { AccountCalculationInput, EngineCalculationOutput } from './types.js';

/**
 * Independent Legacy COBOL Core Banking Calculation Engine (1989–2004 semantics).
 * Simulates mainframe COMP-3 fixed-point arithmetic, undocumented heritage patches,
 * and COBOL ROUNDED vs DIVIDE truncation behaviour without sharing modern domain logic.
 */
export function calculateLegacyCobolOutput(
  input: AccountCalculationInput,
  simulateQuirks: boolean
): EngineCalculationOutput {
  const ruleTrace: string[] = [];
  let appliedDayBasis = 365;
  let appliedRounding: RoundingMode = 'HALF_UP'; // COBOL ROUNDED default

  // Legacy COBOL check: CLOSED / FROZEN accounts earn zero interest & zero penalty
  if (input.accountStatus === 'CLOSED' || input.accountStatus === 'FROZEN') {
    ruleTrace.push(`COBOL-STAT-01: Account status ${input.accountStatus} skips EOD accrual`);
    return {
      engineName: 'LEGACY_COBOL_SIM',
      interestPaise: 0n,
      penaltyPaise: 0n,
      endOfDayBalancePaise: input.principalPaise,
      appliedDayBasis,
      appliedRounding,
      ruleTrace,
    };
  }

  // Simulate undocumented COBOL patch behaviours discovered during reverse engineering
  if (simulateQuirks && input.hasLegacyQuirk && input.legacyQuirkCode === 'COBOL_DIV_TRUNCATE') {
    appliedRounding = 'TRUNCATE';
    ruleTrace.push('PATCH-1994: Unrounded COBOL DIVIDE truncates fractional paise');
  } else if (simulateQuirks && input.hasLegacyQuirk && input.legacyQuirkCode === 'COBOL_360_BASIS') {
    appliedDayBasis = 360;
    ruleTrace.push('PATCH-1996: Heritage 360-day commercial basis applied for P14');
  } else if (input.roundingPolicy === 'HALF_EVEN') {
    // Unless flagged as truncation quirk, COBOL ROUNDED behaves as HALF_UP
    appliedRounding = 'HALF_UP';
    ruleTrace.push('COBOL-RND-STD: Fixed-point ROUNDED (half away from zero)');
  }

  let interestPaise = 0n;
  if (input.accountStatus === 'ACTIVE' && input.principalPaise > 0n) {
    interestPaise = computeInterestPaise(
      input.principalPaise,
      input.annualRateBps,
      input.accrualDays,
      appliedRounding,
      appliedDayBasis
    );
    ruleTrace.push(
      `COBOL-INT-01: ${input.annualRateBps} bps for ${input.accrualDays}d / ${appliedDayBasis}d`
    );
  } else if (
    simulateQuirks &&
    input.accountStatus === 'DORMANT' &&
    input.hasLegacyQuirk &&
    input.legacyQuirkCode === 'DORMANT_ACCRUAL_LEAK' &&
    input.principalPaise > 0n
  ) {
    // Undocumented 1999 bug: dormant accounts still receive 1-day residual accrual
    interestPaise = computeInterestPaise(
      input.principalPaise,
      input.annualRateBps,
      1,
      appliedRounding,
      appliedDayBasis
    );
    ruleTrace.push('BUG-1999: Dormant flag ignored in batch EOD sub-routine (1d leak)');
  } else {
    ruleTrace.push(`COBOL-INT-00: Zero interest for status ${input.accountStatus}`);
  }

  // Legacy minimum-balance penalty evaluation (only on ACTIVE/OVERDRAWN unless legacy dormant bug active)
  let penaltyPaise = 0n;
  const eligibleForPenalty =
    input.accountStatus === 'ACTIVE' ||
    input.accountStatus === 'OVERDRAWN' ||
    (simulateQuirks && input.accountStatus === 'DORMANT' && input.hasLegacyQuirk);

  if (eligibleForPenalty && input.minBalancePaise > 0n && input.penaltyAmountPaise > 0n) {
    const usesInclusiveBoundary =
      simulateQuirks &&
      input.hasLegacyQuirk &&
      input.legacyQuirkCode === 'INCLUSIVE_MIN_BAL_BUG';

    const breached = usesInclusiveBoundary
      ? input.principalPaise <= input.minBalancePaise
      : input.principalPaise < input.minBalancePaise;

    if (breached) {
      penaltyPaise = input.penaltyAmountPaise;
      ruleTrace.push(
        usesInclusiveBoundary
          ? 'PATCH-1998: Off-by-one <= min balance triggered legacy penalty'
          : `COBOL-PEN-01: Balance below min threshold -> penalty ${penaltyPaise}p`
      );
    }
  }

  // Legacy overdraft surcharge on negative balances
  if (input.principalPaise < 0n && input.penaltyRuleCode === 'OD_SURCHARGE') {
    const odFee = computeInterestPaise(-input.principalPaise, 1800, input.accrualDays, appliedRounding, 365);
    penaltyPaise += odFee;
    ruleTrace.push(`COBOL-OD-02: Overdraft penal interest @ 18.00% -> ${odFee}p`);
  }

  const endOfDayBalancePaise = input.principalPaise + interestPaise - penaltyPaise;

  return {
    engineName: 'LEGACY_COBOL_SIM',
    interestPaise,
    penaltyPaise,
    endOfDayBalancePaise,
    appliedDayBasis,
    appliedRounding,
    ruleTrace,
  };
}

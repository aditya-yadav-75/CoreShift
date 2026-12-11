import { calculateLegacyCobolOutput } from '../engines/legacyEngine.js';
import { calculateModernCoreOutput } from '../engines/modernEngine.js';
import { formatPaiseINR, type RoundingMode } from '../engines/money.js';
import { reconcileAccount } from '../engines/reconciliationEngine.js';
import type { AccountCalculationInput } from '../engines/types.js';
import { paiseToNumber, prisma } from '../utils/prisma.js';

export interface ExecuteParallelRunParams {
  batchName?: string;
  productCode?: string;
  simulateQuirks: boolean;
  allowAuthorizedRounding: boolean;
  triggeredBy: string;
}

export async function executeParallelRunBatch(params: ExecuteParallelRunParams) {
  const accounts = await prisma.syntheticAccount.findMany({
    where: params.productCode
      ? { product: { code: params.productCode } }
      : undefined,
    include: { product: true },
    orderBy: [{ productId: 'asc' }, { id: 'asc' }],
  });

  if (accounts.length === 0) {
    throw new Error('No synthetic accounts matched the selected filter.');
  }

  const comparisons = accounts.map((acct) => {
    const input: AccountCalculationInput = {
      accountId: acct.id,
      accountNumber: acct.accountNumber,
      productCode: acct.product.code,
      productName: acct.product.name,
      accountStatus: acct.status,
      principalPaise: acct.principalPaise,
      annualRateBps: acct.product.annualRateBps,
      accrualDays: acct.accrualDays,
      minBalancePaise: acct.product.minBalancePaise,
      penaltyAmountPaise: acct.product.penaltyAmountPaise,
      penaltyRuleCode: acct.product.penaltyRuleCode,
      roundingPolicy: acct.product.roundingPolicy as RoundingMode,
      hasLegacyQuirk: acct.hasLegacyQuirk,
      legacyQuirkCode: acct.legacyQuirkCode,
    };
    return reconcileAccount(input, {
      simulateQuirks: params.simulateQuirks,
      allowAuthorizedRounding: params.allowAuthorizedRounding,
    });
  });

  let matchedCount = 0;
  let authorizedVarianceCount = 0;
  let mismatchCount = 0;
  let totalLegacyPaise = 0n;
  let totalModernPaise = 0n;

  for (const c of comparisons) {
    if (c.status === 'MATCHED') matchedCount += 1;
    else if (c.status === 'AUTHORIZED_ROUNDING') authorizedVarianceCount += 1;
    else mismatchCount += 1;

    totalLegacyPaise += c.legacy.endOfDayBalancePaise;
    totalModernPaise += c.modern.endOfDayBalancePaise;
  }

  const batchCount = await prisma.parallelRunBatch.count();
  const batchCode = `PR-BATCH-${String(batchCount + 1).padStart(3, '0')}`;
  const status = mismatchCount > 0 ? 'FLAGGED' : 'COMPLETED';

  const batch = await prisma.parallelRunBatch.create({
    data: {
      batchCode,
      name:
        params.batchName ??
        (params.simulateQuirks
          ? 'Parallel Run (With Legacy Quirks Active)'
          : 'Parallel Run (Post-Remediation Verification)'),
      status,
      simulateQuirks: params.simulateQuirks,
      totalChecked: comparisons.length,
      matchedCount,
      authorizedVarianceCount,
      mismatchCount,
      totalLegacyPaise,
      totalModernPaise,
      triggeredBy: params.triggeredBy,
      completedAt: new Date(),
      results: {
        create: comparisons.map((c) => ({
          accountId: c.accountId,
          legacyInterestPaise: c.legacy.interestPaise,
          modernInterestPaise: c.modern.interestPaise,
          legacyPenaltyPaise: c.legacy.penaltyPaise,
          modernPenaltyPaise: c.modern.penaltyPaise,
          legacyEodPaise: c.legacy.endOfDayBalancePaise,
          modernEodPaise: c.modern.endOfDayBalancePaise,
          diffInterestPaise: c.diffInterestPaise,
          diffPenaltyPaise: c.diffPenaltyPaise,
          diffEodPaise: c.diffEodPaise,
          status: c.status,
          errorCategory: c.errorCategory,
          explanation: c.explanation,
          authorizedRuleApplied: c.authorizedRuleApplied,
        })),
      },
    },
  });

  return formatBatchResponse(batch.id);
}

export async function formatBatchResponse(batchId: number) {
  const batch = await prisma.parallelRunBatch.findUnique({
    where: { id: batchId },
    include: {
      results: {
        include: {
          account: {
            include: { product: true },
          },
        },
        orderBy: [{ status: 'desc' }, { id: 'asc' }],
      },
    },
  });

  if (!batch) return null;

  return {
    id: batch.id,
    batchCode: batch.batchCode,
    name: batch.name,
    status: batch.status,
    simulateQuirks: batch.simulateQuirks,
    totalChecked: batch.totalChecked,
    matchedCount: batch.matchedCount,
    authorizedVarianceCount: batch.authorizedVarianceCount,
    mismatchCount: batch.mismatchCount,
    matchRatePercent: Number(
      (((batch.matchedCount + batch.authorizedVarianceCount) / Math.max(1, batch.totalChecked)) * 100).toFixed(2)
    ),
    totalLegacyPaise: paiseToNumber(batch.totalLegacyPaise),
    totalModernPaise: paiseToNumber(batch.totalModernPaise),
    totalDiffPaise: paiseToNumber(batch.totalModernPaise - batch.totalLegacyPaise),
    totalLegacyFormatted: formatPaiseINR(batch.totalLegacyPaise),
    totalModernFormatted: formatPaiseINR(batch.totalModernPaise),
    totalDiffFormatted: formatPaiseINR(batch.totalModernPaise - batch.totalLegacyPaise),
    triggeredBy: batch.triggeredBy,
    createdAt: batch.createdAt,
    completedAt: batch.completedAt,
    results: batch.results.map((r) => ({
      id: r.id,
      accountId: r.accountId,
      accountNumber: r.account.accountNumber,
      holderLabel: r.account.holderLabel,
      accountStatus: r.account.status,
      isBoundaryCase: r.account.isBoundaryCase,
      boundaryNote: r.account.boundaryNote,
      productCode: r.account.product.code,
      productName: r.account.product.name,
      principalPaise: paiseToNumber(r.account.principalPaise),
      principalFormatted: formatPaiseINR(r.account.principalPaise),
      legacyInterestPaise: paiseToNumber(r.legacyInterestPaise),
      modernInterestPaise: paiseToNumber(r.modernInterestPaise),
      legacyPenaltyPaise: paiseToNumber(r.legacyPenaltyPaise),
      modernPenaltyPaise: paiseToNumber(r.modernPenaltyPaise),
      legacyEodPaise: paiseToNumber(r.legacyEodPaise),
      modernEodPaise: paiseToNumber(r.modernEodPaise),
      diffInterestPaise: paiseToNumber(r.diffInterestPaise),
      diffPenaltyPaise: paiseToNumber(r.diffPenaltyPaise),
      diffEodPaise: paiseToNumber(r.diffEodPaise),
      legacyEodFormatted: formatPaiseINR(r.legacyEodPaise),
      modernEodFormatted: formatPaiseINR(r.modernEodPaise),
      diffEodFormatted: formatPaiseINR(r.diffEodPaise),
      status: r.status,
      errorCategory: r.errorCategory,
      explanation: r.explanation,
      authorizedRuleApplied: r.authorizedRuleApplied,
    })),
  };
}

export function simulateSingleAccountPayload(input: {
  principalPaise: bigint;
  annualRateBps: number;
  accrualDays: number;
  minBalancePaise: bigint;
  penaltyAmountPaise: bigint;
  accountStatus: string;
  roundingPolicy: RoundingMode;
  hasLegacyQuirk: boolean;
  legacyQuirkCode: string | null;
  simulateQuirks: boolean;
  allowAuthorizedRounding: boolean;
}) {
  const dto: AccountCalculationInput = {
    accountId: 0,
    accountNumber: 'ADHOC-SIM-001',
    productCode: 'ADHOC',
    productName: 'Interactive Simulator',
    accountStatus: input.accountStatus,
    principalPaise: input.principalPaise,
    annualRateBps: input.annualRateBps,
    accrualDays: input.accrualDays,
    minBalancePaise: input.minBalancePaise,
    penaltyAmountPaise: input.penaltyAmountPaise,
    penaltyRuleCode: 'MIN_BAL',
    roundingPolicy: input.roundingPolicy,
    hasLegacyQuirk: input.hasLegacyQuirk,
    legacyQuirkCode: input.legacyQuirkCode,
  };

  const legacy = calculateLegacyCobolOutput(dto, input.simulateQuirks);
  const modern = calculateModernCoreOutput(dto);
  const comparison = reconcileAccount(dto, {
    simulateQuirks: input.simulateQuirks,
    allowAuthorizedRounding: input.allowAuthorizedRounding,
  });

  return {
    status: comparison.status,
    errorCategory: comparison.errorCategory,
    explanation: comparison.explanation,
    authorizedRuleApplied: comparison.authorizedRuleApplied,
    legacy: {
      interestPaise: paiseToNumber(legacy.interestPaise),
      penaltyPaise: paiseToNumber(legacy.penaltyPaise),
      eodPaise: paiseToNumber(legacy.endOfDayBalancePaise),
      eodFormatted: formatPaiseINR(legacy.endOfDayBalancePaise),
      appliedDayBasis: legacy.appliedDayBasis,
      appliedRounding: legacy.appliedRounding,
      ruleTrace: legacy.ruleTrace,
    },
    modern: {
      interestPaise: paiseToNumber(modern.interestPaise),
      penaltyPaise: paiseToNumber(modern.penaltyPaise),
      eodPaise: paiseToNumber(modern.endOfDayBalancePaise),
      eodFormatted: formatPaiseINR(modern.endOfDayBalancePaise),
      appliedDayBasis: modern.appliedDayBasis,
      appliedRounding: modern.appliedRounding,
      ruleTrace: modern.ruleTrace,
    },
    diffPaise: {
      interest: paiseToNumber(comparison.diffInterestPaise),
      penalty: paiseToNumber(comparison.diffPenaltyPaise),
      eod: paiseToNumber(comparison.diffEodPaise),
    },
  };
}

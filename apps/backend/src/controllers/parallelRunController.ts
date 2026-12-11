import type { NextFunction, Request, Response } from 'express';
import { z } from 'zod';
import type { RoundingMode } from '../engines/money.js';
import type { AuthenticatedRequest } from '../middleware/authMiddleware.js';
import { emitNotificationIfEnabled } from '../services/notificationService.js';
import {
  executeParallelRunBatch,
  formatBatchResponse,
  simulateSingleAccountPayload,
} from '../services/reconciliationService.js';
import { prisma, serializePaise } from '../utils/prisma.js';

const paiseInputSchema = z
  .union([
    z.string().trim().regex(/^-?\d+$/, 'Monetary paise value must be an integer string.'),
    z.number().int(),
  ])
  .transform((val) => BigInt(val));

const executeSchema = z.object({
  batchName: z.string().trim().min(3).max(120).optional(),
  productCode: z.string().trim().optional(),
  simulateQuirks: z.boolean().default(true),
  allowAuthorizedRounding: z.boolean().default(false),
});

const singleSimSchema = z.object({
  principalPaise: paiseInputSchema.refine(
    (v) => v >= -100_000_000_000n && v <= 10_000_000_000_000n,
    'Principal out of supported bounds.'
  ),
  annualRateBps: z.number().int().min(0).max(3000),
  accrualDays: z.number().int().min(1).max(366),
  minBalancePaise: paiseInputSchema.refine(
    (v) => v >= 0n && v <= 1_000_000_000_000n,
    'Minimum balance out of supported bounds.'
  ),
  penaltyAmountPaise: paiseInputSchema.refine(
    (v) => v >= 0n && v <= 100_000_000n,
    'Penalty amount out of supported bounds.'
  ),
  accountStatus: z.enum(['ACTIVE', 'DORMANT', 'OVERDRAWN', 'FROZEN', 'CLOSED']),
  roundingPolicy: z.enum(['HALF_EVEN', 'HALF_UP', 'TRUNCATE']),
  hasLegacyQuirk: z.boolean().default(false),
  legacyQuirkCode: z.string().nullable().default(null),
  simulateQuirks: z.boolean().default(true),
  allowAuthorizedRounding: z.boolean().default(false),
});

export async function listBatches(
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const batches = await prisma.parallelRunBatch.findMany({
      orderBy: { id: 'desc' },
    });

    res.json({
      batches: batches.map((b) => ({
        id: b.id,
        batchCode: b.batchCode,
        name: b.name,
        status: b.status,
        simulateQuirks: b.simulateQuirks,
        totalChecked: b.totalChecked,
        matchedCount: b.matchedCount,
        authorizedVarianceCount: b.authorizedVarianceCount,
        mismatchCount: b.mismatchCount,
        matchRatePercent: Number(
          (((b.matchedCount + b.authorizedVarianceCount) / Math.max(1, b.totalChecked)) * 100).toFixed(2)
        ),
        totalLegacyPaise: serializePaise(b.totalLegacyPaise),
        totalModernPaise: serializePaise(b.totalModernPaise),
        triggeredBy: b.triggeredBy,
        createdAt: b.createdAt,
      })),
    });
  } catch (err) {
    next(err);
  }
}

export async function getBatchDetail(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'Invalid batch ID.' });
      return;
    }

    const batch = await formatBatchResponse(id);
    if (!batch) {
      res.status(404).json({ error: 'Parallel-run batch not found.' });
      return;
    }

    res.json({ batch });
  } catch (err) {
    next(err);
  }
}

export async function runComparison(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const parsed = executeSchema.parse(req.body ?? {});
    const batch = await executeParallelRunBatch({
      batchName: parsed.batchName,
      productCode: parsed.productCode || undefined,
      simulateQuirks: parsed.simulateQuirks,
      allowAuthorizedRounding: parsed.allowAuthorizedRounding,
      triggeredBy: req.user?.email ?? 'system',
    });

    if (req.user && batch) {
      if (batch.mismatchCount > 0) {
        await emitNotificationIfEnabled(req.user.userId, 'RECONCILIATION_MISMATCH', {
          title: `${batch.batchCode}: ${batch.mismatchCount} Mismatches Flagged`,
          message: `Parallel run detected ${batch.mismatchCount} unexplained divergences across ${batch.totalChecked} synthetic accounts.`,
          severity: 'critical',
          targetRoute: '/parallel-run',
        });
      } else {
        await emitNotificationIfEnabled(req.user.userId, 'MIGRATION_COMPLETE', {
          title: `${batch.batchCode}: 0-Paisa Parity Achieved`,
          message: `All ${batch.totalChecked} checked accounts reconciled with zero unexplained variance.`,
          severity: 'success',
          targetRoute: '/parallel-run',
        });
      }
    }

    res.status(201).json({ batch });
  } catch (err) {
    next(err);
  }
}

export function simulateSingle(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  try {
    const parsed = singleSimSchema.parse(req.body);
    const result = simulateSingleAccountPayload({
      principalPaise: parsed.principalPaise,
      annualRateBps: parsed.annualRateBps,
      accrualDays: parsed.accrualDays,
      minBalancePaise: parsed.minBalancePaise,
      penaltyAmountPaise: parsed.penaltyAmountPaise,
      accountStatus: parsed.accountStatus,
      roundingPolicy: parsed.roundingPolicy as RoundingMode,
      hasLegacyQuirk: parsed.hasLegacyQuirk,
      legacyQuirkCode: parsed.legacyQuirkCode,
      simulateQuirks: parsed.simulateQuirks,
      allowAuthorizedRounding: parsed.allowAuthorizedRounding,
    });

    res.json({ simulation: result });
  } catch (err) {
    next(err);
  }
}

export async function exportBatchReport(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'Invalid batch ID.' });
      return;
    }
    const batch = await formatBatchResponse(id);
    if (!batch) {
      res.status(404).json({ error: 'Batch not found.' });
      return;
    }

    const lines = [
      `# CoreShift Parallel-Run Reconciliation Report — ${batch.batchCode}`,
      ``,
      `> Synthetic Educational Demonstration Report (Zero Real Banking Data)`,
      ``,
      `- **Batch Name**: ${batch.name}`,
      `- **Status**: ${batch.status}`,
      `- **Legacy Quirks Active**: ${batch.simulateQuirks ? 'Yes (Pre-Remediation Baseline)' : 'No (Remediated)'}`,
      `- **Total Synthetic Accounts Checked**: ${batch.totalChecked}`,
      `- **Exact Matches (0p diff)**: ${batch.matchedCount}`,
      `- **Authorized Rounding Variances**: ${batch.authorizedVarianceCount}`,
      `- **Unexplained Mismatches Flagged**: ${batch.mismatchCount}`,
      `- **Aggregate Legacy EOD Total**: ${batch.totalLegacyFormatted}`,
      `- **Aggregate Modern EOD Total**: ${batch.totalModernFormatted}`,
      `- **Aggregate Variance**: ${batch.totalDiffFormatted}`,
      ``,
      `## Flagged Discrepancies`,
      ``,
      `| Account | Product | Status | Category | Diff (Paise) | Explanation |`,
      `| :--- | :--- | :--- | :--- | ---: | :--- |`,
      ...batch.results
        .filter((r) => r.status !== 'MATCHED')
        .map(
          (r) =>
            `| ${r.accountNumber} | ${r.productCode} | ${r.status} | ${r.errorCategory} | ${r.diffEodPaise} | ${r.explanation} |`
        ),
    ];

    res.setHeader('Content-Type', 'text/markdown; charset=utf-8');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="${batch.batchCode}-reconciliation-report.md"`
    );
    res.send(lines.join('\n'));
  } catch (err) {
    next(err);
  }
}

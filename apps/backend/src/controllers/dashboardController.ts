import type { NextFunction, Request, Response } from 'express';
import type { AuthenticatedRequest } from '../middleware/authMiddleware.js';
import {
  CASE_STUDY_FACTS,
  getCaseStudyQualityMetrics,
} from '../services/cocomoService.js';
import { prisma } from '../utils/prisma.js';

export async function getOverview(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const period = String(req.query.period ?? 'weekly');

    const [
      products,
      syntheticAccountCount,
      batches,
      activities,
      openCriticalRisks,
      knowledgeTasks,
      userNotifications,
    ] = await Promise.all([
      prisma.bankingProduct.findMany({ orderBy: { id: 'asc' } }),
      prisma.syntheticAccount.count(),
      prisma.parallelRunBatch.findMany({ orderBy: { id: 'desc' } }),
      prisma.migrationActivity.findMany({ orderBy: { id: 'asc' } }),
      prisma.riskItem.count({ where: { priority: 'CRITICAL' } }),
      prisma.knowledgeCaptureTask.findMany(),
      req.user
        ? prisma.notificationItem.findMany({
            where: { userId: req.user.userId },
            orderBy: { createdAt: 'desc' },
            take: 15,
          })
        : Promise.resolve([]),
    ]);

    const latestBatch = batches[0] ?? null;
    const matchRatio = latestBatch
      ? (latestBatch.matchedCount + latestBatch.authorizedVarianceCount) /
        Math.max(1, latestBatch.totalChecked)
      : 0.9357;

    // Projected aggregate reconciliation based on Case Study 900,000 universe & latest batch pass ratio
    const aggregateTotalAccounts = products.reduce(
      (sum, p) => sum + p.aggregateAccountCount,
      0
    );
    const accountsReconciledProjected = Math.round(
      aggregateTotalAccounts * matchRatio
    );

    const activeTestRuns = batches.length;
    const quality = getCaseStudyQualityMetrics();

    const trendMap: Record<
      string,
      Array<{ label: string; matchRate: number; discrepancyCount: number; displayVal: string }>
    > = {
      weekly: [
        { label: 'mon', matchRate: 91.2, discrepancyCount: 14, displayVal: '91.2%' },
        { label: 'tue', matchRate: 93.4, discrepancyCount: 11, displayVal: '93.4%' },
        { label: 'wed', matchRate: 94.8, discrepancyCount: 8, displayVal: '94.8%' },
        { label: 'thu', matchRate: 92.6, discrepancyCount: 10, displayVal: '92.6%' },
        { label: 'fri', matchRate: 98.4, discrepancyCount: 3, displayVal: '98.4%' },
        { label: 'sat', matchRate: 99.1, discrepancyCount: 2, displayVal: '99.1%' },
        { label: 'sun', matchRate: Number((matchRatio * 100).toFixed(1)), discrepancyCount: latestBatch?.mismatchCount ?? 0, displayVal: `${(matchRatio * 100).toFixed(1)}%` },
      ],
      monthly: [
        { label: 'W1', matchRate: 84.0, discrepancyCount: 24, displayVal: '84.0%' },
        { label: 'W2', matchRate: 88.5, discrepancyCount: 18, displayVal: '88.5%' },
        { label: 'W3', matchRate: 93.1, discrepancyCount: 11, displayVal: '93.1%' },
        { label: 'W4', matchRate: Number((matchRatio * 100).toFixed(1)), discrepancyCount: latestBatch?.mismatchCount ?? 0, displayVal: `${(matchRatio * 100).toFixed(1)}%` },
      ],
      waves: [
        { label: 'Wave 1', matchRate: 100.0, discrepancyCount: 0, displayVal: '100%' },
        { label: 'Wave 2', matchRate: 96.5, discrepancyCount: 4, displayVal: '96.5%' },
        { label: 'Wave 3', matchRate: Number((matchRatio * 100).toFixed(1)), discrepancyCount: latestBatch?.mismatchCount ?? 0, displayVal: `${(matchRatio * 100).toFixed(1)}%` },
        { label: 'Wave 4', matchRate: 0, discrepancyCount: 0, displayVal: 'Queued' },
      ],
    };

    const waves = [
      {
        code: 'WAVE-02',
        title: 'Parallel Run Batch #14',
        subtitle: `Strangler Gateway • ${latestBatch?.totalChecked ?? syntheticAccountCount} Stratified Accounts`,
        progressPercent: Math.round(matchRatio * 100),
        route: '/parallel-run',
      },
      {
        code: 'P14-CENSUS',
        title: 'Product 14 Heritage Census',
        subtitle: `All ${CASE_STUDY_FACTS.product14AccountCount} Rare Accounts • 100% Scope`,
        progressPercent: 100,
        route: '/accounts',
      },
      {
        code: 'SME-KT',
        title: 'Retiring SME Knowledge Capture',
        subtitle: `${knowledgeTasks.filter((k) => k.status === 'COMPLETED').length}/${knowledgeTasks.length} Modules Captured`,
        progressPercent: Math.round(
          (knowledgeTasks.filter((k) => k.status === 'COMPLETED').length /
            Math.max(1, knowledgeTasks.length)) *
            100
        ),
        route: '/risk-management',
      },
    ];

    res.json({
      caseStudyFacts: CASE_STUDY_FACTS,
      kpis: {
        accountsReconciled: accountsReconciledProjected,
        totalUniverseAccounts: aggregateTotalAccounts,
        activeTestRuns,
        syntheticSampleCount: syntheticAccountCount,
        legacyKloc: CASE_STUDY_FACTS.legacyKloc,
        modernKloc: CASE_STUDY_FACTS.modernKloc,
        locReductionPercent: quality.derived.locReductionPercent,
        productTypes: products.length,
        latestMatchRatePercent: Number((matchRatio * 100).toFixed(2)),
        latestMismatchCount: latestBatch?.mismatchCount ?? 0,
        drePercent: quality.derived.defectRemovalEfficiencyPercent,
      },
      waves,
      activities,
      chartPeriod: period,
      reconciliationTrend: trendMap[period] ?? trendMap.weekly,
      migrationHealth: {
        status: (latestBatch?.mismatchCount ?? 0) > 0 ? 'Attention Required' : 'Healthy Gate',
        summary: `Strangler-fig Phase 2 active (${CASE_STUDY_FACTS.modernKloc} KLOC target, ${quality.derived.locReductionPercent}% LOC reduction). ${openCriticalRisks} critical risks tracked under 0-paisa variance policy.`,
        tolerancePolicy: '0 paise unexplained variance',
      },
      notifications: userNotifications,
    });
  } catch (err) {
    next(err);
  }
}

export async function globalSearch(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const q = String(req.query.q ?? '').trim();
    if (!q) {
      res.json({ results: [] });
      return;
    }

    const [accounts, risks, activities] = await Promise.all([
      prisma.syntheticAccount.findMany({
        where: {
          OR: [
            { accountNumber: { contains: q } },
            { holderLabel: { contains: q } },
          ],
        },
        include: { product: true },
        take: 5,
      }),
      prisma.riskItem.findMany({
        where: {
          OR: [{ title: { contains: q } }, { code: { contains: q } }],
        },
        take: 4,
      }),
      prisma.migrationActivity.findMany({
        where: {
          OR: [{ title: { contains: q } }, { subtitle: { contains: q } }],
        },
        take: 4,
      }),
    ]);

    const results = [
      ...accounts.map((a) => ({
        type: 'Account',
        title: `${a.accountNumber} (${a.product.code})`,
        subtitle: `${a.holderLabel} • ${a.status}`,
        route: '/accounts',
      })),
      ...risks.map((r) => ({
        type: 'Risk',
        title: `${r.code}: ${r.title}`,
        subtitle: `Priority ${r.priority} • Score ${r.riskScore}`,
        route: '/risk-management',
      })),
      ...activities.map((act) => ({
        type: 'Activity',
        title: act.title,
        subtitle: act.subtitle,
        route: act.targetRoute,
      })),
    ];

    res.json({ results });
  } catch (err) {
    next(err);
  }
}

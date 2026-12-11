/**
 * Case Study No. 13 Immutable Source Constants & Derived Software Metrics.
 * Separates raw case study facts from derived COCOMO & Quality formulas.
 */
export const CASE_STUDY_FACTS = {
  legacyKloc: 1200,
  modernKloc: 220,
  totalAccounts: 900000,
  productTypeCount: 14,
  product14AccountCount: 30,
  preReleaseDefects: 310,
  postReleaseDefects: 48,
  legacyExpertsTotal: 4,
  legacyExpertsRetiring: 2,
  legacyYearsRange: '1989–2004',
} as const;

export interface CocomoResult {
  kloc: number;
  mode: 'SEMI_DETACHED';
  constants: {
    a: number;
    b: number;
    c: number;
    d: number;
  };
  intermediate: {
    klocPowerB: number;
    effortPowerD: number;
  };
  effortPersonMonths: number;
  developmentTimeMonths: number;
  averageStaffing: number;
}

/**
 * Basic COCOMO Semi-Detached Model:
 * Effort = 3.0 * (KLOC)^1.12
 * Development Time = 2.5 * (Effort)^0.35
 * Average Staffing = Effort / Development Time
 */
export function calculateSemiDetachedCocomo(kloc: number): CocomoResult {
  if (!Number.isFinite(kloc) || kloc <= 0) {
    throw new Error('KLOC must be a positive number.');
  }
  const a = 3.0;
  const b = 1.12;
  const c = 2.5;
  const d = 0.35;

  const klocPowerB = Math.pow(kloc, b);
  const effortPersonMonths = a * klocPowerB;
  const effortPowerD = Math.pow(effortPersonMonths, d);
  const developmentTimeMonths = c * effortPowerD;
  const averageStaffing = effortPersonMonths / developmentTimeMonths;

  return {
    kloc: Number(kloc.toFixed(2)),
    mode: 'SEMI_DETACHED',
    constants: { a, b, c, d },
    intermediate: {
      klocPowerB: Number(klocPowerB.toFixed(4)),
      effortPowerD: Number(effortPowerD.toFixed(4)),
    },
    effortPersonMonths: Number(effortPersonMonths.toFixed(2)),
    developmentTimeMonths: Number(developmentTimeMonths.toFixed(2)),
    averageStaffing: Number(averageStaffing.toFixed(2)),
  };
}

export function getCaseStudyQualityMetrics() {
  const { preReleaseDefects, postReleaseDefects, modernKloc, legacyKloc } =
    CASE_STUDY_FACTS;

  const locReductionPercent = Number(
    (((legacyKloc - modernKloc) / legacyKloc) * 100).toFixed(2)
  );
  const preReleaseDefectDensity = Number(
    (preReleaseDefects / modernKloc).toFixed(3)
  );
  const postReleaseDefectDensity = Number(
    (postReleaseDefects / modernKloc).toFixed(3)
  );
  const defectRemovalEfficiencyPercent = Number(
    ((preReleaseDefects / (preReleaseDefects + postReleaseDefects)) * 100).toFixed(2)
  );

  return {
    facts: CASE_STUDY_FACTS,
    derived: {
      locReductionPercent,
      preReleaseDefectDensity,
      postReleaseDefectDensity,
      defectRemovalEfficiencyPercent,
      totalDefects: preReleaseDefects + postReleaseDefects,
      isAcceptableForCoreBanking: false,
      acceptabilityRationale:
        '86.59% DRE with 48 post-release defects (0.218 defects/KLOC) is NOT acceptable for core banking ledger calculations without mandatory parallel-run zero-paisa reconciliation gates before module cutover.',
    },
  };
}

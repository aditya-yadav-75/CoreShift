export type ThemePreference = 'light' | 'dark' | 'system';
export type ResolvedTheme = 'light' | 'dark';

export interface User {
  id: number;
  email: string;
  name: string;
  role: string;
  avatarDataUrl: string | null;
  createdAt?: string;
  passwordUpdatedAt?: string | null;
}

export interface UserSettings {
  id: number;
  userId: number;
  theme: ThemePreference;
  notifyMigrationComplete: boolean;
  notifyReconciliationMismatch: boolean;
  notifyFailedRegression: boolean;
  notifyCriticalRisk: boolean;
  notifySecurity: boolean;
  notifyProductStatus: boolean;
  dateFormat: 'DD/MM/YYYY' | 'MM/DD/YYYY' | 'YYYY-MM-DD';
  numberFormat: 'en-IN' | 'en-US';
  currencyDisplay: 'INR';
  defaultLandingPage:
    | '/'
    | '/parallel-run'
    | '/accounts'
    | '/qa'
    | '/architecture'
    | '/estimation'
    | '/risk-management';
  defaultChartRange: 'weekly' | 'monthly' | 'waves';
  tableRowsPerPage: 10 | 15 | 25 | 50;
  confirmDestructiveActions: boolean;
  updatedAt?: string;
}

export interface ActiveSessionInfo {
  id: string;
  userAgent: string;
  ipAddress: string;
  createdAt: string;
  lastActiveAt: string;
  expiresAt: string;
  isCurrent: boolean;
}

export interface NotificationItem {
  id: number;
  category:
    | 'MIGRATION_COMPLETE'
    | 'RECONCILIATION_MISMATCH'
    | 'FAILED_REGRESSION'
    | 'CRITICAL_RISK'
    | 'SECURITY'
    | 'PRODUCT_STATUS';
  title: string;
  message: string;
  severity: 'info' | 'warning' | 'critical' | 'success';
  targetRoute: string;
  isRead: boolean;
  createdAt: string;
}

export interface MigrationActivity {
  id: number;
  title: string;
  subtitle: string;
  category: 'RECENT' | 'CRITICAL' | 'COMPLETED';
  statusLabel: string;
  metricLabel: string;
  durationStr: string;
  scoreStr: string;
  targetRoute: string;
  iconName: string;
}

export interface OverviewWave {
  code: string;
  title: string;
  subtitle: string;
  progressPercent: number;
  route: string;
}

export interface TrendPoint {
  label: string;
  matchRate: number;
  discrepancyCount: number;
  displayVal: string;
}

export interface OverviewResponse {
  caseStudyFacts: {
    legacyKloc: number;
    modernKloc: number;
    totalAccounts: number;
    productTypeCount: number;
    product14AccountCount: number;
    preReleaseDefects: number;
    postReleaseDefects: number;
    legacyExpertsTotal: number;
    legacyExpertsRetiring: number;
  };
  kpis: {
    accountsReconciled: number;
    totalUniverseAccounts: number;
    activeTestRuns: number;
    syntheticSampleCount: number;
    legacyKloc: number;
    modernKloc: number;
    locReductionPercent: number;
    productTypes: number;
    latestMatchRatePercent: number;
    latestMismatchCount: number;
    drePercent: number;
  };
  waves: OverviewWave[];
  activities: MigrationActivity[];
  chartPeriod: string;
  reconciliationTrend: TrendPoint[];
  migrationHealth: {
    status: string;
    summary: string;
    tolerancePolicy: string;
  };
  notifications: NotificationItem[];
}

export interface BatchSummary {
  id: number;
  batchCode: string;
  name: string;
  status: string;
  simulateQuirks: boolean;
  totalChecked: number;
  matchedCount: number;
  authorizedVarianceCount: number;
  mismatchCount: number;
  matchRatePercent: number;
  totalLegacyPaise: number;
  totalModernPaise: number;
  triggeredBy: string;
  createdAt: string;
}

export interface ReconciliationRow {
  id: number;
  accountId: number;
  accountNumber: string;
  holderLabel: string;
  accountStatus: string;
  isBoundaryCase: boolean;
  boundaryNote: string | null;
  productCode: string;
  productName: string;
  principalPaise: number;
  principalFormatted: string;
  legacyInterestPaise: number;
  modernInterestPaise: number;
  legacyPenaltyPaise: number;
  modernPenaltyPaise: number;
  legacyEodPaise: number;
  modernEodPaise: number;
  diffInterestPaise: number;
  diffPenaltyPaise: number;
  diffEodPaise: number;
  legacyEodFormatted: string;
  modernEodFormatted: string;
  diffEodFormatted: string;
  status: 'MATCHED' | 'AUTHORIZED_ROUNDING' | 'MISMATCH';
  errorCategory: string;
  explanation: string;
  authorizedRuleApplied: boolean;
}

export interface BatchDetail extends BatchSummary {
  totalDiffPaise: number;
  totalLegacyFormatted: string;
  totalModernFormatted: string;
  totalDiffFormatted: string;
  results: ReconciliationRow[];
}

export interface BankingProduct {
  id: number;
  code: string;
  name: string;
  category: string;
  aggregateAccountCount: number;
  syntheticSampleCount: number;
  boundaryCount: number;
  quirkCount: number;
  annualRateBps: number;
  annualRatePercent: string;
  minBalancePaise: number;
  minBalanceFormatted: string;
  penaltyAmountPaise: number;
  penaltyAmountFormatted: string;
  penaltyRuleCode: string;
  roundingPolicy: string;
  isLegacyQuirkProduct: boolean;
  description: string;
}

export interface SyntheticAccount {
  id: number;
  accountNumber: string;
  productId: number;
  productCode: string;
  productName: string;
  annualRateBps: number;
  holderLabel: string;
  principalPaise: number;
  principalFormatted: string;
  accrualDays: number;
  status: string;
  isBoundaryCase: boolean;
  boundaryNote: string | null;
  hasLegacyQuirk: boolean;
  legacyQuirkCode: string | null;
  lastInterestDate: string;
}

export interface QaDashboardData {
  caseStudyMetrics: {
    facts: {
      preReleaseDefects: number;
      postReleaseDefects: number;
      modernKloc: number;
    };
    derived: {
      locReductionPercent: number;
      preReleaseDefectDensity: number;
      postReleaseDefectDensity: number;
      defectRemovalEfficiencyPercent: number;
      totalDefects: number;
      isAcceptableForCoreBanking: boolean;
      acceptabilityRationale: string;
    };
  };
  summary: {
    totalTestCases: number;
    passedTests: number;
    failedTests: number;
    openDefects: number;
  };
  byLevel: Array<{ level: string; total: number; passed: number; failed: number }>;
  byTechnique: Array<{ technique: string; total: number; passed: number; failed: number }>;
  testCases: Array<{
    id: number;
    code: string;
    title: string;
    testLevel: string;
    technique: string;
    moduleName: string;
    status: 'PASSED' | 'FAILED' | 'PENDING';
    executionMs: number;
    assertionSummary: string;
  }>;
  defects: Array<{
    id: number;
    code: string;
    title: string;
    severity: string;
    phase: string;
    status: string;
    moduleName: string;
    description: string;
    resolutionNote: string;
  }>;
}

export interface CocomoResult {
  kloc: number;
  mode: string;
  constants: { a: number; b: number; c: number; d: number };
  intermediate: { klocPowerB: number; effortPowerD: number };
  effortPersonMonths: number;
  developmentTimeMonths: number;
  averageStaffing: number;
}

export interface EstimationResponse {
  disclaimer: string;
  facts: {
    legacyKloc: number;
    modernKloc: number;
    locReductionPercent: number;
  };
  legacyBaseline: CocomoResult;
  modernTarget: CocomoResult;
  customSimulation: CocomoResult | null;
  locRatioFallacyReasons: string[];
}

export interface RiskItem {
  id: number;
  code: string;
  title: string;
  category: string;
  probability: number;
  impact: number;
  riskScore: number;
  priority: string;
  owner: string;
  status: string;
  mitigationPlan: string;
  monitoringMetric: string;
  contingencyPlan: string;
  retirementLink: string | null;
}

export interface KnowledgeCaptureTask {
  id: number;
  expertCode: string;
  expertRole: string;
  retiringNextYear: boolean;
  targetRetirementDate: string;
  topic: string;
  moduleScope: string;
  status: string;
  artifactRef: string;
}

export interface DiagramItem {
  slug: string;
  title: string;
  filename: string;
  umlType: string;
  description: string;
  source: string;
}

export interface DocItem {
  slug: string;
  title: string;
  filename: string;
  category: string;
  summary: string;
  exists?: boolean;
  content: string;
}

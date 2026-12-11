import bcrypt from 'bcrypt';
import '../apps/backend/src/utils/env.js';
import { executeParallelRunBatch } from '../apps/backend/src/services/reconciliationService.js';
import { env } from '../apps/backend/src/utils/env.js';
import { prisma } from '../apps/backend/src/utils/prisma.js';

interface ProductSeed {
  code: string;
  name: string;
  category: string;
  aggregateAccountCount: number;
  annualRateBps: number;
  minBalancePaise: bigint;
  penaltyAmountPaise: bigint;
  penaltyRuleCode: string;
  roundingPolicy: 'HALF_EVEN' | 'HALF_UP' | 'TRUNCATE';
  isLegacyQuirkProduct: boolean;
  description: string;
}

const PRODUCTS: ProductSeed[] = [
  {
    code: 'PROD-01',
    name: 'Regular Cooperative Savings',
    category: 'RETAIL_SAVINGS',
    aggregateAccountCount: 320000,
    annualRateBps: 400, // 4.00%
    minBalancePaise: 100000n, // Rs 1,000.00
    penaltyAmountPaise: 5000n, // Rs 50.00
    penaltyRuleCode: 'MIN_BAL_STD',
    roundingPolicy: 'HALF_EVEN',
    isLegacyQuirkProduct: false,
    description: 'Core retail savings account with quarterly interest accrual.',
  },
  {
    code: 'PROD-02',
    name: 'Salary & Payroll Savings',
    category: 'RETAIL_SAVINGS',
    aggregateAccountCount: 145000,
    annualRateBps: 375,
    minBalancePaise: 0n,
    penaltyAmountPaise: 0n,
    penaltyRuleCode: 'ZERO_BAL',
    roundingPolicy: 'HALF_EVEN',
    isLegacyQuirkProduct: false,
    description: 'Zero-minimum-balance institutional payroll savings product.',
  },
  {
    code: 'PROD-03',
    name: 'Senior Citizen Privilege Savings',
    category: 'RETAIL_SAVINGS',
    aggregateAccountCount: 68000,
    annualRateBps: 525,
    minBalancePaise: 50000n,
    penaltyAmountPaise: 2500n,
    penaltyRuleCode: 'MIN_BAL_SENIOR',
    roundingPolicy: 'HALF_EVEN',
    isLegacyQuirkProduct: false,
    description: 'Preferential +125 bps rate for senior cooperative members.',
  },
  {
    code: 'PROD-04',
    name: 'Basic Jan-Suraksha Zero Balance',
    category: 'FINANCIAL_INCLUSION',
    aggregateAccountCount: 95000,
    annualRateBps: 350,
    minBalancePaise: 0n,
    penaltyAmountPaise: 0n,
    penaltyRuleCode: 'ZERO_BAL',
    roundingPolicy: 'HALF_EVEN',
    isLegacyQuirkProduct: false,
    description: 'No-frills financial inclusion account with strict zero penalty.',
  },
  {
    code: 'PROD-05',
    name: 'Standard Business Current',
    category: 'CURRENT_ACCOUNT',
    aggregateAccountCount: 64000,
    annualRateBps: 0,
    minBalancePaise: 1000000n, // Rs 10,000.00
    penaltyAmountPaise: 25000n, // Rs 250.00
    penaltyRuleCode: 'MIN_BAL_CORP',
    roundingPolicy: 'HALF_EVEN',
    isLegacyQuirkProduct: false,
    description: 'Non-interest-bearing commercial current account.',
  },
  {
    code: 'PROD-06',
    name: 'Merchant Instant-Pay Current',
    category: 'CURRENT_ACCOUNT',
    aggregateAccountCount: 38000,
    annualRateBps: 0,
    minBalancePaise: 2500000n,
    penaltyAmountPaise: 50000n,
    penaltyRuleCode: 'MIN_BAL_CORP',
    roundingPolicy: 'HALF_EVEN',
    isLegacyQuirkProduct: false,
    description: 'High-throughput merchant settlement account for UPI/IMPS mandates.',
  },
  {
    code: 'PROD-07',
    name: 'Cooperative Term Deposit (1–3Y)',
    category: 'TERM_DEPOSIT',
    aggregateAccountCount: 72000,
    annualRateBps: 710,
    minBalancePaise: 500000n,
    penaltyAmountPaise: 0n,
    penaltyRuleCode: 'TD_LOCK',
    roundingPolicy: 'HALF_EVEN',
    isLegacyQuirkProduct: false,
    description: 'Fixed-rate term deposit with daily simple accrual simulation.',
  },
  {
    code: 'PROD-08',
    name: 'Tax-Saver Term Deposit (5Y)',
    category: 'TERM_DEPOSIT',
    aggregateAccountCount: 26000,
    annualRateBps: 740,
    minBalancePaise: 1000000n,
    penaltyAmountPaise: 0n,
    penaltyRuleCode: 'TD_LOCK_5Y',
    roundingPolicy: 'HALF_EVEN',
    isLegacyQuirkProduct: false,
    description: '5-year locked cooperative tax-exempt deposit scheme.',
  },
  {
    code: 'PROD-09',
    name: 'Monthly Recurring Deposit',
    category: 'RECURRING_DEPOSIT',
    aggregateAccountCount: 34000,
    annualRateBps: 675,
    minBalancePaise: 50000n,
    penaltyAmountPaise: 1500n,
    penaltyRuleCode: 'RD_LATE_FEE',
    roundingPolicy: 'HALF_EVEN',
    isLegacyQuirkProduct: false,
    description: 'Monthly installment recurring deposit with late-installment fee.',
  },
  {
    code: 'PROD-10',
    name: 'Kisan Rural Agri Credit',
    category: 'CREDIT_AND_OD',
    aggregateAccountCount: 15500,
    annualRateBps: 450,
    minBalancePaise: 0n,
    penaltyAmountPaise: 0n,
    penaltyRuleCode: 'OD_SURCHARGE',
    roundingPolicy: 'HALF_EVEN',
    isLegacyQuirkProduct: false,
    description: 'Subsidized agricultural credit facility with overdraft surcharge rules.',
  },
  {
    code: 'PROD-11',
    name: 'MSME Working Capital Overdraft',
    category: 'CREDIT_AND_OD',
    aggregateAccountCount: 9200,
    annualRateBps: 425,
    minBalancePaise: 500000n,
    penaltyAmountPaise: 30000n,
    penaltyRuleCode: 'OD_SURCHARGE',
    roundingPolicy: 'HALF_EVEN',
    isLegacyQuirkProduct: true,
    description: 'Small-enterprise revolving credit with legacy overdraft calculations.',
  },
  {
    code: 'PROD-12',
    name: 'Bank Staff Privilege Deposit',
    category: 'SPECIAL_SCHEME',
    aggregateAccountCount: 4800,
    annualRateBps: 600,
    minBalancePaise: 0n,
    penaltyAmountPaise: 0n,
    penaltyRuleCode: 'STAFF_EXEMPT',
    roundingPolicy: 'HALF_EVEN',
    isLegacyQuirkProduct: false,
    description: 'Employee welfare deposit with zero penalty exemptions.',
  },
  {
    code: 'PROD-13',
    name: 'NRE / NRI Rupee Savings',
    category: 'SPECIAL_SCHEME',
    aggregateAccountCount: 8470,
    annualRateBps: 415,
    minBalancePaise: 1000000n,
    penaltyAmountPaise: 10000n,
    penaltyRuleCode: 'MIN_BAL_NRE',
    roundingPolicy: 'HALF_EVEN',
    isLegacyQuirkProduct: true,
    description: 'Non-resident rupee savings subject to legacy rounding patches.',
  },
  {
    code: 'PROD-14',
    name: 'Legacy Heritage Special Scheme (1992)',
    category: 'LEGACY_EXOTIC',
    aggregateAccountCount: 30, // Exact Case Study invariant: 30 accounts in 14th product type
    annualRateBps: 650,
    minBalancePaise: 500000n, // Rs 5,000.00
    penaltyAmountPaise: 7500n, // Rs 75.00
    penaltyRuleCode: 'HERITAGE_1992',
    roundingPolicy: 'HALF_EVEN',
    isLegacyQuirkProduct: true,
    description:
      'Rare 1992 cooperative trustee scheme (30 total accounts). Tested via 100% census due to undocumented COBOL rules.',
  },
];

async function seed() {
  console.log('Starting CoreShift reproducible database seed...');

  // Verify aggregate sum = 900,000 and P14 = 30
  const totalAggregate = PRODUCTS.reduce((acc, p) => acc + p.aggregateAccountCount, 0);
  if (totalAggregate !== 900000) {
    throw new Error(`Product aggregate sum must be 900,000, got ${totalAggregate}`);
  }
  const p14Check = PRODUCTS.find((p) => p.code === 'PROD-14');
  if (!p14Check || p14Check.aggregateAccountCount !== 30) {
    throw new Error('PROD-14 must have exactly 30 accounts.');
  }

  // Guard against destructive reseeding in production unless explicitly authorized
  if (env.nodeEnv === 'production' && process.env.ALLOW_PRODUCTION_SEED !== 'true') {
    throw new Error(
      'Refusing destructive database reseed in production without ALLOW_PRODUCTION_SEED=true.'
    );
  }

  // Clear existing transactional & catalog tables in dependency order for idempotency
  await prisma.sequenceCounter.deleteMany();
  await prisma.notificationItem.deleteMany();
  await prisma.userSession.deleteMany();
  await prisma.reconciliationResult.deleteMany();
  await prisma.parallelRunBatch.deleteMany();
  await prisma.syntheticAccount.deleteMany();
  await prisma.bankingProduct.deleteMany();
  await prisma.qaTestCase.deleteMany();
  await prisma.qaDefect.deleteMany();
  await prisma.riskItem.deleteMany();
  await prisma.migrationActivity.deleteMany();
  await prisma.knowledgeCaptureTask.deleteMany();

  // 1. Seed Demo Admin User & Default Settings
  if (!env.demoAdminEmail || !env.demoAdminPassword) {
    throw new Error(
      'DEMO_ADMIN_EMAIL and DEMO_ADMIN_PASSWORD must be set in .env before running database/seed.ts.'
    );
  }
  const passwordHash = await bcrypt.hash(env.demoAdminPassword, 10);
  const adminUser = await prisma.user.upsert({
    where: { email: env.demoAdminEmail.toLowerCase() },
    update: {
      name: env.demoAdminName,
      passwordHash,
      role: 'MIGRATION_ARCHITECT',
      sessionVersion: 1,
    },
    create: {
      email: env.demoAdminEmail.toLowerCase(),
      name: env.demoAdminName,
      passwordHash,
      role: 'MIGRATION_ARCHITECT',
      passwordUpdatedAt: new Date(),
    },
  });

  await prisma.userSettings.upsert({
    where: { userId: adminUser.id },
    update: {},
    create: {
      userId: adminUser.id,
      theme: 'system',
      dateFormat: 'DD/MM/YYYY',
      numberFormat: 'en-IN',
      currencyDisplay: 'INR',
      defaultLandingPage: '/',
      defaultChartRange: 'weekly',
      tableRowsPerPage: 15,
      confirmDestructiveActions: true,
    },
  });

  await prisma.notificationItem.createMany({
    data: [
      {
        userId: adminUser.id,
        category: 'CRITICAL_RISK',
        title: 'SME Retirement Milestone (RSK-01)',
        message: '2 of 4 COBOL experts retire next year — urgent knowledge-capture interviews prioritized.',
        severity: 'warning',
        targetRoute: '/risk-management',
        isRead: false,
      },
      {
        userId: adminUser.id,
        category: 'PRODUCT_STATUS',
        title: 'Product 14 Census Loaded',
        message: 'All 30 heritage accounts in Product Type 14 loaded for 100% parallel-run verification.',
        severity: 'info',
        targetRoute: '/accounts',
        isRead: false,
      },
      {
        userId: adminUser.id,
        category: 'RECONCILIATION_MISMATCH',
        title: 'PR-BATCH-001 Flagged Discrepancies',
        message: '7 synthetic accounts diverged under active legacy COBOL quirks (0p tolerance).',
        severity: 'critical',
        targetRoute: '/parallel-run',
        isRead: false,
      },
      {
        userId: adminUser.id,
        category: 'FAILED_REGRESSION',
        title: '3 Regression Test Cases Flagged',
        message: 'TC-UNIT-03, TC-SYS-01 (Product 14), and TC-SYS-02 exposed pre-remediation COBOL quirks.',
        severity: 'warning',
        targetRoute: '/qa',
        isRead: true,
      },
    ],
  });

  // 2. Seed 14 Banking Products
  const productMap = new Map<string, number>();
  for (const prod of PRODUCTS) {
    const created = await prisma.bankingProduct.create({ data: prod });
    productMap.set(prod.code, created.id);
  }

  // 3. Seed Representative Synthetic Accounts
  // - 70 stratified samples across PROD-01 .. PROD-13 (including boundary, dormant, OD, and 1-paisa rounding midpoints)
  // - ALL 30 accounts for PROD-14 (100% census)
  const accountRows: Array<{
    accountNumber: string;
    productId: number;
    holderLabel: string;
    principalPaise: bigint;
    accrualDays: number;
    status: string;
    isBoundaryCase: boolean;
    boundaryNote: string | null;
    hasLegacyQuirk: boolean;
    legacyQuirkCode: string | null;
    lastInterestDate: string;
  }> = [];

  // Stratified samples for Products 1-13
  const productCodes1to13 = PRODUCTS.slice(0, 13);
  let seq = 1;

  for (const prod of productCodes1to13) {
    const pid = productMap.get(prod.code)!;
    const baseSamples: Array<{
      principal: bigint;
      days: number;
      status: string;
      boundary: boolean;
      note: string | null;
      quirk: boolean;
      quirkCode: string | null;
    }> = [
      // Standard healthy account
      {
        principal: prod.minBalancePaise + 2500000n,
        days: 30,
        status: 'ACTIVE',
        boundary: false,
        note: null,
        quirk: false,
        quirkCode: null,
      },
      // Exact minimum balance boundary
      {
        principal: prod.minBalancePaise > 0n ? prod.minBalancePaise : 50000n,
        days: 30,
        status: 'ACTIVE',
        boundary: true,
        note: 'Exact minimum balance threshold boundary (strict < vs <= check).',
        quirk: prod.code === 'PROD-01',
        quirkCode: prod.code === 'PROD-01' ? 'INCLUSIVE_MIN_BAL_BUG' : null,
      },
      // 1 paisa below minimum balance
      {
        principal: prod.minBalancePaise > 0n ? prod.minBalancePaise - 1n : 100n,
        days: 30,
        status: 'ACTIVE',
        boundary: true,
        note: '1 paisa below minimum balance threshold.',
        quirk: false,
        quirkCode: null,
      },
      // High-value account / potential rounding midpoint
      {
        principal: prod.code === 'PROD-13' ? 9125000n : 45000000n,
        days: prod.code === 'PROD-13' ? 1 : 31,
        status: 'ACTIVE',
        boundary: true,
        note:
          prod.code === 'PROD-13'
            ? 'Half-paisa rounding midpoint / truncation sensitivity check.'
            : 'High-balance ₹4.5L+ EOD check.',
        quirk: prod.code === 'PROD-13',
        quirkCode: prod.code === 'PROD-13' ? 'COBOL_DIV_TRUNCATE' : null,
      },
      // Dormant or Overdrawn edge case
      {
        principal:
          prod.penaltyRuleCode === 'OD_SURCHARGE' ? -450000n : 850000n,
        days: 30,
        status:
          prod.penaltyRuleCode === 'OD_SURCHARGE' ? 'OVERDRAWN' : 'DORMANT',
        boundary: true,
        note:
          prod.penaltyRuleCode === 'OD_SURCHARGE'
            ? 'Negative balance overdraft penal accrual case.'
            : 'Dormant account accrual freeze verification.',
        quirk: prod.code === 'PROD-11' || prod.code === 'PROD-03',
        quirkCode:
          prod.code === 'PROD-03'
            ? 'DORMANT_ACCRUAL_LEAK'
            : prod.code === 'PROD-11'
            ? 'COBOL_DIV_TRUNCATE'
            : null,
      },
    ];

    for (const s of baseSamples) {
      accountRows.push({
        accountNumber: `SYN-${prod.code.replace('PROD-', 'P')}-${String(seq).padStart(4, '0')}`,
        productId: pid,
        holderLabel: `SYNTH-ACCT-${String(seq).padStart(4, '0')}`,
        principalPaise: s.principal,
        accrualDays: s.days,
        status: s.status,
        isBoundaryCase: s.boundary,
        boundaryNote: s.note,
        hasLegacyQuirk: s.quirk,
        legacyQuirkCode: s.quirkCode,
        lastInterestDate: '2026-11-30',
      });
      seq += 1;
    }
  }

  // Extra controlled midpoint rounding account to demonstrate 1-paisa HALF_UP vs HALF_EVEN
  // Principal 20075 paise (Rs 200.75) @ 500 bps? Let's craft exact 0.50 paisa remainder:
  // principal * 730 * 1 / (365 * 10000) = principal * 2 / 10000 -> if principal = 2500 -> 0.50 paisa!
  // Let's use PROD-07 (710 bps) or PROD-01 (400 bps):
  // For PROD-01 (400 bps, 30 days): numerator = P * 400 * 30 = P * 12000; denom = 3650000.
  // 12000 / 3650000 = 12 / 3650 = 6 / 1825. If P = 1825 * 5 + 912.5? Wait: 6 * P / 1825 = k + 0.5 => 12 * P = 1825 * (2k + 1) -> not possible since 12 is even!
  // What about PROD-02 (375 bps, 30 days)? 375 * 30 = 11250 / 3650000 = 9 / 2920. Still odd/even: if P = 1460 => 9 * 1460 / 2920 = 4.5!
  // Check PROD-02 with P = 146000 paise (Rs 1,460.00): 146000 * 375 * 30 / 3650000 = 450.0 -> wait: 1460 -> 4.50 paise! Even better: P = 1460000? No, P = 1460 paise (Rs 14.60) -> 4.50 paise -> HALF_EVEN rounds 4.5 -> 4, HALF_UP rounds 4.5 -> 5 (exact 1-paisa diff!).
  // Or P = 1460 + 2920*100 = 293460 paise (Rs 2,934.60) -> 9 * 293460 / 2920 = 904.5 paise! HALF_EVEN -> 904, HALF_UP -> 905! Exact 1-paisa midpoint!
  accountRows.push({
    accountNumber: 'SYN-P02-MIDPT',
    productId: productMap.get('PROD-02')!,
    holderLabel: 'SYNTH-ROUNDING-MIDPOINT-01',
    principalPaise: 293460n, // Rs 2,934.60 -> 904.50p interest -> HALF_EVEN=904p, HALF_UP=905p
    accrualDays: 30,
    status: 'ACTIVE',
    isBoundaryCase: true,
    boundaryNote: 'Exact 0.50-paisa midpoint boundary (904.5p) testing 1-paisa HALF_UP vs HALF_EVEN tolerance.',
    hasLegacyQuirk: false,
    legacyQuirkCode: null,
    lastInterestDate: '2026-11-30',
  });

  // ALL 30 accounts for PROD-14 (100% census requirement)
  const p14Id = productMap.get('PROD-14')!;
  for (let i = 1; i <= 30; i += 1) {
    const isExactMinBoundary = i === 5;
    const isBelowMin = i === 12;
    const isHeritage360Quirk = i === 19 || i === 27;
    const isDormant = i === 24;
    const isClosed = i === 30;

    let principal = BigInt(750000 + i * 125000);
    if (isExactMinBoundary) principal = 500000n;
    if (isBelowMin) principal = 499999n;

    accountRows.push({
      accountNumber: `SYN-P14-${String(i).padStart(3, '0')}`,
      productId: p14Id,
      holderLabel: `SYNTH-P14-TRUSTEE-${String(i).padStart(2, '0')}`,
      principalPaise: principal,
      accrualDays: 30,
      status: isDormant ? 'DORMANT' : isClosed ? 'CLOSED' : 'ACTIVE',
      isBoundaryCase:
        isExactMinBoundary || isBelowMin || isHeritage360Quirk || isDormant || isClosed,
      boundaryNote: isExactMinBoundary
        ? 'Exact ₹5,000.00 minimum balance boundary in Product 14.'
        : isBelowMin
        ? '1 paisa below ₹5,000.00 minimum balance in Product 14.'
        : isHeritage360Quirk
        ? '1996 COBOL 360-day commercial basis patch on heritage deposit.'
        : isDormant
        ? 'Dormant trustee account in Product 14.'
        : isClosed
        ? 'Closed legacy account retained for audit parity.'
        : null,
      hasLegacyQuirk: isHeritage360Quirk,
      legacyQuirkCode: isHeritage360Quirk ? 'COBOL_360_BASIS' : null,
      lastInterestDate: '2026-11-30',
    });
  }

  for (const row of accountRows) {
    await prisma.syntheticAccount.create({ data: row });
  }

  // 4. Execute Initial Parallel-Run Batch (showing controlled mismatch detection)
  await executeParallelRunBatch({
    batchName: 'Baseline Parallel Run #01 (Pre-Remediation Quirk Detection)',
    simulateQuirks: true,
    allowAuthorizedRounding: false,
    triggeredBy: env.demoAdminEmail,
  });

  // 5. Seed QA Test Cases (Unit, Integration, System, Acceptance / White-Box, Black-Box, Regression)
  const testCases = [
    {
      code: 'TC-UNIT-01',
      title: 'Exact integer-paisa interest calculation (zero float drift)',
      testLevel: 'UNIT',
      technique: 'WHITE_BOX',
      moduleName: 'Modern Engine',
      status: 'PASSED',
      executionMs: 4,
      assertionSummary: 'Verified 4.00% over 30 days on ₹4,50,000.00 returns exact BigInt paise.',
    },
    {
      code: 'TC-UNIT-02',
      title: 'COBOL ROUNDED HALF_UP vs HALF_EVEN midpoint detection',
      testLevel: 'UNIT',
      technique: 'WHITE_BOX',
      moduleName: 'Reconciliation Engine',
      status: 'PASSED',
      executionMs: 6,
      assertionSummary: '1-paisa midpoint variance (904p vs 905p) flagged under zero-tolerance default.',
    },
    {
      code: 'TC-UNIT-03',
      title: 'Strict < vs legacy <= minimum balance penalty boundary',
      testLevel: 'UNIT',
      technique: 'BLACK_BOX',
      moduleName: 'Penalty Rules',
      status: 'FAILED',
      executionMs: 5,
      assertionSummary: 'PROD-01 boundary account at exact ₹1,000.00 triggers legacy PATCH-1998 fee.',
    },
    {
      code: 'TC-INT-01',
      title: 'Dual-engine independent execution over SQLite synthetic accounts',
      testLevel: 'INTEGRATION',
      technique: 'REGRESSION',
      moduleName: 'Parallel Run API',
      status: 'PASSED',
      executionMs: 42,
      assertionSummary: 'Batch persisted to SQLite with zero data loss across 96 synthetic accounts.',
    },
    {
      code: 'TC-INT-02',
      title: 'CSRF and HTTP-only session cookie enforcement on /api/parallel-run/execute',
      testLevel: 'INTEGRATION',
      technique: 'BLACK_BOX',
      moduleName: 'Auth Middleware',
      status: 'PASSED',
      executionMs: 18,
      assertionSummary: 'Unauthenticated and missing-CSRF requests rejected with 401/403.',
    },
    {
      code: 'TC-SYS-01',
      title: 'Product 14 100% Census verification (all 30 heritage accounts)',
      testLevel: 'SYSTEM',
      technique: 'REGRESSION',
      moduleName: 'Product 14 Census',
      status: 'FAILED',
      executionMs: 31,
      assertionSummary: '2 accounts in PROD-14 exposed undocumented 360-day basis patch from 1996.',
    },
    {
      code: 'TC-SYS-02',
      title: 'Dormant account interest freeze across 14 product types',
      testLevel: 'SYSTEM',
      technique: 'BLACK_BOX',
      moduleName: 'EOD Batch',
      status: 'FAILED',
      executionMs: 22,
      assertionSummary: 'PROD-03 dormant sample leaked 1-day residual interest in legacy batch.',
    },
    {
      code: 'TC-ACC-01',
      title: 'Zero unexplained variance sign-off gate (Post-Remediation)',
      testLevel: 'ACCEPTANCE',
      technique: 'REGRESSION',
      moduleName: 'Cutover Gate',
      status: 'PASSED',
      executionMs: 35,
      assertionSummary: 'With quirks remediated & authorized rounding active, 0 unexplained mismatches remain.',
    },
  ];

  for (const tc of testCases) {
    await prisma.qaTestCase.create({ data: tc });
  }

  // 6. Seed QA Defects
  const defects = [
    {
      code: 'DEF-001',
      title: 'PROD-14 uses 360-day basis in 1996 COBOL sub-routine',
      severity: 'CRITICAL',
      phase: 'PRE_RELEASE',
      status: 'IN_REVIEW',
      moduleName: 'PROD-14 Heritage',
      description: 'Accounts SYN-P14-019 and SYN-P14-027 diverged due to 360-day commercial divisor.',
      resolutionNote: 'Confirmed with SME-1; modern rule adapter drafted for Wave 2.',
    },
    {
      code: 'DEF-002',
      title: 'PROD-01 minimum balance check used <= instead of < in 1998 patch',
      severity: 'HIGH',
      phase: 'PRE_RELEASE',
      status: 'OPEN',
      moduleName: 'Penalty Engine',
      description: 'Exact ₹1,000.00 balance incurred ₹50.00 fee in legacy COBOL.',
      resolutionNote: 'Pending sign-off from Cooperative Compliance on intended rule.',
    },
    {
      code: 'DEF-003',
      title: '1-paisa midpoint divergence on HALF_UP vs HALF_EVEN',
      severity: 'MEDIUM',
      phase: 'PRE_RELEASE',
      status: 'RESOLVED',
      moduleName: 'Rounding Policy',
      description: '0.50 paisa midpoint rounded differently between COBOL ROUNDED and Banker rounding.',
      resolutionNote: 'Documented under authorized Rule RBI-RND-01.',
    },
    {
      code: 'DEF-004',
      title: 'Dormant Senior Citizen account accrued 1-day residual interest',
      severity: 'HIGH',
      phase: 'POST_RELEASE',
      status: 'OPEN',
      moduleName: 'Dormant Batch',
      description: 'Representative simulation of post-release edge case caught by audit monitoring.',
      resolutionNote: 'Containment patch queued in Strangler Gateway.',
    },
  ];

  for (const def of defects) {
    await prisma.qaDefect.create({ data: def });
  }

  // 7. Seed RMMM Risk Register
  const risks = [
    {
      code: 'RSK-01',
      title: 'Loss of institutional COBOL knowledge (2 of 4 experts retiring)',
      category: 'KNOWLEDGE_LOSS',
      probability: 5,
      impact: 5,
      riskScore: 25,
      priority: 'CRITICAL',
      owner: 'Program Manager & Tech Lead',
      status: 'MITIGATING',
      mitigationPlan:
        'Execute structured shadow-recording, COBOL AST/call-graph extraction, and weekly rule-verification workshops with SME-1 and SME-2 6 months prior to retirement.',
      monitoringMetric: '% of 14 product rulebooks signed off by retiring SMEs before target exit dates.',
      contingencyPlan:
        'Retain retiring experts on fixed-hour post-retirement advisory retainer and freeze non-critical legacy patches.',
      retirementLink: 'SME-1 (Retiring Q2 Next Year) & SME-2 (Retiring Q4 Next Year)',
    },
    {
      code: 'RSK-02',
      title: 'Financial calculation divergence (1-paisa+ across 900,000 accounts)',
      category: 'FINANCIAL_DIVERGENCE',
      probability: 4,
      impact: 5,
      riskScore: 20,
      priority: 'CRITICAL',
      owner: 'Chief QA & Reconciliation Lead',
      status: 'MITIGATING',
      mitigationPlan:
        'Run parallel shadow engines using BigInt integer paise, enforce 0-paisa unexplained variance, and test 100% of Product 14 (30 accounts) + stratified sample.',
      monitoringMetric: 'Unexplained mismatch count per nightly parallel batch (Target: 0).',
      contingencyPlan:
        'Block module cutover automatically if any unexplained discrepancy >= 1 paisa appears.',
      retirementLink: null,
    },
    {
      code: 'RSK-03',
      title: '02:00 AM production cutover failure or partial ledger corruption',
      category: 'CUTOVER',
      probability: 3,
      impact: 5,
      riskScore: 15,
      priority: 'HIGH',
      owner: 'Release & SRE Lead',
      status: 'MONITORING',
      mitigationPlan:
        'Adopt Strangler-Fig wave cutover (no big-bang), pre-staged 02:00 AM dry-run rehearsals, and instant gateway routing toggle.',
      monitoringMetric: 'Gateway health-check error rate & ledger checksum parity during cutover window.',
      contingencyPlan:
        'Trigger automated < 5-minute Strangler Gateway rollback to COBOL core if checksum or error threshold trips.',
      retirementLink: null,
    },
    {
      code: 'RSK-04',
      title: 'Undocumented 1989–2004 data anomalies in Product 14 (30 accounts)',
      category: 'DATA_MIGRATION',
      probability: 4,
      impact: 4,
      riskScore: 16,
      priority: 'CRITICAL',
      owner: 'Data Engineering Lead',
      status: 'MITIGATING',
      mitigationPlan:
        'Treat Product 14 via 100% census testing instead of sampling and audit every historical patch flag.',
      monitoringMetric: '30/30 Product 14 accounts achieving consecutive 14-day zero-paisa parity.',
      contingencyPlan:
        'Keep Product 14 routed to legacy COBOL module via Strangler-Fig until manual sign-off.',
      retirementLink: 'SME-1 Historical Trustee Rules',
    },
    {
      code: 'RSK-05',
      title: 'Instant-payment regulatory throughput bottleneck during dual-write',
      category: 'INTEGRATION',
      probability: 3,
      impact: 4,
      riskScore: 12,
      priority: 'HIGH',
      owner: 'Platform Architect',
      status: 'MONITORING',
      mitigationPlan:
        'Use asynchronous shadow-bus event mirroring so modern instant-payment latency is decoupled from COBOL batch reads.',
      monitoringMetric: 'p99 payment API latency (< 120 ms) and shadow queue lag.',
      contingencyPlan:
        'Shed non-critical shadow replay to off-peak window while preserving ledger write integrity.',
      retirementLink: null,
    },
    {
      code: 'RSK-06',
      title: 'Unauthorized access or tampering with reconciliation ledgers',
      category: 'SECURITY',
      probability: 2,
      impact: 5,
      riskScore: 10,
      priority: 'HIGH',
      owner: 'Security Officer',
      status: 'CONTROLLED',
      mitigationPlan:
        'Enforce bcrypt auth, HTTP-only signed session cookies, CSRF validation, and immutable append-only batch audit logs.',
      monitoringMetric: 'Failed auth attempts & CSRF/audit integrity checks.',
      contingencyPlan:
        'Revoke active sessions, rotate SESSION_SECRET, and lock cutover approvals.',
      retirementLink: null,
    },
  ];

  for (const r of risks) {
    await prisma.riskItem.create({ data: r });
  }

  // 8. Seed Knowledge Capture Tasks (4 COBOL Experts, 2 Retiring)
  const ktTasks = [
    {
      expertCode: 'SME-1 (Retiring)',
      expertRole: 'Principal COBOL Ledger Architect (Since 1991)',
      retiringNextYear: true,
      targetRetirementDate: '2027-06-30',
      topic: 'Product 14 Heritage 1992 Scheme & 360-Day Patch Rules',
      moduleScope: 'PROD-14 / INTEREST-SUB',
      status: 'URGENT',
      artifactRef: 'REC-REQ-04',
    },
    {
      expertCode: 'SME-1 (Retiring)',
      expertRole: 'Principal COBOL Ledger Architect (Since 1991)',
      retiringNextYear: true,
      targetRetirementDate: '2027-06-30',
      topic: '1998 Minimum Balance Penalty Boundary Logic (<= vs <)',
      moduleScope: 'PROD-01 / PENALTY-CHK',
      status: 'IN_PROGRESS',
      artifactRef: 'REC-REQ-02',
    },
    {
      expertCode: 'SME-2 (Retiring)',
      expertRole: 'Senior Batch JCL & EOD Specialist (Since 1995)',
      retiringNextYear: true,
      targetRetirementDate: '2027-10-31',
      topic: 'Overnight EOD Cutoff & Dormant Account Flag Handling',
      moduleScope: 'EOD-JCL-09 / DORMANT',
      status: 'URGENT',
      artifactRef: 'REC-REQ-05',
    },
    {
      expertCode: 'SME-3',
      expertRole: 'Core Deposits & Term Interest Specialist',
      retiringNextYear: false,
      targetRetirementDate: 'Active (Retained)',
      topic: 'COMP-3 Fixed-Point Rounding & RBI Interest Directives',
      moduleScope: 'PROD-07 / PROD-08 / PROD-13',
      status: 'COMPLETED',
      artifactRef: 'REC-REQ-01',
    },
    {
      expertCode: 'SME-4',
      expertRole: 'Credit, Overdraft & Clearing Interface Lead',
      retiringNextYear: false,
      targetRetirementDate: 'Active (Retained)',
      topic: 'MSME & Kisan Overdraft Penal Surcharge Subroutines',
      moduleScope: 'PROD-10 / PROD-11',
      status: 'COMPLETED',
      artifactRef: 'REC-REQ-03',
    },
  ];

  for (const kt of ktTasks) {
    await prisma.knowledgeCaptureTask.create({ data: kt });
  }

  // 9. Seed Migration Activities (for Overview Activity List & Tabs)
  const activities = [
    {
      title: 'Parallel Run Batch #01',
      subtitle: 'COBOL vs Modern Engine • 14 Products',
      category: 'CRITICAL',
      statusLabel: 'Flagged',
      metricLabel: '0p Tolerance',
      durationStr: '96 accts',
      scoreStr: 'Mismatches',
      targetRoute: '/parallel-run',
      iconName: 'GitCompare',
    },
    {
      title: 'SME-1 & SME-2 Knowledge Capture',
      subtitle: '2 Retiring COBOL Experts • Urgent Interviews',
      category: 'CRITICAL',
      statusLabel: 'Urgent',
      metricLabel: '2 Retiring',
      durationStr: 'Q2 / Q4',
      scoreStr: 'Score 25',
      targetRoute: '/risk-management',
      iconName: 'AlertTriangle',
    },
    {
      title: 'Product 14 Full Census Check',
      subtitle: 'All 30 Rare Heritage Accounts Verified',
      category: 'RECENT',
      statusLabel: 'Active',
      metricLabel: '30 / 30',
      durationStr: '100% Scope',
      scoreStr: 'P14 Rules',
      targetRoute: '/accounts',
      iconName: 'Database',
    },
    {
      title: 'COCOMO Semi-Detached Audit',
      subtitle: '1,200 KLOC vs 220 KLOC Board Report',
      category: 'COMPLETED',
      statusLabel: 'Done',
      metricLabel: '1,260.8 PM',
      durationStr: '30.4 mo',
      scoreStr: '81.67% LOC',
      targetRoute: '/estimation',
      iconName: 'Calculator',
    },
    {
      title: 'Strangler-Fig Gateway Blueprint',
      subtitle: '7 UML Diagrams & Deployment Topology',
      category: 'COMPLETED',
      statusLabel: 'Done',
      metricLabel: '7 Diagrams',
      durationStr: 'Wave 2',
      scoreStr: 'Approved',
      targetRoute: '/architecture',
      iconName: 'Network',
    },
  ];

  for (const act of activities) {
    await prisma.migrationActivity.create({ data: act });
  }

  console.log('CoreShift seed completed successfully.');
}

seed()
  .catch((err) => {
    console.error('Seed failed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

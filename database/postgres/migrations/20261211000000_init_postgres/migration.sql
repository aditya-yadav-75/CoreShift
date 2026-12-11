-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateTable
CREATE TABLE "User" (
    "id" SERIAL NOT NULL,
    "email" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "role" TEXT NOT NULL DEFAULT 'MIGRATION_ARCHITECT',
    "passwordHash" TEXT NOT NULL,
    "avatarDataUrl" TEXT,
    "passwordUpdatedAt" TIMESTAMP(3),
    "sessionVersion" INTEGER NOT NULL DEFAULT 1,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "UserSession" (
    "id" TEXT NOT NULL,
    "userId" INTEGER NOT NULL,
    "userAgent" TEXT NOT NULL,
    "ipAddress" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "lastActiveAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "revokedAt" TIMESTAMP(3),

    CONSTRAINT "UserSession_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "UserSettings" (
    "id" SERIAL NOT NULL,
    "userId" INTEGER NOT NULL,
    "theme" TEXT NOT NULL DEFAULT 'system',
    "notifyMigrationComplete" BOOLEAN NOT NULL DEFAULT true,
    "notifyReconciliationMismatch" BOOLEAN NOT NULL DEFAULT true,
    "notifyFailedRegression" BOOLEAN NOT NULL DEFAULT true,
    "notifyCriticalRisk" BOOLEAN NOT NULL DEFAULT true,
    "notifySecurity" BOOLEAN NOT NULL DEFAULT true,
    "notifyProductStatus" BOOLEAN NOT NULL DEFAULT true,
    "dateFormat" TEXT NOT NULL DEFAULT 'DD/MM/YYYY',
    "numberFormat" TEXT NOT NULL DEFAULT 'en-IN',
    "currencyDisplay" TEXT NOT NULL DEFAULT 'INR',
    "defaultLandingPage" TEXT NOT NULL DEFAULT '/',
    "defaultChartRange" TEXT NOT NULL DEFAULT 'weekly',
    "tableRowsPerPage" INTEGER NOT NULL DEFAULT 15,
    "confirmDestructiveActions" BOOLEAN NOT NULL DEFAULT true,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "UserSettings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "NotificationItem" (
    "id" SERIAL NOT NULL,
    "userId" INTEGER NOT NULL,
    "category" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "severity" TEXT NOT NULL,
    "targetRoute" TEXT NOT NULL,
    "isRead" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "NotificationItem_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SequenceCounter" (
    "name" TEXT NOT NULL,
    "value" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "SequenceCounter_pkey" PRIMARY KEY ("name")
);

-- CreateTable
CREATE TABLE "BankingProduct" (
    "id" SERIAL NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "aggregateAccountCount" INTEGER NOT NULL,
    "annualRateBps" INTEGER NOT NULL,
    "minBalancePaise" BIGINT NOT NULL,
    "penaltyAmountPaise" BIGINT NOT NULL,
    "penaltyRuleCode" TEXT NOT NULL,
    "roundingPolicy" TEXT NOT NULL DEFAULT 'HALF_EVEN',
    "isLegacyQuirkProduct" BOOLEAN NOT NULL DEFAULT false,
    "description" TEXT NOT NULL,

    CONSTRAINT "BankingProduct_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SyntheticAccount" (
    "id" SERIAL NOT NULL,
    "accountNumber" TEXT NOT NULL,
    "productId" INTEGER NOT NULL,
    "holderLabel" TEXT NOT NULL,
    "principalPaise" BIGINT NOT NULL,
    "accrualDays" INTEGER NOT NULL DEFAULT 30,
    "status" TEXT NOT NULL DEFAULT 'ACTIVE',
    "isBoundaryCase" BOOLEAN NOT NULL DEFAULT false,
    "boundaryNote" TEXT,
    "hasLegacyQuirk" BOOLEAN NOT NULL DEFAULT false,
    "legacyQuirkCode" TEXT,
    "lastInterestDate" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SyntheticAccount_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ParallelRunBatch" (
    "id" SERIAL NOT NULL,
    "batchCode" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'COMPLETED',
    "simulateQuirks" BOOLEAN NOT NULL DEFAULT true,
    "totalChecked" INTEGER NOT NULL,
    "matchedCount" INTEGER NOT NULL,
    "authorizedVarianceCount" INTEGER NOT NULL,
    "mismatchCount" INTEGER NOT NULL,
    "totalLegacyPaise" BIGINT NOT NULL,
    "totalModernPaise" BIGINT NOT NULL,
    "triggeredBy" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "completedAt" TIMESTAMP(3),

    CONSTRAINT "ParallelRunBatch_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ReconciliationResult" (
    "id" SERIAL NOT NULL,
    "batchId" INTEGER NOT NULL,
    "accountId" INTEGER NOT NULL,
    "legacyInterestPaise" BIGINT NOT NULL,
    "modernInterestPaise" BIGINT NOT NULL,
    "legacyPenaltyPaise" BIGINT NOT NULL,
    "modernPenaltyPaise" BIGINT NOT NULL,
    "legacyEodPaise" BIGINT NOT NULL,
    "modernEodPaise" BIGINT NOT NULL,
    "diffInterestPaise" BIGINT NOT NULL,
    "diffPenaltyPaise" BIGINT NOT NULL,
    "diffEodPaise" BIGINT NOT NULL,
    "status" TEXT NOT NULL,
    "errorCategory" TEXT NOT NULL,
    "explanation" TEXT NOT NULL,
    "authorizedRuleApplied" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ReconciliationResult_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "QaTestCase" (
    "id" SERIAL NOT NULL,
    "code" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "testLevel" TEXT NOT NULL,
    "technique" TEXT NOT NULL,
    "moduleName" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "executionMs" INTEGER NOT NULL,
    "assertionSummary" TEXT NOT NULL,
    "lastRunAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "QaTestCase_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "QaDefect" (
    "id" SERIAL NOT NULL,
    "code" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "severity" TEXT NOT NULL,
    "phase" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "moduleName" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "resolutionNote" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "QaDefect_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RiskItem" (
    "id" SERIAL NOT NULL,
    "code" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "probability" INTEGER NOT NULL,
    "impact" INTEGER NOT NULL,
    "riskScore" INTEGER NOT NULL,
    "priority" TEXT NOT NULL,
    "owner" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "mitigationPlan" TEXT NOT NULL,
    "monitoringMetric" TEXT NOT NULL,
    "contingencyPlan" TEXT NOT NULL,
    "retirementLink" TEXT,

    CONSTRAINT "RiskItem_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MigrationActivity" (
    "id" SERIAL NOT NULL,
    "title" TEXT NOT NULL,
    "subtitle" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "statusLabel" TEXT NOT NULL,
    "metricLabel" TEXT NOT NULL,
    "durationStr" TEXT NOT NULL,
    "scoreStr" TEXT NOT NULL,
    "targetRoute" TEXT NOT NULL,
    "iconName" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "MigrationActivity_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "KnowledgeCaptureTask" (
    "id" SERIAL NOT NULL,
    "expertCode" TEXT NOT NULL,
    "expertRole" TEXT NOT NULL,
    "retiringNextYear" BOOLEAN NOT NULL,
    "targetRetirementDate" TEXT NOT NULL,
    "topic" TEXT NOT NULL,
    "moduleScope" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "artifactRef" TEXT NOT NULL,

    CONSTRAINT "KnowledgeCaptureTask_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");

-- CreateIndex
CREATE UNIQUE INDEX "UserSettings_userId_key" ON "UserSettings"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "BankingProduct_code_key" ON "BankingProduct"("code");

-- CreateIndex
CREATE UNIQUE INDEX "SyntheticAccount_accountNumber_key" ON "SyntheticAccount"("accountNumber");

-- CreateIndex
CREATE UNIQUE INDEX "ParallelRunBatch_batchCode_key" ON "ParallelRunBatch"("batchCode");

-- CreateIndex
CREATE UNIQUE INDEX "QaTestCase_code_key" ON "QaTestCase"("code");

-- CreateIndex
CREATE UNIQUE INDEX "QaDefect_code_key" ON "QaDefect"("code");

-- CreateIndex
CREATE UNIQUE INDEX "RiskItem_code_key" ON "RiskItem"("code");

-- AddForeignKey
ALTER TABLE "UserSession" ADD CONSTRAINT "UserSession_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UserSettings" ADD CONSTRAINT "UserSettings_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "NotificationItem" ADD CONSTRAINT "NotificationItem_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SyntheticAccount" ADD CONSTRAINT "SyntheticAccount_productId_fkey" FOREIGN KEY ("productId") REFERENCES "BankingProduct"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ReconciliationResult" ADD CONSTRAINT "ReconciliationResult_batchId_fkey" FOREIGN KEY ("batchId") REFERENCES "ParallelRunBatch"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ReconciliationResult" ADD CONSTRAINT "ReconciliationResult_accountId_fkey" FOREIGN KEY ("accountId") REFERENCES "SyntheticAccount"("id") ON DELETE CASCADE ON UPDATE CASCADE;

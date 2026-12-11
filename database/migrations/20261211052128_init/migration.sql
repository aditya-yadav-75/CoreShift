-- CreateTable
CREATE TABLE "User" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "email" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "role" TEXT NOT NULL DEFAULT 'MIGRATION_ARCHITECT',
    "passwordHash" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateTable
CREATE TABLE "BankingProduct" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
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
    "description" TEXT NOT NULL
);

-- CreateTable
CREATE TABLE "SyntheticAccount" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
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
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "SyntheticAccount_productId_fkey" FOREIGN KEY ("productId") REFERENCES "BankingProduct" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "ParallelRunBatch" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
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
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "completedAt" DATETIME
);

-- CreateTable
CREATE TABLE "ReconciliationResult" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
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
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "ReconciliationResult_batchId_fkey" FOREIGN KEY ("batchId") REFERENCES "ParallelRunBatch" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "ReconciliationResult_accountId_fkey" FOREIGN KEY ("accountId") REFERENCES "SyntheticAccount" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "QaTestCase" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "code" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "testLevel" TEXT NOT NULL,
    "technique" TEXT NOT NULL,
    "moduleName" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "executionMs" INTEGER NOT NULL,
    "assertionSummary" TEXT NOT NULL,
    "lastRunAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateTable
CREATE TABLE "QaDefect" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "code" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "severity" TEXT NOT NULL,
    "phase" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "moduleName" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "resolutionNote" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateTable
CREATE TABLE "RiskItem" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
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
    "retirementLink" TEXT
);

-- CreateTable
CREATE TABLE "MigrationActivity" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "title" TEXT NOT NULL,
    "subtitle" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "statusLabel" TEXT NOT NULL,
    "metricLabel" TEXT NOT NULL,
    "durationStr" TEXT NOT NULL,
    "scoreStr" TEXT NOT NULL,
    "targetRoute" TEXT NOT NULL,
    "iconName" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateTable
CREATE TABLE "KnowledgeCaptureTask" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "expertCode" TEXT NOT NULL,
    "expertRole" TEXT NOT NULL,
    "retiringNextYear" BOOLEAN NOT NULL,
    "targetRetirementDate" TEXT NOT NULL,
    "topic" TEXT NOT NULL,
    "moduleScope" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "artifactRef" TEXT NOT NULL
);

-- CreateIndex
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");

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

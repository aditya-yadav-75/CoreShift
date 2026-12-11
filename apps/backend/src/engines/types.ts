import type { RoundingMode } from './money.js';

export interface AccountCalculationInput {
  accountId: number;
  accountNumber: string;
  productCode: string;
  productName: string;
  accountStatus: string;
  principalPaise: bigint;
  annualRateBps: number;
  accrualDays: number;
  minBalancePaise: bigint;
  penaltyAmountPaise: bigint;
  penaltyRuleCode: string;
  roundingPolicy: RoundingMode;
  hasLegacyQuirk: boolean;
  legacyQuirkCode: string | null;
}

export interface EngineCalculationOutput {
  engineName: 'LEGACY_COBOL_SIM' | 'MODERN_CORESHIFT';
  interestPaise: bigint;
  penaltyPaise: bigint;
  endOfDayBalancePaise: bigint;
  appliedDayBasis: number;
  appliedRounding: RoundingMode;
  ruleTrace: string[];
}

export interface ReconciliationRunOptions {
  simulateQuirks: boolean;
  allowAuthorizedRounding: boolean;
}

export interface AccountReconciliationComparison {
  accountId: number;
  accountNumber: string;
  productCode: string;
  legacy: EngineCalculationOutput;
  modern: EngineCalculationOutput;
  diffInterestPaise: bigint;
  diffPenaltyPaise: bigint;
  diffEodPaise: bigint;
  status: 'MATCHED' | 'AUTHORIZED_ROUNDING' | 'MISMATCH';
  errorCategory:
    | 'NONE'
    | 'ROUNDING_VARIANCE'
    | 'INTEREST_RULE_DRIFT'
    | 'PENALTY_THRESHOLD_MISMATCH'
    | 'EOD_BALANCE_MISMATCH'
    | 'LEGACY_QUIRK_UNDOCUMENTED';
  authorizedRuleApplied: boolean;
  explanation: string;
}

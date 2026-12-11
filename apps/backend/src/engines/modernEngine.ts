import { computeInterestPaise, type RoundingMode } from './money.js';
import type { AccountCalculationInput, EngineCalculationOutput } from './types.js';

/**
 * Independent Modern CoreShift Calculation Engine (Target 220 KLOC Architecture).
 * Implements clean, documented regulatory domain rules in exact integer paise
 * with Banker's Rounding (HALF_EVEN) and strict boundary guards.
 */
export function calculateModernCoreOutput(
  input: AccountCalculationInput
): EngineCalculationOutput {
  const ruleTrace: string[] = [];
  const appliedDayBasis = 365;
  const appliedRounding: RoundingMode = input.roundingPolicy;

  if (input.accountStatus !== 'ACTIVE' && input.accountStatus !== 'OVERDRAWN') {
    ruleTrace.push(`MOD-STAT-01: Non-active status (${input.accountStatus}) halts interest & fees`);
    return {
      engineName: 'MODERN_CORESHIFT',
      interestPaise: 0n,
      penaltyPaise: 0n,
      endOfDayBalancePaise: input.principalPaise,
      appliedDayBasis,
      appliedRounding,
      ruleTrace,
    };
  }

  let interestPaise = 0n;
  if (input.principalPaise > 0n) {
    interestPaise = computeInterestPaise(
      input.principalPaise,
      input.annualRateBps,
      input.accrualDays,
      appliedRounding,
      appliedDayBasis
    );
    ruleTrace.push(
      `MOD-INT-01: ${input.annualRateBps} bps * ${input.accrualDays}d / ${appliedDayBasis}d (${appliedRounding})`
    );
  }

  let penaltyPaise = 0n;
  if (input.minBalancePaise > 0n && input.penaltyAmountPaise > 0n) {
    // Modern spec: strictly less than minimum balance triggers fee
    if (input.principalPaise < input.minBalancePaise) {
      penaltyPaise = input.penaltyAmountPaise;
      ruleTrace.push(`MOD-PEN-01: Strict < min balance breach -> ${penaltyPaise}p`);
    }
  }

  if (input.principalPaise < 0n && input.penaltyRuleCode === 'OD_SURCHARGE') {
    const odFee = computeInterestPaise(
      -input.principalPaise,
      1800,
      input.accrualDays,
      appliedRounding,
      appliedDayBasis
    );
    penaltyPaise += odFee;
    ruleTrace.push(`MOD-OD-02: Overdraft penal charge @ 1800 bps -> ${odFee}p`);
  }

  const endOfDayBalancePaise = input.principalPaise + interestPaise - penaltyPaise;

  return {
    engineName: 'MODERN_CORESHIFT',
    interestPaise,
    penaltyPaise,
    endOfDayBalancePaise,
    appliedDayBasis,
    appliedRounding,
    ruleTrace,
  };
}

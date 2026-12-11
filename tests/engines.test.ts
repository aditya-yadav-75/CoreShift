import { describe, expect, it } from 'vitest';
import { calculateLegacyCobolOutput } from '../apps/backend/src/engines/legacyEngine.js';
import { calculateModernCoreOutput } from '../apps/backend/src/engines/modernEngine.js';
import {
  computeInterestPaise,
  divideWithRounding,
  formatPaiseINR,
} from '../apps/backend/src/engines/money.js';
import { reconcileAccount } from '../apps/backend/src/engines/reconciliationEngine.js';
import type { AccountCalculationInput } from '../apps/backend/src/engines/types.js';

function makeInput(overrides: Partial<AccountCalculationInput> = {}): AccountCalculationInput {
  return {
    accountId: 1,
    accountNumber: 'SYN-TEST-001',
    productCode: 'PROD-01',
    productName: 'Regular Cooperative Savings',
    accountStatus: 'ACTIVE',
    principalPaise: 10000000n, // Rs 1,00,000.00
    annualRateBps: 400, // 4.00%
    accrualDays: 30,
    minBalancePaise: 100000n, // Rs 1,000.00
    penaltyAmountPaise: 5000n, // Rs 50.00
    penaltyRuleCode: 'MIN_BAL_STD',
    roundingPolicy: 'HALF_EVEN',
    hasLegacyQuirk: false,
    legacyQuirkCode: null,
    ...overrides,
  };
}

describe('Exact Integer-Paisa Financial Arithmetic', () => {
  it('avoids floating-point drift on large INR principals', () => {
    // ₹1,00,00,000.00 (1e9 paise) @ 7.10% (710 bps) for 365 days = exact ₹7,10,000.00 (71,000,000 paise)
    const interest = computeInterestPaise(1_000_000_000n, 710, 365, 'HALF_EVEN');
    expect(interest).toBe(71_000_000n);
    expect(formatPaiseINR(interest)).toBe('₹7,10,000.00');
  });

  it('distinguishes TRUNCATE, HALF_UP, and HALF_EVEN at exact 0.50 midpoint', () => {
    expect(divideWithRounding(9n, 2n, 'TRUNCATE')).toBe(4n);
    expect(divideWithRounding(9n, 2n, 'HALF_UP')).toBe(5n);
    expect(divideWithRounding(9n, 2n, 'HALF_EVEN')).toBe(4n); // rounds to even 4
    expect(divideWithRounding(11n, 2n, 'HALF_EVEN')).toBe(6n); // rounds to even 6
  });
});

describe('Independent Legacy COBOL vs Modern CoreShift Engines', () => {
  it('achieves zero-paisa parity on standard aligned accounts', () => {
    const input = makeInput();
    const legacy = calculateLegacyCobolOutput(input, true);
    const modern = calculateModernCoreOutput(input);
    const comp = reconcileAccount(input, {
      simulateQuirks: true,
      allowAuthorizedRounding: false,
    });

    expect(legacy.interestPaise).toBe(modern.interestPaise);
    expect(legacy.penaltyPaise).toBe(modern.penaltyPaise);
    expect(legacy.endOfDayBalancePaise).toBe(modern.endOfDayBalancePaise);
    expect(comp.status).toBe('MATCHED');
    expect(comp.diffEodPaise).toBe(0n);
  });

  it('flags a 1-paisa midpoint rounding discrepancy under strict zero-tolerance default', () => {
    // 293,460 paise @ 375 bps for 30 days = 904.5 paise -> HALF_UP=905p, HALF_EVEN=904p
    const midpoint = makeInput({
      principalPaise: 293460n,
      annualRateBps: 375,
      minBalancePaise: 0n,
      penaltyAmountPaise: 0n,
    });

    const strictResult = reconcileAccount(midpoint, {
      simulateQuirks: false,
      allowAuthorizedRounding: false,
    });
    expect(strictResult.diffEodPaise).toBe(-1n);
    expect(strictResult.status).toBe('MISMATCH');
    expect(strictResult.errorCategory).toBe('ROUNDING_VARIANCE');
    expect(strictResult.authorizedRuleApplied).toBe(false);

    const authorizedResult = reconcileAccount(midpoint, {
      simulateQuirks: false,
      allowAuthorizedRounding: true,
    });
    expect(authorizedResult.status).toBe('AUTHORIZED_ROUNDING');
    expect(authorizedResult.authorizedRuleApplied).toBe(true);
  });

  it('detects legacy COBOL undocumented quirks (off-by-one penalty, 360-day basis, dormant leak)', () => {
    const minBalBoundary = makeInput({
      principalPaise: 100000n,
      hasLegacyQuirk: true,
      legacyQuirkCode: 'INCLUSIVE_MIN_BAL_BUG',
    });
    const penMismatch = reconcileAccount(minBalBoundary, {
      simulateQuirks: true,
      allowAuthorizedRounding: false,
    });
    expect(penMismatch.status).toBe('MISMATCH');
    expect(penMismatch.errorCategory).toBe('PENALTY_THRESHOLD_MISMATCH');
    expect(penMismatch.diffPenaltyPaise).toBe(-5000n);

    const p14Heritage = makeInput({
      productCode: 'PROD-14',
      principalPaise: 1500000n,
      annualRateBps: 650,
      hasLegacyQuirk: true,
      legacyQuirkCode: 'COBOL_360_BASIS',
    });
    const basisMismatch = reconcileAccount(p14Heritage, {
      simulateQuirks: true,
      allowAuthorizedRounding: false,
    });
    expect(basisMismatch.status).toBe('MISMATCH');
    expect(basisMismatch.errorCategory).toBe('LEGACY_QUIRK_UNDOCUMENTED');

    // Once quirks are remediated (simulateQuirks: false), parity is restored
    const fixed = reconcileAccount(p14Heritage, {
      simulateQuirks: false,
      allowAuthorizedRounding: false,
    });
    expect(fixed.status).toBe('MATCHED');
  });
});

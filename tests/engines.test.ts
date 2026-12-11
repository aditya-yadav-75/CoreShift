import { describe, expect, it } from 'vitest';
import { calculateLegacyCobolOutput } from '../apps/backend/src/engines/legacyEngine.js';
import { calculateModernCoreOutput } from '../apps/backend/src/engines/modernEngine.js';
import {
  computeInterestPaise,
  divideWithRounding,
  formatPaiseINR,
  parseRupeesToPaise,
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
  it('computes large financial amounts beyond JS MAX_SAFE_INTEGER without float drift', () => {
    // 10^16 paise (₹1,00,00,00,00,00,000.00) @ 7.30% for 365 days = exact 7.3 * 10^14 paise
    const principal = 10_000_000_000_000_000n;
    const interest = computeInterestPaise(principal, 730, 365, 'HALF_EVEN');
    expect(interest).toBe(730_000_000_000_000n);
    expect(formatPaiseINR(interest)).toBe('₹73,00,00,00,00,000.00');
  });

  it('parses decimal rupee strings into exact BigInt paise without floats', () => {
    expect(parseRupeesToPaise('2934.60')).toBe(293460n);
    expect(parseRupeesToPaise('-4500.05')).toBe(-450005n);
    expect(parseRupeesToPaise('1000')).toBe(100000n);
    expect(() => parseRupeesToPaise('12.345')).toThrow();
  });

  it('distinguishes TRUNCATE, HALF_UP, and HALF_EVEN at exact 0.50 midpoint', () => {
    expect(divideWithRounding(9n, 2n, 'TRUNCATE')).toBe(4n);
    expect(divideWithRounding(9n, 2n, 'HALF_UP')).toBe(5n);
    expect(divideWithRounding(9n, 2n, 'HALF_EVEN')).toBe(4n);
    expect(divideWithRounding(11n, 2n, 'HALF_EVEN')).toBe(6n);
  });
});

describe('Independent Legacy COBOL vs Modern CoreShift Engines', () => {
  it('achieves zero-paisa parity on standard positive & negative overdraft balances', () => {
    const positive = makeInput();
    const posComp = reconcileAccount(positive, {
      simulateQuirks: true,
      allowAuthorizedRounding: false,
    });
    expect(posComp.status).toBe('MATCHED');
    expect(posComp.diffEodPaise).toBe(0n);

    const overdraft = makeInput({
      accountStatus: 'OVERDRAWN',
      principalPaise: -500000n, // -Rs 5,000.00
      minBalancePaise: 500000n,
      penaltyAmountPaise: 30000n,
      penaltyRuleCode: 'OD_SURCHARGE',
    });
    const odLegacy = calculateLegacyCobolOutput(overdraft, true);
    const odModern = calculateModernCoreOutput(overdraft);
    const odComp = reconcileAccount(overdraft, {
      simulateQuirks: true,
      allowAuthorizedRounding: false,
    });
    expect(odLegacy.interestPaise).toBe(0n);
    expect(odModern.interestPaise).toBe(0n);
    expect(odComp.status).toBe('MATCHED');
    expect(odComp.diffPenaltyPaise).toBe(0n);
    expect(odComp.diffEodPaise).toBe(0n);
  });

  it('enforces exact minimum balance boundaries (min-1, exact min, min+1)', () => {
    const belowMin = makeInput({ principalPaise: 99999n });
    const atMin = makeInput({ principalPaise: 100000n });
    const aboveMin = makeInput({ principalPaise: 100001n });

    expect(calculateModernCoreOutput(belowMin).penaltyPaise).toBe(5000n);
    expect(calculateModernCoreOutput(atMin).penaltyPaise).toBe(0n);
    expect(calculateModernCoreOutput(aboveMin).penaltyPaise).toBe(0n);
  });

  it('halts interest and penalties on DORMANT, FROZEN, and CLOSED accounts cleanly', () => {
    for (const status of ['DORMANT', 'FROZEN', 'CLOSED'] as const) {
      const acct = makeInput({ accountStatus: status, principalPaise: 50000n });
      const comp = reconcileAccount(acct, {
        simulateQuirks: false,
        allowAuthorizedRounding: false,
      });
      expect(comp.legacy.interestPaise).toBe(0n);
      expect(comp.modern.interestPaise).toBe(0n);
      expect(comp.legacy.penaltyPaise).toBe(0n);
      expect(comp.modern.penaltyPaise).toBe(0n);
      expect(comp.status).toBe('MATCHED');
    }
  });

  it('flags a 1-paisa midpoint rounding discrepancy unless authorized Rule RBI-RND-01 applies', () => {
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

  it('detects legacy COBOL quirks and achieves zero-paisa parity after remediation', () => {
    const quirks: Array<{
      code: string;
      status: string;
      expectedCategory: string;
      principal?: bigint;
    }> = [
      {
        code: 'INCLUSIVE_MIN_BAL_BUG',
        status: 'ACTIVE',
        expectedCategory: 'PENALTY_THRESHOLD_MISMATCH',
        principal: 100000n,
      },
      {
        code: 'COBOL_360_BASIS',
        status: 'ACTIVE',
        expectedCategory: 'LEGACY_QUIRK_UNDOCUMENTED',
        principal: 1500000n,
      },
      {
        code: 'DORMANT_ACCRUAL_LEAK',
        status: 'DORMANT',
        expectedCategory: 'LEGACY_QUIRK_UNDOCUMENTED',
        principal: 850000n,
      },
      {
        code: 'COBOL_DIV_TRUNCATE',
        status: 'ACTIVE',
        expectedCategory: 'ROUNDING_VARIANCE',
        principal: 9125000n,
      },
    ];

    for (const q of quirks) {
      const input = makeInput({
        productCode: q.code === 'COBOL_360_BASIS' ? 'PROD-14' : 'PROD-01',
        accountStatus: q.status,
        principalPaise: q.principal ?? 1000000n,
        annualRateBps: q.code === 'COBOL_DIV_TRUNCATE' ? 415 : 650,
        accrualDays: q.code === 'COBOL_DIV_TRUNCATE' ? 1 : 30,
        hasLegacyQuirk: true,
        legacyQuirkCode: q.code,
      });

      const flagged = reconcileAccount(input, {
        simulateQuirks: true,
        allowAuthorizedRounding: false,
      });
      expect(flagged.status).toBe('MISMATCH');
      expect(flagged.errorCategory).toBe(q.expectedCategory);

      const remediated = reconcileAccount(input, {
        simulateQuirks: false,
        allowAuthorizedRounding: true,
      });
      expect(remediated.status === 'MATCHED' || remediated.status === 'AUTHORIZED_ROUNDING').toBe(
        true
      );
    }
  });
});

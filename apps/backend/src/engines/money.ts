/**
 * Exact integer-paisa monetary arithmetic module.
 * All currency calculations operate strictly on BigInt paise (1 INR = 100 paise)
 * to eliminate IEEE-754 floating-point drift.
 */

export type RoundingMode = 'TRUNCATE' | 'HALF_UP' | 'HALF_EVEN';

/**
 * Divide numerator by positive denominator with deterministic integer rounding.
 */
export function divideWithRounding(
  numerator: bigint,
  denominator: bigint,
  mode: RoundingMode
): bigint {
  if (denominator <= 0n) {
    throw new Error('Denominator must be positive');
  }
  if (numerator === 0n) {
    return 0n;
  }

  const sign = numerator < 0n ? -1n : 1n;
  const absNum = numerator < 0n ? -numerator : numerator;
  const quotient = absNum / denominator;
  const remainder = absNum % denominator;

  if (remainder === 0n || mode === 'TRUNCATE') {
    return sign * quotient;
  }

  const twiceRem = remainder * 2n;

  if (mode === 'HALF_UP') {
    const rounded = twiceRem >= denominator ? quotient + 1n : quotient;
    return sign * rounded;
  }

  // HALF_EVEN (Banker's Rounding)
  if (twiceRem > denominator) {
    return sign * (quotient + 1n);
  }
  if (twiceRem < denominator) {
    return sign * quotient;
  }
  // Exact midpoint: round to even quotient
  return sign * (quotient % 2n === 0n ? quotient : quotient + 1n);
}

/**
 * Computes simple interest in integer paise:
 * floor/round( principalPaise * annualRateBps * days / (dayBasis * 10000) )
 * where 100 bps = 1.00% per annum.
 */
export function computeInterestPaise(
  principalPaise: bigint,
  annualRateBps: number,
  days: number,
  rounding: RoundingMode,
  dayBasis = 365
): bigint {
  if (principalPaise <= 0n || annualRateBps <= 0 || days <= 0) {
    return 0n;
  }
  const numerator = principalPaise * BigInt(annualRateBps) * BigInt(days);
  const denominator = BigInt(dayBasis) * 10000n;
  return divideWithRounding(numerator, denominator, rounding);
}

/**
 * Format integer paise into Indian Rupee notation without floats.
 */
export function formatPaiseINR(paise: bigint): string {
  const neg = paise < 0n;
  const abs = neg ? -paise : paise;
  const rupees = abs / 100n;
  const remPaise = abs % 100n;
  const rupeeFormatted = rupees.toLocaleString('en-IN');
  const paiseStr = remPaise.toString().padStart(2, '0');
  return `${neg ? '-' : ''}₹${rupeeFormatted}.${paiseStr}`;
}

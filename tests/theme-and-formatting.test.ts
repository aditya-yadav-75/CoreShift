import { describe, expect, it } from 'vitest';
import {
  formatCurrencyPaiseByLocale,
  formatDateByPreference,
  formatNumberByLocale,
} from '../apps/frontend/src/utils/formatting.js';
import { resolveThemeValue } from '../apps/frontend/src/utils/theme.js';

describe('Production Theme Resolution & Locale-Aware Formatting Helpers', () => {
  it('resolves Light, Dark, and System theme modes using production helper', () => {
    expect(resolveThemeValue('light', true)).toBe('light');
    expect(resolveThemeValue('dark', false)).toBe('dark');
    expect(resolveThemeValue('system', true)).toBe('dark');
    expect(resolveThemeValue('system', false)).toBe('light');
  });

  it('formats numbers and large BigInt INR paise values accurately without float drift', () => {
    expect(formatNumberByLocale(900000, 'en-IN')).toBe('9,00,000');
    expect(formatNumberByLocale(900000, 'en-US')).toBe('900,000');

    // Beyond Number.MAX_SAFE_INTEGER (9,007,199,254,740,991) remains exact via BigInt
    expect(formatCurrencyPaiseByLocale('900719925474099999', 'en-IN')).toBe(
      '₹9,00,71,99,25,47,40,999.99'
    );
    expect(formatCurrencyPaiseByLocale('-123456789', 'en-US')).toBe(
      '-₹1,234,567.89'
    );
  });

  it('formats dates across DD/MM/YYYY, MM/DD/YYYY, and YYYY-MM-DD', () => {
    const sample = new Date('2026-12-11T10:00:00Z');
    expect(formatDateByPreference(sample, 'DD/MM/YYYY')).toBe('11/12/2026');
    expect(formatDateByPreference(sample, 'MM/DD/YYYY')).toBe('12/11/2026');
    expect(formatDateByPreference(sample, 'YYYY-MM-DD')).toBe('2026-12-11');
  });
});

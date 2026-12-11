import { describe, expect, it } from 'vitest';

function formatDateByPreference(
  isoOrDate: string | Date,
  dateFormat: 'DD/MM/YYYY' | 'MM/DD/YYYY' | 'YYYY-MM-DD'
): string {
  const d = typeof isoOrDate === 'string' ? new Date(isoOrDate) : isoOrDate;
  if (dateFormat === 'YYYY-MM-DD') {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }
  const locale = dateFormat === 'MM/DD/YYYY' ? 'en-US' : 'en-GB';
  return new Intl.DateTimeFormat(locale, {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(d);
}

function resolveTheme(
  pref: 'light' | 'dark' | 'system',
  osPrefersDark: boolean
): 'light' | 'dark' {
  if (pref === 'dark') return 'dark';
  if (pref === 'light') return 'light';
  return osPrefersDark ? 'dark' : 'light';
}

describe('Theme Resolution & Locale-Aware Formatting', () => {
  it('resolves Light, Dark, and System theme modes deterministically', () => {
    expect(resolveTheme('light', true)).toBe('light');
    expect(resolveTheme('dark', false)).toBe('dark');
    expect(resolveTheme('system', true)).toBe('dark');
    expect(resolveTheme('system', false)).toBe('light');
  });

  it('formats numbers and INR currency according to en-IN vs en-US preferences', () => {
    expect(new Intl.NumberFormat('en-IN').format(900000)).toBe('9,00,000');
    expect(new Intl.NumberFormat('en-US').format(900000)).toBe('900,000');

    const inrIndian = new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      minimumFractionDigits: 2,
    }).format(1234567.89);
    expect(inrIndian).toContain('12,34,567.89');

    const inrIntl = new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'INR',
      minimumFractionDigits: 2,
    }).format(1234567.89);
    expect(inrIntl).toContain('1,234,567.89');
  });

  it('formats dates across DD/MM/YYYY, MM/DD/YYYY, and YYYY-MM-DD', () => {
    const sample = new Date('2026-12-11T10:00:00Z');
    expect(formatDateByPreference(sample, 'DD/MM/YYYY')).toBe('11/12/2026');
    expect(formatDateByPreference(sample, 'MM/DD/YYYY')).toBe('12/11/2026');
    expect(formatDateByPreference(sample, 'YYYY-MM-DD')).toBe('2026-12-11');
  });
});

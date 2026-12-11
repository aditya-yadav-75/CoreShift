import type { UserSettings } from '../types';

export function formatNumberByLocale(
  value: number,
  locale: UserSettings['numberFormat']
): string {
  return new Intl.NumberFormat(locale).format(value);
}

/**
 * Formats integer paise strictly using BigInt division and remainder
 * so large balances never suffer floating-point rounding drift.
 */
export function formatCurrencyPaiseByLocale(
  paiseInput: string | bigint | number,
  locale: UserSettings['numberFormat']
): string {
  const paise = typeof paiseInput === 'bigint' ? paiseInput : BigInt(paiseInput);
  const neg = paise < 0n;
  const abs = neg ? -paise : paise;
  const rupees = abs / 100n;
  const rem = abs % 100n;
  const rupeeFormatted = new Intl.NumberFormat(locale).format(rupees);
  const paiseStr = rem.toString().padStart(2, '0');
  return `${neg ? '-' : ''}₹${rupeeFormatted}.${paiseStr}`;
}

export function formatDateByPreference(
  isoOrDate: string | Date,
  dateFormat: UserSettings['dateFormat']
): string {
  const d = typeof isoOrDate === 'string' ? new Date(isoOrDate) : isoOrDate;
  if (Number.isNaN(d.getTime())) return String(isoOrDate);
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

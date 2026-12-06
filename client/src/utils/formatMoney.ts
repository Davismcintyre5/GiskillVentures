import { DEFAULT_CURRENCY, DEFAULT_LOCALE } from './constants';

export const formatMoney = (
  cents: number | null | undefined,
  currency: string = DEFAULT_CURRENCY,
): string => {
  if (cents == null || !Number.isFinite(cents)) {
    return new Intl.NumberFormat(DEFAULT_LOCALE, {
      style: 'currency',
      currency,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(0);
  }

  const value = cents / 100;
  return new Intl.NumberFormat(DEFAULT_LOCALE, {
    style: 'currency',
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);
};

export const toCents = (amount: number | string): number => {
  if (amount === '' || amount == null) return 0;
  const n = typeof amount === 'string' ? Number(amount.replace(/,/g, '')) : Number(amount);
  if (!Number.isFinite(n)) return 0;
  return Math.round(n * 100);
};

export const fromCents = (cents: number): number => {
  if (!Number.isFinite(cents)) return 0;
  return cents / 100;
};

export default formatMoney;
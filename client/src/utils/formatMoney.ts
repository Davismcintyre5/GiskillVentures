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

  return new Intl.NumberFormat(DEFAULT_LOCALE, {
    style: 'currency',
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(cents / 100);
};

export const formatUsd = (cents: number): string => {
  if (!Number.isFinite(cents) || cents <= 0) return '';
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(cents / 100);
};

export const deriveUsdCents = (
  kesCents: number,
  exchangeRateUsdToKes: number,
): number => {
  if (!exchangeRateUsdToKes || exchangeRateUsdToKes <= 0) return 0;
  return Math.round(kesCents / exchangeRateUsdToKes);
};

export const formatDualMoney = (
  kesCents: number | null | undefined,
  usdCents: number | null | undefined,
  opts: {
    showUsd?: boolean;
    exchangeRateUsdToKes?: number;
    currency?: string;
  } = {},
): string => {
  const { showUsd = false, exchangeRateUsdToKes = 0, currency = DEFAULT_CURRENCY } = opts;
  const kes = formatMoney(kesCents, currency);
  if (!showUsd) return kes;

  let usd = usdCents || 0;
  if (!usd && exchangeRateUsdToKes > 0 && kesCents) {
    usd = deriveUsdCents(kesCents, exchangeRateUsdToKes);
  }
  if (!usd) return kes;

  return `${kes} (≈ ${formatUsd(usd)})`;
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
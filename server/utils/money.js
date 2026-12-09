export const toCents = (amount) => {
  if (amount === null || amount === undefined || amount === '') return 0;
  const n = typeof amount === 'string' ? Number(amount.replace(/,/g, '')) : Number(amount);
  if (!Number.isFinite(n)) return 0;
  return Math.round(n * 100);
};

export const fromCents = (cents) => {
  if (!Number.isFinite(cents)) return 0;
  return cents / 100;
};

export const formatMoney = (cents, currency = 'KES') => {
  const value = fromCents(cents);
  return new Intl.NumberFormat('en-KE', {
    style: 'currency',
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);
};

export const deriveUsdCents = (kesCents, exchangeRateUsdToKes) => {
  if (!exchangeRateUsdToKes || exchangeRateUsdToKes <= 0) return 0;
  return Math.round((kesCents / exchangeRateUsdToKes));
};

export const formatDualMoney = (
  kesCents,
  usdCents,
  { showUsd = false, exchangeRateUsdToKes = 0, currency = 'KES' } = {},
) => {
  const kes = formatMoney(kesCents, currency);
  if (!showUsd) return kes;

  let usd = usdCents;
  if (!usd && exchangeRateUsdToKes > 0) {
    usd = deriveUsdCents(kesCents, exchangeRateUsdToKes);
  }
  if (!usd) return kes;

  const usdStr = new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(fromCents(usd));

  return `${kes} (≈ ${usdStr})`;
};

export const formatKES = (cents) => formatMoney(cents, 'KES');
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

export const formatKES = (cents, currency = 'KES') => {
  const value = fromCents(cents);
  return new Intl.NumberFormat('en-KE', {
    style: 'currency',
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);
};

export const formatMoney = formatKES;
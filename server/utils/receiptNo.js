export const buildReceiptNo = (prefix, sequence, year = new Date().getFullYear()) => {
  const safePrefix = String(prefix || 'RCPT').toUpperCase().replace(/[^A-Z0-9]/g, '');
  const padded = String(sequence).padStart(6, '0');
  return `${safePrefix}-${year}-${padded}`;
};

export const parseReceiptNo = (value) => {
  const m = /^([A-Z0-9]+)-(\d{4})-(\d{6})$/.exec(value || '');
  if (!m) return null;
  return { prefix: m[1], year: Number(m[2]), sequence: Number(m[3]) };
};
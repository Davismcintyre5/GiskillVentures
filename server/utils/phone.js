export const normalizeKenyanPhone = (input) => {
  const digits = String(input ?? '').replace(/\D/g, '');

  if (digits.startsWith('254')) return digits;
  if (digits.startsWith('0') && digits.length === 10) return `254${digits.slice(1)}`;
  if (digits.length === 9) return `254${digits}`;
  return digits;
};

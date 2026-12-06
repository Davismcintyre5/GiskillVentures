export const normalizeKenyanPhone = (input: string): string => {
  const digits = input.replace(/\D/g, '');

  if (digits.startsWith('254') && digits.length === 12) return digits;
  if (digits.startsWith('0') && digits.length === 10) return `254${digits.slice(1)}`;
  if (digits.length === 9) return `254${digits}`;

  return digits;
};

export const formatPhone = (input: string | null | undefined): string => {
  if (!input) return '—';
  const digits = normalizeKenyanPhone(input);
  if (digits.length !== 12 || !digits.startsWith('254')) return input;

  const rest = digits.slice(3);
  return `+254 ${rest.slice(0, 3)} ${rest.slice(3, 6)} ${rest.slice(6)}`;
};

export const isValidKenyanPhone = (input: string): boolean => {
  const digits = normalizeKenyanPhone(input);
  return digits.length === 12 && digits.startsWith('254');
};

export default formatPhone;
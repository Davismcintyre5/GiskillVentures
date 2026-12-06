import { DEFAULT_LOCALE, DEFAULT_TIMEZONE } from './constants';

const toDate = (input: string | number | Date | null | undefined): Date | null => {
  if (!input) return null;
  const d = input instanceof Date ? input : new Date(input);
  return Number.isNaN(d.getTime()) ? null : d;
};

export const formatDate = (
  input: string | number | Date | null | undefined,
  options: Intl.DateTimeFormatOptions = {},
): string => {
  const d = toDate(input);
  if (!d) return '—';
  return new Intl.DateTimeFormat(DEFAULT_LOCALE, {
    timeZone: DEFAULT_TIMEZONE,
    year: 'numeric',
    month: 'short',
    day: '2-digit',
    ...options,
  }).format(d);
};

export const formatDateTime = (
  input: string | number | Date | null | undefined,
): string => {
  const d = toDate(input);
  if (!d) return '—';
  return new Intl.DateTimeFormat(DEFAULT_LOCALE, {
    timeZone: DEFAULT_TIMEZONE,
    year: 'numeric',
    month: 'short',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(d);
};

export const formatTime = (
  input: string | number | Date | null | undefined,
): string => {
  const d = toDate(input);
  if (!d) return '—';
  return new Intl.DateTimeFormat(DEFAULT_LOCALE, {
    timeZone: DEFAULT_TIMEZONE,
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(d);
};

export const relativeFromNow = (
  input: string | number | Date | null | undefined,
): string => {
  const d = toDate(input);
  if (!d) return '—';
  const diffMs = d.getTime() - Date.now();
  const abs = Math.abs(diffMs);
  const minutes = Math.round(abs / 60000);
  const hours = Math.round(abs / 3600000);
  const days = Math.round(abs / 86400000);

  const rtf = new Intl.RelativeTimeFormat(DEFAULT_LOCALE, { numeric: 'auto' });
  if (minutes < 60) return rtf.format(Math.sign(diffMs) * minutes, 'minute');
  if (hours < 24) return rtf.format(Math.sign(diffMs) * hours, 'hour');
  return rtf.format(Math.sign(diffMs) * days, 'day');
};

export const toInputDate = (input: string | number | Date | null | undefined): string => {
  const d = toDate(input);
  if (!d) return '';
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
};

export default formatDate;
import env from '../config/env.js';

export const TZ = env.TIMEZONE || 'Africa/Nairobi';

export const now = () => new Date();

export const toDate = (input) => {
  if (!input) return null;
  const d = input instanceof Date ? input : new Date(input);
  return Number.isNaN(d.getTime()) ? null : d;
};

export const addDays = (date, days) => {
  const d = toDate(date);
  if (!d) return null;
  return new Date(d.getTime() + days * 24 * 60 * 60 * 1000);
};

export const addHours = (date, hours) => {
  const d = toDate(date);
  if (!d) return null;
  return new Date(d.getTime() + hours * 60 * 60 * 1000);
};

export const addMinutes = (date, minutes) => {
  const d = toDate(date);
  if (!d) return null;
  return new Date(d.getTime() + minutes * 60 * 1000);
};

export const formatInTZ = (date, options = {}) => {
  const d = toDate(date);
  if (!d) return '';
  return new Intl.DateTimeFormat('en-KE', {
    timeZone: TZ,
    year: 'numeric',
    month: 'short',
    day: '2-digit',
    ...options,
  }).format(d);
};

export const formatDateTimeTZ = (date) => {
  const d = toDate(date);
  if (!d) return '';
  return new Intl.DateTimeFormat('en-KE', {
    timeZone: TZ,
    year: 'numeric',
    month: 'short',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(d);
};

export const isPast = (date) => {
  const d = toDate(date);
  return d ? d.getTime() < Date.now() : false;
};

export const isFuture = (date) => {
  const d = toDate(date);
  return d ? d.getTime() > Date.now() : false;
};

export const startOfDayTZ = (date = new Date()) => {
  const d = toDate(date);
  if (!d) return null;
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: TZ,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(d);
  const get = (t) => parts.find((p) => p.type === t)?.value;
  return new Date(`${get('year')}-${get('month')}-${get('day')}T00:00:00`);
};

export const endOfDayTZ = (date = new Date()) => {
  const start = startOfDayTZ(date);
  if (!start) return null;
  return new Date(start.getTime() + 24 * 60 * 60 * 1000 - 1);
};

export const daysUntil = (date) => {
  const d = toDate(date);
  if (!d) return null;
  return Math.ceil((d.getTime() - Date.now()) / (24 * 60 * 60 * 1000));
};
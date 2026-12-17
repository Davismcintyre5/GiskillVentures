export const ROLES = Object.freeze({
  SUPER_ADMIN: 'super_admin',
  ADMIN: 'admin',
  ACCOUNTANT: 'accountant',
  TRAINER: 'trainer',
  TRAINEE: 'trainee',
  CAREER_APPLICANT: 'career_applicant',
});

export const ROLE_VALUES = Object.freeze(Object.values(ROLES));

export const MAINTENANCE_SURFACES = Object.freeze(['web', 'staff', 'trainee']);
export const MAINTENANCE_STATES = Object.freeze(['on', 'off']);

export const PAYMENT_STATUS = Object.freeze({
  PENDING: 'pending',
  COMPLETED: 'completed',
  FAILED: 'failed',
  VOIDED: 'voided',
});

export const RETIRED_PAYMENT_METHOD_CODES = Object.freeze([
  'card',
  'flutterwave',
  'mpesa_paybill',
  'stripe',
]);

export const ENROLLMENT_STATUS = Object.freeze({
  ACTIVE: 'active',
  COMPLETED: 'completed',
  WITHDRAWN: 'withdrawn',
});

export const LESSON_TYPES = Object.freeze(['text', 'video', 'pdf', 'link', 'quiz']);
export const LIVE_SESSION_STATUS = Object.freeze({
  SCHEDULED: 'scheduled',
  LIVE: 'live',
  ENDED: 'ended',
  CANCELLED: 'cancelled',
});
export const CERTIFICATE_STATUS = Object.freeze(['pending', 'issued', 'revoked']);
export const QUESTION_TYPES = Object.freeze(['mcq', 'short_answer']);
export const CURRICULUM = Object.freeze(['IGCSE', 'IB', 'A-Level', 'Edexcel', 'none']);

export const TTL = Object.freeze({
  REFRESH_TOKEN: 7 * 24 * 60 * 60,
  PASSWORD_RESET: 30 * 60,
  QUIZ_ATTEMPT: 60 * 60,
  PROGRESS_CACHE: 5 * 60,
  RATE_LIMIT_WINDOW: 15 * 60,
});

export const PAGE_SIZE = Object.freeze({ DEFAULT: 20, MAX: 100 });

export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const PHONE_REGEX = /^254\d{9}$/;
export const ADMISSION_NUMBER_REGEX = /^[A-Z]{2,6}\/\d{4}\/\d{4}$/;
export const SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export const SOCKET_EVENTS = Object.freeze({
  NOTIFICATION_NEW: 'notification:new',
  MAINTENANCE_UPDATED: 'maintenance:updated',
  SESSION_PRESENCE: 'session:presence',
  SESSION_STARTED: 'session:started',
  SESSION_ENDED: 'session:ended',
});

export const SOCKET_ROOMS = Object.freeze({
  user: (userId) => `user:${userId}`,
  session: (sessionId) => `session:${sessionId}`,
  role: (role) => `role:${role}`,
});
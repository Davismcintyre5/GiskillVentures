export const ROLES = {
  SUPER_ADMIN: 'super_admin',
  ADMIN: 'admin',
  ACCOUNTANT: 'accountant',
  TRAINER: 'trainer',
  TRAINEE: 'trainee',
  CAREER_APPLICANT: 'career_applicant',
} as const;

export type Role = (typeof ROLES)[keyof typeof ROLES];

export const ROLE_VALUES: Role[] = Object.values(ROLES);

export const ROUTES = {
  HOME: '/',
  ABOUT: '/about',
  COURSES: '/courses',
  COURSE_DETAIL: (slug: string) => `/courses/${slug}`,
  STUDY_ABROAD: '/study-abroad',
  SERVICES: '/services',
  SERVICE_PAYMENT_RETURN: '/services/payment/return',
  SERVICE_REQUEST_TRACK: '/services/track',
  APPLY: '/apply',
  CONTACT: '/contact',
  LEGAL: (type: string) => `/legal/${type}`,
  NOT_FOUND: '/not-found',
  UNAUTHORIZED: '/unauthorized',
  OFFER_LETTER: '/offer-letter',
  ADMIT_ONLINE: '/admit-online',
  VERIFY_CERTIFICATE: '/verify',

  SCHOOL_LOGIN: '/school/auth/login',
  SCHOOL_FORGOT: '/school/auth/forgot-password',
  SCHOOL_RESET: (token: string) => `/school/auth/reset-password/${token}`,
  SCHOOL_CHANGE_PASSWORD: '/school/auth/change-password',
  SCHOOL_DASHBOARD: '/school/dashboard',
  SCHOOL_COURSES: '/school/courses',
  SCHOOL_COURSE: (id: string) => `/school/courses/${id}`,
  SCHOOL_STAFF: '/school/staff',
  SCHOOL_TRAINEES: '/school/trainees',
  SCHOOL_TRAINEE: (id: string) => `/school/trainees/${id}`,
  SCHOOL_TRAINEE_EDIT: (id: string) => `/school/trainees/${id}/edit`,
  SCHOOL_TRAINEE_NEW: '/school/trainees/new',
  SCHOOL_APPLICANTS: '/school/applicants',
  SCHOOL_FEES: '/school/fees',
  SCHOOL_PAYMENTS: '/school/payments',
  SCHOOL_PAYMENT_METHODS: '/school/payment-methods',
  SCHOOL_SERVICES: '/school/services',
  SCHOOL_SERVICE_REQUESTS: '/school/service-requests',
  SCHOOL_SERVICE_EARNINGS: '/school/service-earnings',
  SCHOOL_CAREER_REQUESTS: '/school/career-requests',
  SCHOOL_CAREER_BIDS: '/school/career-bids',
  SCHOOL_ASSIGNED_SERVICES: '/school/assigned-services',
  SCHOOL_ASSESSMENTS: '/school/assessments',
  SCHOOL_CERTIFICATES: '/school/certificates',
  SCHOOL_ANALYTICS: '/school/analytics',
  SCHOOL_USERS: '/school/users',
  SCHOOL_LEGAL: '/school/legal',
  SCHOOL_BACKUP: '/school/backup',
  SCHOOL_SETTINGS: '/school/settings',
  SCHOOL_PROFILE: '/school/profile',
  SCHOOL_HEALTH: '/school/health',
  SCHOOL_WEBSITE: '/school/website-content',

  TEACHER_LOGIN: '/teacher/auth/login',
  TEACHER_FORGOT: '/teacher/auth/forgot-password',
  TEACHER_RESET: (token: string) => `/teacher/auth/reset-password/${token}`,
  TEACHER_CHANGE_PASSWORD: '/teacher/auth/change-password',
  TEACHER_DASHBOARD: '/teacher/dashboard',
  TEACHER_COURSES: '/teacher/courses',
  TEACHER_COURSE: (id: string) => `/teacher/courses/${id}`,
  TEACHER_COURSE_MODULES: (courseId: string) => `/teacher/courses/${courseId}/modules`,
  TEACHER_MODULE_LESSONS: (courseId: string, moduleId: string) => `/teacher/courses/${courseId}/modules/${moduleId}/lessons`,
  TEACHER_MATERIALS: '/teacher/materials',
  TEACHER_LIVE_SESSIONS: '/teacher/live-sessions',
  TEACHER_STUDENTS: '/teacher/students',
  TEACHER_ASSESSMENTS: '/teacher/assessments',
  TEACHER_WORK: '/teacher/work',
  TEACHER_SERVICE_REQUESTS: '/teacher/service-requests',
  TEACHER_NOTIFICATIONS: '/teacher/notifications',
  TEACHER_PROFILE: '/teacher/profile',

  TRAINEE_LOGIN: '/trainee/auth/login',
  TRAINEE_REGISTER: '/trainee/auth/register',
  TRAINEE_FORGOT: '/trainee/auth/forgot-password',
  TRAINEE_RESET: (token: string) => `/trainee/auth/reset-password/${token}`,
  TRAINEE_CHANGE_PASSWORD: '/trainee/auth/change-password',
  TRAINEE_DASHBOARD: '/trainee/dashboard',
  TRAINEE_COURSES: '/trainee/courses',
  TRAINEE_MATERIALS: '/trainee/materials',
  TRAINEE_COURSE: (id: string) => `/trainee/courses/${id}`,
  TRAINEE_LESSON: (courseId: string, lessonId: string) =>
    `/trainee/courses/${courseId}/lessons/${lessonId}`,
  TRAINEE_QUIZ: (courseId: string, quizId: string) =>
    `/trainee/courses/${courseId}/quizzes/${quizId}`,
  TRAINEE_ASSIGNMENT: (courseId: string, assignmentId: string) =>
    `/trainee/courses/${courseId}/assignments/${assignmentId}`,
  TRAINEE_PROGRESS: '/trainee/progress',
  TRAINEE_WORK: '/trainee/assignments-quizzes',
  TRAINEE_LIVE_SESSIONS: '/trainee/live-sessions',
  TRAINEE_RESULTS: '/trainee/results',
  TRAINEE_CERTIFICATES: '/trainee/certificates',
  TRAINEE_PAYMENTS: '/trainee/payments',
  TRAINEE_NOTIFICATIONS: '/trainee/notifications',
  TRAINEE_PROFILE: '/trainee/profile',

  CAREER_HOME: '/career',
  CAREER_LOGIN: '/career/login',
  CAREER_REGISTER: '/career/register',
  CAREER_ACTIVATE: '/career/activate',
  CAREER_FORGOT: '/career/forgot-password',
  CAREER_RESET: (token: string) => `/career/reset-password/${token}`,
  CAREER_DASHBOARD: '/career/dashboard',
  CAREER_APPLICATIONS: '/career/applications',
  CAREER_NEW_APPLICATION: '/career/applications/new',
  CAREER_OPPORTUNITIES: '/career/opportunities',
  CAREER_BIDS: '/career/bids',
  CAREER_PAYOUTS: '/career/payouts',
  CAREER_PROFILE: '/career/profile',
  CAREER_PAYMENT_RETURN: '/career/payment/return',
  CAREER_LIVE_SESSION: (id: string) => `/career/live-sessions/${id}`,
} as const;

export const SOCKET_EVENTS = {
  NOTIFICATION_NEW: 'notification:new',
  MAINTENANCE_UPDATED: 'maintenance:updated',
  SESSION_PRESENCE: 'session:presence',
  SESSION_STARTED: 'session:started',
  SESSION_ENDED: 'session:ended',
} as const;

export const QUERY_KEYS = {
  SCHOOL: ['school'] as const,
  COURSES: ['courses'] as const,
  COURSE: (id: string) => ['courses', id] as const,
  MODULES: (courseId: string) => ['courses', courseId, 'modules'] as const,
  LESSONS: (moduleId: string) => ['modules', moduleId, 'lessons'] as const,
  STUDENTS: ['students'] as const,
  TRAINEES: ['trainees'] as const,
  STAFF: ['staff'] as const,
  APPLICANTS: ['applicants'] as const,
  PAYMENTS: ['payments'] as const,
  PAYMENT_METHODS: ['payment-methods'] as const,
  PUBLIC_PAYMENT_METHODS: ['public-payment-methods'] as const,
  SCHOOL_PAYMENT_METHODS: ['school-payment-methods'] as const,
  SERVICES: ['services'] as const,
  SERVICE_REQUESTS: ['service-requests'] as const,
  SERVICE_PRICING: ['service-pricing'] as const,
  CAREER_REQUESTS: ['career-requests'] as const,
  CAREER_SETTINGS: ['career-settings'] as const,
  CAREER_PROFILE: ['career-profile'] as const,
  CAREER_APPLICATIONS_LIST: ['career-applications'] as const,
  CAREER_PORTAL_SETTINGS: ['career-portal-settings'] as const,
  CAREER_OPPORTUNITIES_LIST: ['career-opportunities'] as const,
  CAREER_BIDS_LIST: ['career-bids'] as const,
  CAREER_PAYOUTS_SUMMARY: ['career-payouts'] as const,
  CAREER_REGISTERED_APPLICANTS: ['career-registered-applicants'] as const,
  FEES: ['fees'] as const,
  CERTIFICATES: ['certificates'] as const,
  ANALYTICS: ['analytics'] as const,
  NOTIFICATIONS: ['notifications'] as const,
  ENROLLMENTS: ['enrollments'] as const,
  LIVE_SESSIONS: ['live-sessions'] as const,
  RESULTS: ['results'] as const,
  PROGRESS: ['progress'] as const,
  ASSESSMENTS: ['assessments'] as const,
  USER: ['user'] as const,
  MAINTENANCE: ['maintenance'] as const,
  LEGAL_DOCS: ['legal-docs'] as const,
  BACKUPS: ['backups'] as const,
  SETTINGS: ['settings'] as const,
  TEACHER_MODULES: (courseId: string) => ['teacher-modules', courseId] as const,
  TEACHER_LESSONS: (moduleId: string) => ['teacher-lessons', moduleId] as const,
} as const;

export const DEFAULT_LOGO = '/logo.svg';
export const DEFAULT_LOGO_DARK = '/logo-dark.svg';
export const DEFAULT_LOGO_LIGHT = '/logo-light.svg';
export const DEFAULT_FAVICON = '/favicon.svg';

export const DEFAULT_CURRENCY = 'KES';
export const DEFAULT_LOCALE = 'en-KE';
export const DEFAULT_TIMEZONE = 'Africa/Nairobi';

export const PAGE_SIZE_DEFAULT = 20;
export const PAGE_SIZE_MAX = 100;

export const HEALTH_SHORTCUT_KEY = 'a';
export const HEALTH_ACCESS_QUERY_PARAM = 'access';
export const ROLES = {
  SUPER_ADMIN: 'super_admin',
  ADMIN: 'admin',
  ACCOUNTANT: 'accountant',
  TRAINER: 'trainer',
  trainee: 'trainee',
} as const;

export type Role = (typeof ROLES)[keyof typeof ROLES];

export const ROLE_VALUES: Role[] = Object.values(ROLES);

export const ROUTES = {
  HOME: '/',
  ABOUT: '/about',
  COURSES: '/courses',
  COURSE_DETAIL: (slug: string) => `/courses/${slug}`,
  APPLY: '/apply',
  CONTACT: '/contact',
  STUDY_ABROAD: '/study-abroad',
  LEGAL: (type: string) => `/legal/${type}`,
  LOGIN: '/login',
  NOT_FOUND: '/not-found',
  UNAUTHORIZED: '/unauthorized',

  SCHOOL_LOGIN: '/school/auth/login',
  SCHOOL_FORGOT: '/school/auth/forgot-password',
  SCHOOL_RESET: (token: string) => `/school/auth/reset-password/${token}`,
  SCHOOL_DASHBOARD: '/school/dashboard',
  SCHOOL_COURSES: '/school/courses',
  SCHOOL_COURSE: (id: string) => `/school/courses/${id}`,
  SCHOOL_MODULES: (courseId: string) => `/school/courses/${courseId}/modules`,
  SCHOOL_LESSONS: (moduleId: string) => `/school/modules/${moduleId}/lessons`,
  SCHOOL_STAFF: '/school/staff',
  SCHOOL_TRAINEES: '/school/trainees',
  SCHOOL_APPLICANTS: '/school/applicants',
  SCHOOL_FEES: '/school/fees',
  SCHOOL_PAYMENT_METHODS: '/school/payment-methods',
  SCHOOL_ASSESSMENTS: '/school/assessments',
  SCHOOL_CERTIFICATES: '/school/certificates',
  SCHOOL_ANALYTICS: '/school/analytics',
  SCHOOL_USERS: '/school/users',
  SCHOOL_LEGAL: '/school/legal',
  SCHOOL_BACKUP: '/school/backup',
  SCHOOL_SETTINGS: '/school/settings',
  SCHOOL_WEBSITE_CONTENT: '/school/website-content',
  SCHOOL_PROFILE: '/school/profile',
  SCHOOL_HEALTH: '/school/health',

  TEACHER_LOGIN: '/teacher/auth/login',
  TEACHER_FORGOT: '/teacher/auth/forgot-password',
  TEACHER_RESET: (token: string) => `/teacher/auth/reset-password/${token}`,
  TEACHER_DASHBOARD: '/teacher/dashboard',
  TEACHER_COURSES: '/teacher/courses',
  TEACHER_COURSE: (id: string) => `/teacher/courses/${id}`,
  TEACHER_MATERIALS: '/teacher/materials',
  TEACHER_LIVE_SESSIONS: '/teacher/live-sessions',
  TEACHER_TRAINEES: '/teacher/trainees',
  TEACHER_GRADING: '/teacher/grading',
  TEACHER_NOTIFICATIONS: '/teacher/notifications',
  TEACHER_PROFILE: '/teacher/profile',

  TRAINEE_LOGIN: '/trainee/auth/login',
  TRAINEE_REGISTER: '/trainee/auth/register',
  TRAINEE_FORGOT: '/trainee/auth/forgot-password',
  TRAINEE_RESET: (token: string) => `/trainee/auth/reset-password/${token}`,
  TRAINEE_DASHBOARD: '/trainee/dashboard',
  TRAINEE_COURSES: '/trainee/courses',
  TRAINEE_COURSE: (id: string) => `/trainee/courses/${id}`,
  TRAINEE_LESSON: (courseId: string, lessonId: string) =>
    `/trainee/courses/${courseId}/lessons/${lessonId}`,
  TRAINEE_QUIZ: (courseId: string, quizId: string) =>
    `/trainee/courses/${courseId}/quizzes/${quizId}`,
  TRAINEE_ASSIGNMENT: (courseId: string, assignmentId: string) =>
    `/trainee/courses/${courseId}/assignments/${assignmentId}`,
  TRAINEE_PROGRESS: '/trainee/progress',
  TRAINEE_LIVE_SESSIONS: '/trainee/live-sessions',
  TRAINEE_RESULTS: '/trainee/results',
  TRAINEE_CERTIFICATES: '/trainee/certificates',
  TRAINEE_PAYMENTS: '/trainee/payments',
  TRAINEE_NOTIFICATIONS: '/trainee/notifications',
  TRAINEE_PROFILE: '/trainee/profile',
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
  TRAINEES: ['trainees'] as const,
  STAFF: ['staff'] as const,
  APPLICANTS: ['applicants'] as const,
  PAYMENTS: ['payments'] as const,
  SCHOOL_PAYMENT_METHODS: ['school-payment-methods'] as const,
  PUBLIC_PAYMENT_METHODS: ['public-payment-methods'] as const,
  FEES: ['fees'] as const,
  ASSESSMENTS: ['assessments'] as const,
  CERTIFICATES: ['certificates'] as const,
  ANALYTICS: ['analytics'] as const,
  NOTIFICATIONS: ['notifications'] as const,
  ENROLLMENTS: ['enrollments'] as const,
  LIVE_SESSIONS: ['live-sessions'] as const,
  RESULTS: ['results'] as const,
  PROGRESS: ['progress'] as const,
  GRADING: ['grading'] as const,
  USER: ['user'] as const,
  MAINTENANCE: ['maintenance'] as const,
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
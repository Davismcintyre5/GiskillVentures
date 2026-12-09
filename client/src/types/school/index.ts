import type { ID } from '../common';

export interface School {
  _id: ID;
  name: string;
  shortName: string;
  tagline: string;
  description: string;
  vision?: string;
  mission?: string;
  logoUrl: string;
  logoDarkUrl: string;
  logoLightUrl: string;
  faviconUrl: string;
  stampUrl: string;
  letterheadUrl: string;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  email: string;
  phone: string;
  address: string;
  socials: {
    facebook?: string;
    twitter?: string;
    instagram?: string;
    linkedin?: string;
    youtube?: string;
  };
  hubs: Array<{ name: string; address: string; mapUrl: string; phone: string }>;
  admissionPrefix: string;
  receiptPrefix: string;
  currency: string;
  showUsd: boolean;
  exchangeRateUsdToKes: number;
  fromEmail: string;
  fromName: string;
  smsSenderId: string;
  domain: string;
  timezone: string;
  studyAbroad?: StudyAbroadContent;
  sponsorPackages?: SponsorPackage[];
  operations?: SchoolOperations;
}

export interface StudyAbroadPackage {
  _id?: ID;
  title: string;
  description: string;
  minimumFeeCents: number;
  maximumFeeCents: number;
  paymentNote: string;
}

export interface StudyAbroadContent {
  heading: string;
  introduction: string;
  portalTitle: string;
  portalDescription: string;
  disclaimer: string;
  packages: StudyAbroadPackage[];
}

export interface SponsorPackage {
  _id?: ID;
  title: string;
  amountCents: number;
  description: string;
  minimumContribution?: boolean;
}

export interface SchoolOperations {
  intakeWindow: string;
  officialTrainingLaunch: string;
  schedule: string;
  trainers: string;
  equipment: string;
}

export interface SystemSettings {
  _id: ID;
  maintenance: {
    web: 'on' | 'off';
    staff: 'on' | 'off';
    trainee: 'on' | 'off';
    message: string;
    updatedAt: string;
    updatedBy: string | null;
  };
  emailEnabled: boolean;
  smsEnabled: boolean;
  certificateAutoIssue: boolean;
  notificationEmailEnabled: boolean;
  maintenanceAlertThresholdHours: number;
  backupEnabled: boolean;
  backupFrequency: 'daily' | 'weekly' | 'monthly';
  backupRetentionDays: number;
  backupEmailOnComplete: boolean;
  backupEmailRecipients: string[];
}

export interface UserAccount {
  _id: ID;
  name: string;
  email: string;
  phone: string;
  role: 'super_admin' | 'admin' | 'accountant' | 'trainer';
  isActive: boolean;
  trainerRef?: ID;
  createdAt: string;
}

export interface PaymentMethod {
  _id: ID;
  name: string;
  code: string;
  type: 'mpesa' | 'bank' | 'cash' | 'card' | 'other';
  mode: 'manual' | 'online';
  config: Record<string, string>;
  environmentStatus: {
    environment: string;
    ready: boolean;
    missingVariables: string[];
  } | null;
  configurationReady: boolean;
  isActive: boolean;
}

export interface LegalDocument {
  _id: ID;
  type: 'terms' | 'privacy' | 'refund' | 'cookie';
  version: number;
  title: string;
  content: string;
  effectiveAt: string;
  isCurrent: boolean;
}

export interface Course {
  _id: ID;
  title: string;
  slug: string;
  description: string;
  shortDescription: string;
  thumbnailUrl: string;
  brochureUrl: string;
  durationWeeks: number;
  feeCents: number;
  feeUsdCents: number;
  installmentPlan: string;
  clientRateCents: number;
  clientRateUsdCents: number;
  specialistSharePercent: number;
  currency: string;
  curriculum: 'IGCSE' | 'IB' | 'A-Level' | 'Edexcel' | 'none';
  intakeMonths: string[];
  trainers: ID[];
  category: string;
  level: 'beginner' | 'intermediate' | 'advanced' | '';
  requirements: string[];
  outcomes: string[];
  isPublished: boolean;
  isArchived: boolean;
  newMaterialEmailEnabled: boolean;
  certificateThresholdPercent: number;
}

export interface Module {
  _id: ID;
  course: ID;
  title: string;
  description: string;
  order: number;
  isPublished: boolean;
}

export interface Lesson {
  _id: ID;
  module: ID;
  course: ID;
  title: string;
  type: 'text' | 'video' | 'pdf' | 'link' | 'quiz';
  content: string;
  videoUrl: string;
  pdfUrl: string;
  externalLink: string;
  durationMinutes: number;
  order: number;
  isPublished: boolean;
  attachments: string[];
}

export interface Trainee {
  _id: ID;
  admissionNumber: string;
  name: string;
  email: string;
  phone: string;
  userId?: ID;
  dateOfBirth?: string;
  gender?: string;
  address?: string;
  guardianName?: string;
  guardianPhone?: string;
  photoUrl?: string;
  isSpecialist: boolean;
  specializations: string[];
  isActive: boolean;
  admissionDate: string;
}

export interface Applicant {
  _id: ID;
  name: string;
  email: string;
  phone: string;
  courseId?: ID;
  courseName: string;
  message: string;
  status: 'pending' | 'accepted' | 'rejected';
  rejectionReason?: string;
  traineeId?: ID;
  createdAt: string;
}

export interface Enrollment {
  _id: ID;
  trainee: ID | Trainee;
  course: ID | Course;
  status: 'active' | 'completed' | 'withdrawn';
  enrolledAt: string;
  completedAt?: string;
  feeAtEnrollmentCents: number;
  notes: string;
}

export interface Payment {
  _id: ID;
  receiptNo: string;
  trainee: ID | Trainee;
  course: ID | Course;
  enrollment?: ID;
  amountCents: number;
  currency: string;
  method: ID | PaymentMethod;
  methodCode: string;
  reference: string;
  notes: string;
  status: 'completed' | 'voided';
  paidAt: string;
  recordedBy: ID;
  voidReason?: string;
}

export interface Assessment {
  _id: ID;
  course: ID | Course;
  trainee: ID | Trainee;
  type: 'practical' | 'theory';
  title: string;
  score: number;
  maxScore: number;
  passed: boolean;
  feedback: string;
  assessedAt: string;
}

export interface Certificate {
  _id: ID;
  certificateNo: string;
  verificationId: string;
  trainee: ID | Trainee;
  course: ID | Course;
  enrollment: ID;
  pdfUrl: string;
  qrUrl: string;
  externalIssuer?: string;
  issuedAt: string;
  status: 'issued' | 'revoked';
}

export interface Backup {
  _id: ID;
  status: 'running' | 'success' | 'failed' | 'deleted';
  sizeBytes: number;
  storage: 'cloudinary' | 'local';
  location: string;
  startedAt: string;
  finishedAt?: string;
  durationMs: number;
  triggeredBy: 'manual' | 'scheduler' | 'upload';
  triggeredByUserId?: ID;
  error?: string;
}

export interface SchoolAnalytics {
  totalTrainees: number;
  totalCourses: number;
  totalEnrollments: number;
  totalRevenueCents: number;
  recentEnrollments: Enrollment[];
}
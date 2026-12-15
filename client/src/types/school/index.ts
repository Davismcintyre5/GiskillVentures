import type { ID } from '../common';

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
  minimumContribution?: boolean;
  description: string;
}

export interface SchoolOperations {
  intakeWindow: string;
  officialTrainingLaunch: string;
  schedule: string;
  trainers: string;
  equipment: string;
}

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
  certificateTemplateUrl: string;
  receiptTemplateUrl: string;
  directorSignatureUrl: string;
  autoSignDocuments: {
    enabled: boolean;
    receipt: boolean;
    certificate: boolean;
    offerLetter: boolean;
    admissionLetter: boolean;
    courseBrochure: boolean;
    courseFeeStructure: boolean;
  };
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
  studyAbroad: StudyAbroadContent;
  sponsorPackages: SponsorPackage[];
  operations: SchoolOperations;
}

export interface SchoolAnalytics {
  totalTrainees: number;
  totalCourses: number;
  totalEnrollments: number;
  totalRevenueCents: number;
  recentEnrollments: Enrollment[];
}

export interface SystemSettings {
  _id: ID;
  maintenance: {
    web: 'on' | 'off';
    staff: 'on' | 'off';
    trainee: 'on' | 'off';
    message: string;
    updatedAt: string;
    updatedBy?: ID | null;
  };
  emailEnabled: boolean;
  smsEnabled: boolean;
  certificateAutoIssue: boolean;
  notificationEmailEnabled: boolean;
  maintenanceAlertThresholdHours: number;
  allowOnlineAdmission: boolean;
  backupEnabled: boolean;
  backupFrequency: 'daily' | 'weekly' | 'monthly';
  backupEmailOnComplete: boolean;
  backupEmailRecipients: string[];
  backupRetentionDays: number;
}

export interface PaymentMethodEnvironmentStatus {
  environment: string;
  ready: boolean;
  missingVariables: string[];
}

export interface PaymentMethod {
  _id: ID;
  name: string;
  code: string;
  type: 'mpesa' | 'bank' | 'cash' | 'card' | 'other';
  mode: 'online' | 'manual';
  isActive: boolean;
  configurationReady: boolean;
  config: Record<string, string>;
  environmentStatus?: PaymentMethodEnvironmentStatus;
  createdAt: string;
  updatedAt: string;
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

export interface Trainee {
  _id: ID;
  admissionNumber: string;
  admissionSource?: 'online' | 'manual';
  name: string;
  email: string;
  phone: string;
  idNumber?: string;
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
  status: 'completed' | 'voided' | 'pending' | 'failed';
  paidAt: string;
  recordedBy: ID;
  voidReason?: string;
}
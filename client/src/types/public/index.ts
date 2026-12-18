import type { ID } from '../common';

export type PublicSchool = {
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
  hubs?: Array<{ name: string; address: string; mapUrl: string; phone: string }>;
  admissionPrefix: string;
  currency: string;
  showUsd: boolean;
  exchangeRateUsdToKes: number;
  domain: string;
  timezone: string;
  studyAbroad?: {
    heading: string;
    introduction: string;
    portalTitle: string;
    portalDescription: string;
    disclaimer: string;
    packages: Array<{
      _id?: ID;
      title: string;
      description: string;
      minimumFeeCents: number;
      maximumFeeCents: number;
      paymentNote: string;
    }>;
  };
  sponsorPackages?: Array<{
    _id?: ID;
    title: string;
    amountCents: number;
    description: string;
    minimumContribution?: boolean;
  }>;
  operations?: {
    intakeWindow: string;
    officialTrainingLaunch: string;
    schedule: string;
    trainers: string;
    equipment: string;
  };
};

export type PublicCourse = {
  _id: ID;
  title: string;
  slug: string;
  shortDescription: string;
  description: string;
  thumbnailUrl: string;
  brochureUrl: string;
  durationWeeks: number;
  feeCents: number;
  feeUsdCents?: number;
  installmentPlan?: string;
  currency: string;
  curriculum?: 'IGCSE' | 'IB' | 'A-Level' | 'Edexcel' | 'none';
  intakeMonths?: string[];
  category: string;
  level: 'beginner' | 'intermediate' | 'advanced' | '';
  requirements: string[];
  outcomes: string[];
  trainers?: Array<{ _id: ID; name: string; photoUrl?: string }>;
};

export type ApplyPayload = {
  name: string;
  email: string;
  phone: string;
  courseId?: string;
  courseName?: string;
  message?: string;
};

export type ContactPayload = {
  name: string;
  email: string;
  phone?: string;
  message: string;
  source?: 'general' | 'study_abroad';
};

export type LegalType = 'terms' | 'privacy' | 'refund' | 'cookie';

export type LegalDocumentPublic = {
  _id: ID;
  type: LegalType;
  title: string;
  content: string;
  version: number;
  effectiveAt: string;
};
import mongoose from 'mongoose';
import { DEFAULT_SCHOOL_CONTENT } from '../utils/defaultSchoolContent.js';

const hubSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    address: { type: String, default: '' },
    mapUrl: { type: String, default: '' },
    phone: { type: String, default: '' },
  },
  { _id: true },
);

const studyAbroadPackageSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    description: { type: String, default: '' },
    minimumFeeCents: { type: Number, min: 0, default: 0 },
    maximumFeeCents: { type: Number, min: 0, default: 0 },
    paymentNote: { type: String, default: '' },
  },
  { _id: true },
);

const studyAbroadSchema = new mongoose.Schema(
  {
    heading: { type: String, default: DEFAULT_SCHOOL_CONTENT.studyAbroad.heading },
    introduction: { type: String, default: DEFAULT_SCHOOL_CONTENT.studyAbroad.introduction },
    portalTitle: { type: String, default: DEFAULT_SCHOOL_CONTENT.studyAbroad.portalTitle },
    portalDescription: { type: String, default: DEFAULT_SCHOOL_CONTENT.studyAbroad.portalDescription },
    disclaimer: { type: String, default: DEFAULT_SCHOOL_CONTENT.studyAbroad.disclaimer },
    packages: { type: [studyAbroadPackageSchema], default: () => DEFAULT_SCHOOL_CONTENT.studyAbroad.packages },
  },
  { _id: false },
);

const sponsorPackageSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    amountCents: { type: Number, min: 0, default: 0 },
    minimumContribution: { type: Boolean, default: false },
    description: { type: String, default: '' },
  },
  { _id: true },
);

const operationsSchema = new mongoose.Schema(
  {
    intakeWindow: { type: String, default: DEFAULT_SCHOOL_CONTENT.operations.intakeWindow },
    officialTrainingLaunch: { type: String, default: DEFAULT_SCHOOL_CONTENT.operations.officialTrainingLaunch },
    schedule: { type: String, default: DEFAULT_SCHOOL_CONTENT.operations.schedule },
    trainers: { type: String, default: DEFAULT_SCHOOL_CONTENT.operations.trainers },
    equipment: { type: String, default: DEFAULT_SCHOOL_CONTENT.operations.equipment },
  },
  { _id: false },
);

const autoSignDocumentsSchema = new mongoose.Schema(
  {
    enabled: { type: Boolean, default: false },
    receipt: { type: Boolean, default: false },
    certificate: { type: Boolean, default: false },
    offerLetter: { type: Boolean, default: false },
    admissionLetter: { type: Boolean, default: false },
    courseBrochure: { type: Boolean, default: false },
    courseFeeStructure: { type: Boolean, default: false },
  },
  { _id: false },
);

const schoolSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    shortName: { type: String, required: true, trim: true },
    tagline: { type: String, default: '' },
    description: { type: String, default: '' },
    vision: { type: String, default: '' },
    mission: { type: String, default: '' },
    logoUrl: { type: String, default: '' },
    logoDarkUrl: { type: String, default: '' },
    logoLightUrl: { type: String, default: '' },
    faviconUrl: { type: String, default: '' },
    stampUrl: { type: String, default: '' },
    letterheadUrl: { type: String, default: '' },
    certificateTemplateUrl: { type: String, default: '' },
    receiptTemplateUrl: { type: String, default: '' },
    directorSignatureUrl: { type: String, default: '' },
    autoSignDocuments: { type: autoSignDocumentsSchema, default: () => ({}) },
    primaryColor: { type: String, default: '#162A45' },
    secondaryColor: { type: String, default: '#2B4C7E' },
    accentColor: { type: String, default: '#D97706' },
    email: { type: String, default: '' },
    phone: { type: String, default: '' },
    address: { type: String, default: '' },
    socials: {
      facebook: { type: String, default: '' },
      twitter: { type: String, default: '' },
      instagram: { type: String, default: '' },
      linkedin: { type: String, default: '' },
      youtube: { type: String, default: '' },
    },
    hubs: { type: [hubSchema], default: [] },
    admissionPrefix: { type: String, required: true, trim: true },
    receiptPrefix: { type: String, required: true, trim: true },
    currency: { type: String, default: 'KES', uppercase: true, trim: true },
    showUsd: { type: Boolean, default: false },
    exchangeRateUsdToKes: { type: Number, default: 0, min: 0 },
    serviceExchangeRateUsdToKes: { type: Number, default: 0, min: 0 },
    careerApplicationFeeKes: { type: Number, default: 0, min: 0 },
    careerSharePercentage: { type: Number, default: 50, min: 0, max: 100 },
    autoPublishCareerServices: { type: Boolean, default: false },
    fromEmail: { type: String, default: '' },
    fromName: { type: String, default: '' },
    smsSenderId: { type: String, default: '' },
    domain: { type: String, default: '' },
    timezone: { type: String, default: 'Africa/Nairobi' },
    studyAbroad: { type: studyAbroadSchema, default: () => ({}) },
    sponsorPackages: { type: [sponsorPackageSchema], default: () => DEFAULT_SCHOOL_CONTENT.sponsorPackages },
    operations: { type: operationsSchema, default: () => ({}) },
  },
  { timestamps: true },
);

export default mongoose.model('School', schoolSchema);
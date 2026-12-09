export const DEFAULT_SCHOOL_CONTENT = {
  studyAbroad: {
    heading: 'Your Pathway to Global Education',
    introduction: 'Dedicated 1-on-1 consultations, university applications, SOP reviews, and visa filing for the UK, Canada, USA, Australia, Germany, and Europe.',
    portalTitle: 'Document Tracker & Portal (Coming Soon)',
    portalDescription: 'Once registered, you will get access to a secure portal to upload academic documents and track your application status.',
    disclaimer: 'GISKILL Ventures provides academic admissions guidance and student visa application support. Final admission and visa decisions rest solely with the respective universities and foreign embassies/consulates.',
    packages: [
      {
        title: 'Initial Study Abroad Assessment',
        description: '45-minute session. Eligibility assessment, target destination shortlisting, and roadmap.',
        minimumFeeCents: 250000,
        maximumFeeCents: 350000,
        paymentNote: '100% credited toward the full package if you proceed.',
      },
      {
        title: 'Full University Admission & Visa',
        description: 'Comprehensive support: up to 3-5 university applications, SOP/essay review, financial proof checklist, and mock visa interview prep.',
        minimumFeeCents: 2500000,
        maximumFeeCents: 4000000,
        paymentNote: '50% deposit upon signing, 50% upon university Offer Letter.',
      },
      {
        title: 'Pre-Departure English / IELTS & AI Readiness',
        description: 'Four-week intensive English fluency and AI productivity training while awaiting a visa decision.',
        minimumFeeCents: 1000000,
        maximumFeeCents: 1000000,
        paymentNote: '',
      },
    ],
  },
  sponsorPackages: [
    { title: 'Bronze Sponsor', amountCents: 3000000, minimumContribution: false, description: 'Full tuition, workstation access, and certification for one youth trainee.' },
    { title: 'Silver Sponsor', amountCents: 4500000, minimumContribution: false, description: 'Full scholarship for one trainee plus a starter remote/field toolset.' },
    { title: 'Gold Sponsor', amountCents: 13000000, minimumContribution: false, description: 'Sponsors a mini-cohort of 4-5 trainees or partial overseas scholarship application support.' },
    { title: 'Founding Hub Partner', amountCents: 50000000, minimumContribution: true, description: 'Sponsors 15-20 trainees plus hub equipment branding.' },
  ],
  operations: {
    intakeWindow: 'January-February 2027',
    officialTrainingLaunch: 'March 2027',
    schedule: 'Classroom/lab Monday-Friday; live global shifts in morning, afternoon, and evening EAT with automatic time-zone synchronization; on-site Wi-Fi Monday-Saturday.',
    trainers: 'Digital literacy and AI instructor, English coach, STEM/IGCSE specialist, practicing CPA/QuickBooks accountant, full-stack web developer, and network technician.',
    equipment: '10-12 hub workstations, HD webcams, headsets, ring lights, 6 graphics tablets, Wi-Fi/networking lab kits, 2 Starlink kits with backup internet, 2 inverter/battery systems, and 10-12 sound-insulated booths.',
  },
};

export const resolveSchoolContent = (school) => ({
  ...school,
  studyAbroad: {
    ...DEFAULT_SCHOOL_CONTENT.studyAbroad,
    ...(school?.studyAbroad || {}),
    packages: school?.studyAbroad?.packages ?? DEFAULT_SCHOOL_CONTENT.studyAbroad.packages,
  },
  sponsorPackages: school?.sponsorPackages ?? DEFAULT_SCHOOL_CONTENT.sponsorPackages,
  operations: {
    ...DEFAULT_SCHOOL_CONTENT.operations,
    ...(school?.operations || {}),
  },
});

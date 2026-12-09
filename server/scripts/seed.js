#!/usr/bin/env node
import './dnsSet.js';

import path from 'node:path';
import readline from 'node:readline';
import { fileURLToPath } from 'node:url';
import bcrypt from 'bcrypt';
import dotenv from 'dotenv';
import mongoose from 'mongoose';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.join(__dirname, '..', '.env') });

import School from '../models/School.js';
import SystemSettings from '../models/SystemSettings.js';
import PaymentMethod from '../models/PaymentMethod.js';
import LegalDocument from '../models/LegalDocument.js';
import User from '../models/User.js';
import Trainer from '../models/Trainer.js';
import Course from '../models/Course.js';
import Trainee from '../models/Trainee.js';
import Enrollment from '../models/Enrollment.js';
import { loadAdminConfig } from '../config/adminConfig.js';
import { slugify } from '../utils/slugify.js';

const C = {
  b: '\x1b[1m', g: '\x1b[32m', y: '\x1b[33m', r: '\x1b[31m', c: '\x1b[36m', x: '\x1b[0m',
};

const APP_NAME = process.env.APP_NAME || 'School System';
const APP_SHORT = process.env.APP_SHORT_NAME || 'SS';
const EXCHANGE_RATE = 130; // 1 USD = 130 KES
const SCHOOL_TEXT_FIELDS = {
  tagline: 'School tagline',
  description: 'About description',
  mission: 'Mission statement',
  vision: 'Vision statement',
};

const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
const ask = (q) => new Promise((r) => rl.question(q, r));

const banner = () => {
  console.log(`
${C.g}${C.b}   ╔════════════════════════════════════╗
   ║   ${APP_NAME.toUpperCase().slice(0, 30).padEnd(30)}   ║
   ║   SEED CLI                         ║
   ╚════════════════════════════════════╝${C.x}
`);
};

const closeAndExit = async (code = 0) => {
  rl.close();
  try { await mongoose.connection.close(); } catch {}
  process.exit(code);
};

const connectDB = async () => {
  if (!process.env.MONGODB_URI) {
    console.log(`${C.r}MONGODB_URI missing in .env${C.x}`);
    return false;
  }
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    return true;
  } catch (err) {
    console.log(`${C.r}Database connection failed: ${err.message}${C.x}`);
    return false;
  }
};

const PAYMENT_METHODS = [
  { name: 'M-Pesa (0707450118)', code: 'mpesa', type: 'mpesa', details: 'Francis Guto Arama' },
  { name: 'KCB Bank Transfer', code: 'bank', type: 'bank', details: 'Acc: 1338603914' },
  { name: 'Card Checkout (International)', code: 'card', type: 'card', details: 'Paystack / Flutterwave' },
];

const LEGAL_DOCS = [
  { type: 'terms', title: 'Terms of Service', content: '<h2>Terms</h2><p>Agreement to terms.</p>' },
  { type: 'privacy', title: 'Privacy Policy', content: '<h2>Privacy</h2><p>How we handle data.</p>' },
  { type: 'refund', title: 'Refund Policy', content: '<h2>Refunds</h2><p>Refund rules.</p>' },
  { type: 'cookie', title: 'Cookie Policy', content: '<h2>Cookies</h2><p>Cookie usage.</p>' },
];

// The 7 Core Tracks from the PDF
const GISKILL_COURSES = [
  {
    title: 'Computer Packages & Office Productivity',
    shortDescription: 'MS Word, Excel, PowerPoint, Access, Google Workspace & Digital Literacy.',
    durationWeeks: 4,
    feeCents: 500000, // KES 5,000
    feeUsdCents: 3850, // $38.50 (PDF says $45, but 45*130=5850. We'll use the derived USD from KES for consistency, or exact USD if preferred).
    clientRateCents: 130000, // KES 1,300 ($10)
    installmentPlan: 'KES 3,000 deposit + KES 2,000 (Wk 2)',
    category: 'Computer Packages',
    level: 'beginner',
  },
  {
    title: 'AI Training & Prompt Engineering',
    shortDescription: 'Generative AI tools, workflow automation, AI research & virtual assistance.',
    durationWeeks: 5,
    feeCents: 1000000, // KES 10,000
    feeUsdCents: 7700,
    clientRateCents: 234000, // KES 2,340 ($18)
    installmentPlan: 'KES 5,000 deposit + KES 5,000 (Wk 3)',
    category: 'AI & Automation',
    level: 'intermediate',
  },
  {
    title: 'English Fluency & Business Communication',
    shortDescription: 'Spoken fluency, corporate communication & IELTS/study abroad readiness.',
    durationWeeks: 5,
    feeCents: 500000, // KES 5,000
    feeUsdCents: 3850,
    clientRateCents: 195000, // KES 1,950 ($15)
    installmentPlan: 'KES 3,000 deposit + KES 2,000 (Wk 2)',
    category: 'English',
    level: 'beginner',
  },
  {
    title: 'Maths & Sciences (IGCSE / IB)',
    shortDescription: 'Chemistry, Physics & Mathematics for IGCSE, IB, A-Level & Edexcel.',
    durationWeeks: 5,
    feeCents: 600000, // KES 6,000
    feeUsdCents: 4600,
    clientRateCents: 286000, // KES 2,860 ($22)
    installmentPlan: 'KES 3,500 deposit + KES 2,500 (Wk 3)',
    category: 'Maths & Sciences',
    level: 'intermediate',
    curriculum: 'IGCSE',
  },
  {
    title: 'Cloud Bookkeeping (QB / Xero)',
    shortDescription: 'Accounting workflows for US/UK small businesses & learners.',
    durationWeeks: 7,
    feeCents: 850000, // KES 8,500
    feeUsdCents: 6540,
    clientRateCents: 338000, // KES 3,380 ($26)
    installmentPlan: 'KES 5,000 deposit + KES 3,500 (Wk 4)',
    category: 'Bookkeeping',
    level: 'advanced',
  },
  {
    title: 'Website Creation & Web Development',
    shortDescription: 'WordPress, e-commerce & responsive SME websites.',
    durationWeeks: 7,
    feeCents: 850000, // KES 8,500
    feeUsdCents: 6540,
    clientRateCents: 260000, // KES 2,600 ($20)
    installmentPlan: 'KES 5,000 deposit + KES 3,500 (Wk 4)',
    category: 'Web Development',
    level: 'beginner',
  },
  {
    title: 'Wi-Fi & Network Installation',
    shortDescription: 'Router/AP setup, Starlink/fiber setup, LAN cabling & hotspot billing.',
    durationWeeks: 5,
    feeCents: 850000, // KES 8,500
    feeUsdCents: 6540,
    clientRateCents: 0, // Custom site quote
    installmentPlan: 'KES 5,000 deposit + KES 3,500 (Wk 4)',
    category: 'Networking',
    level: 'beginner',
  },
];

const seedSchoolProfile = async () => {
  const existing = await School.findOne();
  if (existing) {
    console.log(`${C.y}· School singleton already exists${C.x}`);
  } else {
    await School.create({
      name: APP_NAME, shortName: APP_SHORT, admissionPrefix: APP_SHORT, receiptPrefix: APP_SHORT,
      tagline: process.env.APP_TAGLINE || '',
      description: process.env.APP_DESCRIPTION || '',
      mission: process.env.APP_MISSION || '',
      vision: process.env.APP_VISION || '',
      currency: 'KES', showUsd: true, exchangeRateUsdToKes: EXCHANGE_RATE,
      primaryColor: '#162A45', secondaryColor: '#2B4C7E', accentColor: '#D97706',
      fromEmail: process.env.HDM_FROM_EMAIL || '', fromName: process.env.HDM_FROM_NAME || APP_NAME,
      smsSenderId: process.env.HDM_SMS_SENDER_ID || '', domain: process.env.APP_DOMAIN || '',
      timezone: process.env.TIMEZONE || 'Africa/Nairobi',
    });
    console.log(`${C.g}✓ School singleton created${C.x}`);
  }

  await loadAdminConfig(true);
};

const setSchoolText = async (field) => {
  const school = await School.findOne();
  if (!school) {
    console.log(`${C.y}· Seed the school profile first${C.x}`);
    return;
  }

  const label = SCHOOL_TEXT_FIELDS[field];
  const value = (await ask(`  ${label} (blank to cancel): `)).trim();
  if (!value) {
    console.log(`${C.y}· No changes made${C.x}`);
    return;
  }

  school[field] = value;
  await school.save();
  await loadAdminConfig(true);
  console.log(`${C.g}✓ ${label} updated${C.x}`);
};

const seedSystemSettings = async () => {
  const settings = await SystemSettings.findOne();
  if (!settings) {
    await SystemSettings.create({});
    console.log(`${C.g}✓ SystemSettings created${C.x}`);
  } else {
    console.log(`${C.y}· SystemSettings already exists${C.x}`);
  }
};

const seedPaymentMethods = async () => {
  let pmCreated = 0;
  for (const pm of PAYMENT_METHODS) {
    const res = await PaymentMethod.updateOne({ code: pm.code }, { $setOnInsert: pm }, { upsert: true });
    if (res.upsertedCount) pmCreated += 1;
  }
  console.log(`${C.g}✓ Payment methods: ${pmCreated} created${C.x}`);
};

const seedLegalDocuments = async () => {
  let legalCreated = 0;
  for (const doc of LEGAL_DOCS) {
    const found = await LegalDocument.findOne({ type: doc.type, isCurrent: true });
    if (!found) {
      await LegalDocument.create({ ...doc, version: 1, isCurrent: true });
      legalCreated += 1;
    }
  }
  console.log(`${C.g}✓ Legal docs: ${legalCreated} created${C.x}`);
};

const seedCore = async () => {
  console.log(`\n${C.b}Seeding core data…${C.x}\n`);
  await seedSchoolProfile();
  await seedSystemSettings();
  await seedPaymentMethods();
  await seedLegalDocuments();
};

const seedTrainer = async () => {
  const demoEmail = `trainer@${(process.env.APP_DOMAIN || 'example.com').replace(/^www\./, '')}`;

  let trainerProfile = await Trainer.findOne({ email: demoEmail });
  if (!trainerProfile) {
    trainerProfile = await Trainer.create({
      name: 'Lead Trainer', email: demoEmail, phone: '254700000000', bio: 'Seeded trainer.',
    });
    console.log(`${C.g}✓ Trainer profile created${C.x}`);
  }

  let trainerUser = await User.findOne({ email: demoEmail });
  if (!trainerUser) {
    const hashed = await bcrypt.hash('DemoPass1234!', 12);
    trainerUser = await User.create({
      name: 'Lead Trainer', email: demoEmail, phone: '254700000000', password: hashed,
      role: 'trainer', trainerRef: trainerProfile._id, isActive: true, mustResetPassword: false,
    });
    console.log(`${C.g}✓ Trainer user created (${demoEmail} / DemoPass1234!)${C.x}`);
  }

  return { trainerProfile, trainerUser };
};

const seedCourses = async () => {
  console.log(`\n${C.b}Seeding courses…${C.x}\n`);
  const { trainerProfile, trainerUser } = await seedTrainer();
  let courseCount = 0;
  for (const c of GISKILL_COURSES) {
    const slug = slugify(c.title);
    const existing = await Course.findOne({ slug });
    if (existing) continue;
    await Course.create({
      ...c,
      slug,
      currency: 'KES',
      trainers: [trainerProfile._id],
      isPublished: true,
      createdBy: trainerUser._id,
    });
    courseCount += 1;
  }
  console.log(`${C.g}✓ Courses: ${courseCount} created${C.x}`);
};

const seedDemo = async () => {
  console.log(`\n${C.b}Seeding demo data…${C.x}\n`);
  await seedCourses();
};

const resetData = async () => {
  console.log(`\n${C.b}Resetting data…${C.x}\n`);
  const confirm = await ask(`  ${C.r}Type RESET to confirm: ${C.x}`);
  if (confirm !== 'RESET') return console.log(`\n${C.y}Cancelled.${C.x}\n`);

  await User.deleteMany({ role: { $ne: 'super_admin' } });
  await Trainer.deleteMany({});
  await Trainee.deleteMany({});
  await Course.deleteMany({});
  await Enrollment.deleteMany({});
  console.log(`${C.g}✓ Data reset${C.x}`);
};

const dropEverything = async () => {
  console.log(`\n${C.r}${C.b}DROP EVERYTHING${C.x}\n`);
  const confirm = await ask(`  ${C.r}Type DROPALL to confirm: ${C.x}`);
  if (confirm !== 'DROPALL') return console.log(`\n${C.y}Cancelled.${C.x}\n`);

  const collections = await mongoose.connection.db.listCollections().toArray();
  for (const col of collections) {
    await mongoose.connection.db.collection(col.name).deleteMany({});
  }
  console.log(`${C.g}✓ All collections cleared${C.x}`);
};

const showStats = async () => {
  console.log(`\n${C.b}Database stats${C.x}\n`);
  const stats = await Promise.all([
    School.countDocuments(), SystemSettings.countDocuments(), User.countDocuments(),
    Trainer.countDocuments(), Trainee.countDocuments(), Course.countDocuments(),
    Enrollment.countDocuments(), PaymentMethod.countDocuments(), LegalDocument.countDocuments(),
  ]);
  const labels = ['School', 'SystemSettings', 'Users', 'Trainers', 'Trainees', 'Courses', 'Enrollments', 'PaymentMethods', 'LegalDocs'];
  labels.forEach((label, i) => console.log(`  ${label.padEnd(18)} ${stats[i]}`));
  console.log('');
};

const mainMenu = async () => {
  while (true) {
    console.log(`${C.b}${C.c}   ┌─────────────────────────────────────┐${C.x}`);
    console.log(`${C.b}${C.c}   │   SEED CLI                          │${C.x}`);
    console.log(`${C.b}${C.c}   ├─────────────────────────────────────┤${C.x}`);
    console.log(`${C.c}   │  1. Seed all (core + demo)            │${C.x}`);
    console.log(`${C.c}   │  2. Set school tagline              │${C.x}`);
    console.log(`${C.c}   │  3. Set About description           │${C.x}`);
    console.log(`${C.c}   │  4. Set mission statement            │${C.x}`);
    console.log(`${C.c}   │  5. Set vision statement             │${C.x}`);
    console.log(`${C.c}   │  6. Seed system settings             │${C.x}`);
    console.log(`${C.c}   │  7. Seed payment methods             │${C.x}`);
    console.log(`${C.c}   │  8. Seed legal documents             │${C.x}`);
    console.log(`${C.c}   │  9. Seed trainer account              │${C.x}`);
    console.log(`${C.c}   │ 10. Seed courses (7 tracks)           │${C.x}`);
    console.log(`${C.c}   │ 11. Seed core data                    │${C.x}`);
    console.log(`${C.c}   │ 12. Seed demo (trainer + courses)     │${C.x}`);
    console.log(`${C.c}   │ 13. Reset data                        │${C.x}`);
    console.log(`${C.c}   │ 14. Drop everything                   │${C.x}`);
    console.log(`${C.c}   │ 15. Show stats                        │${C.x}`);
    console.log(`${C.c}   │  0. Exit                              │${C.x}`);
    console.log(`${C.b}${C.c}   └─────────────────────────────────────┘${C.x}`);

    const choice = (await ask('\n  Select option: ')).trim();
    switch (choice) {
      case '1': await seedCore(); await seedDemo(); break;
      case '2': await setSchoolText('tagline'); break;
      case '3': await setSchoolText('description'); break;
      case '4': await setSchoolText('mission'); break;
      case '5': await setSchoolText('vision'); break;
      case '6': await seedSystemSettings(); break;
      case '7': await seedPaymentMethods(); break;
      case '8': await seedLegalDocuments(); break;
      case '9': await seedTrainer(); break;
      case '10': await seedCourses(); break;
      case '11': await seedCore(); break;
      case '12': await seedDemo(); break;
      case '13': await resetData(); break;
      case '14': await dropEverything(); break;
      case '15': await showStats(); break;
      case '0': console.log(`\n${C.g}Goodbye!${C.x}\n`); return closeAndExit(0);
      default: console.log(`\n${C.y}Invalid option.${C.x}\n`);
    }
  }
};

(async () => {
  banner();
  const ok = await connectDB();
  if (!ok) return closeAndExit(1);
  console.log(`${C.g}Connected: ${mongoose.connection.host}${C.x}`);
  console.log(`${C.g}Database: ${mongoose.connection.db.databaseName}${C.x}\n`);
  await loadAdminConfig();
  await mainMenu();
})().catch(async (err) => {
  console.error(`${C.r}Seed CLI failed:${C.x}`, err);
  await closeAndExit(1);
});
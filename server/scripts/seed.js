#!/usr/bin/env node
import './dnsSet.js';

import path from 'node:path';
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
import { loadAdminConfig } from '../config/adminConfig.js';
import { slugify } from '../utils/slugify.js';

const C = {
  b: '\x1b[1m',
  g: '\x1b[32m',
  y: '\x1b[33m',
  r: '\x1b[31m',
  c: '\x1b[36m',
  x: '\x1b[0m',
};

const APP_NAME = process.env.APP_NAME || 'School System';
const APP_SHORT = process.env.APP_SHORT_NAME || 'SS';

const flags = {
  core: process.argv.includes('--core') || process.argv.includes('--all'),
  demo: process.argv.includes('--demo') || process.argv.includes('--all'),
  reset: process.argv.includes('--reset'),
  all: process.argv.includes('--all'),
};

const PAYMENT_METHODS = [
  { name: 'M-Pesa', code: 'mpesa', type: 'mpesa', details: 'Paybill via M-Pesa' },
  { name: 'Bank Transfer', code: 'bank', type: 'bank', details: '' },
  { name: 'Cash', code: 'cash', type: 'cash', details: '' },
];

const LEGAL_DOCS = [
  {
    type: 'terms',
    title: 'Terms of Service',
    content:
      '<h2>Terms of Service</h2><p>By using this platform you agree to these terms.</p>',
  },
  {
    type: 'privacy',
    title: 'Privacy Policy',
    content:
      '<h2>Privacy Policy</h2><p>We collect name, email, phone and course progress to operate the school.</p>',
  },
  {
    type: 'refund',
    title: 'Refund Policy',
    content:
      '<h2>Refund Policy</h2><p>Refunds are considered case-by-case within 14 days of payment.</p>',
  },
  {
    type: 'cookie',
    title: 'Cookie Policy',
    content:
      '<h2>Cookie Policy</h2><p>We use an httpOnly refresh cookie to keep you signed in.</p>',
  },
];

const DEMO_COURSES = [
  {
    title: 'Introduction to Electrical Installation',
    shortDescription: 'Fundamentals of safe electrical work.',
    durationWeeks: 8,
    feeCents: 2500000,
    category: 'Electrical',
    level: 'beginner',
  },
  {
    title: 'Solar PV Systems',
    shortDescription: 'Design and install small solar systems.',
    durationWeeks: 6,
    feeCents: 1800000,
    category: 'Renewable Energy',
    level: 'intermediate',
  },
];

const connect = async () => {
  if (!process.env.MONGODB_URI) {
    console.log(`${C.r}MONGODB_URI missing in .env${C.x}`);
    process.exit(1);
  }
  await mongoose.connect(process.env.MONGODB_URI);
  console.log(`${C.g}Connected: ${mongoose.connection.host}${C.x}`);
  console.log(`${C.g}Database: ${mongoose.connection.db.databaseName}${C.x}\n`);
};

const seedCore = async () => {
  const school = await School.findOne();
  if (school) {
    console.log(`${C.y}School singleton already exists${C.x}`);
  } else {
    await School.create({
      name: APP_NAME,
      shortName: APP_SHORT,
      admissionPrefix: APP_SHORT,
      receiptPrefix: APP_SHORT,
      currency: 'KES',
      fromEmail: process.env.HDM_FROM_EMAIL || '',
      fromName: process.env.HDM_FROM_NAME || APP_NAME,
      smsSenderId: process.env.HDM_SMS_SENDER_ID || '',
      domain: process.env.APP_DOMAIN || '',
      timezone: process.env.TIMEZONE || 'Africa/Nairobi',
    });
    console.log(`${C.g}School singleton created${C.x}`);
  }

  const settings = await SystemSettings.findOne();
  if (settings) {
    console.log(`${C.y}SystemSettings singleton already exists${C.x}`);
  } else {
    await SystemSettings.create({});
    console.log(`${C.g}SystemSettings singleton created${C.x}`);
  }

  let pmCreated = 0;
  for (const pm of PAYMENT_METHODS) {
    const res = await PaymentMethod.updateOne(
      { code: pm.code },
      { $setOnInsert: pm },
      { upsert: true },
    );
    if (res.upsertedCount) pmCreated += 1;
  }
  console.log(`${C.g}Payment methods: ${pmCreated} created${C.x}`);

  let legalCreated = 0;
  for (const doc of LEGAL_DOCS) {
    const existing = await LegalDocument.findOne({ type: doc.type, isCurrent: true });
    if (existing) continue;
    await LegalDocument.create({ ...doc, version: 1, isCurrent: true });
    legalCreated += 1;
  }
  console.log(`${C.g}Legal docs: ${legalCreated} created${C.x}`);

  await loadAdminConfig(true);
};

const seedDemo = async () => {
  const demoEmail = `demo.trainer@${(process.env.APP_DOMAIN || 'example.com').replace(/^www\./, '')}`;

  let trainerProfile = await Trainer.findOne({ email: demoEmail });
  if (!trainerProfile) {
    trainerProfile = await Trainer.create({
      name: 'Demo Trainer',
      email: demoEmail,
      phone: '254700000000',
      bio: 'Seeded demo trainer.',
    });
    console.log(`${C.g}Demo trainer profile created${C.x}`);
  }

  let trainerUser = await User.findOne({ email: demoEmail });
  if (!trainerUser) {
    const hashed = await bcrypt.hash('DemoPass1234!', 12);
    trainerUser = await User.create({
      name: 'Demo Trainer',
      email: demoEmail,
      phone: '254700000000',
      password: hashed,
      role: 'trainer',
      trainerRef: trainerProfile._id,
      isActive: true,
      mustResetPassword: false,
    });
    console.log(`${C.g}Demo trainer user created (${demoEmail} / DemoPass1234!)${C.x}`);
  } else {
    console.log(`${C.y}Demo trainer user already present${C.x}`);
  }

  for (const c of DEMO_COURSES) {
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
    console.log(`${C.g}Demo course created: ${c.title}${C.x}`);
  }
};

const resetAll = async () => {
  const collections = await mongoose.connection.db.listCollections().toArray();
  const names = collections.map((c) => c.name);
  const dangerous = ['users', 'trainers', 'students', 'courses', 'enrollments'];
  const touching = names.filter((n) => dangerous.includes(n));
  if (touching.length === 0) {
    console.log(`${C.y}Nothing to reset${C.x}`);
    return;
  }
  for (const name of touching) {
    await mongoose.connection.db.collection(name).deleteMany({});
    console.log(`${C.y}Cleared ${name}${C.x}`);
  }
};

const main = async () => {
  console.log(`\n${C.c}${C.b}${APP_NAME} — seed${C.x}\n`);

  if (!flags.core && !flags.demo && !flags.reset) {
    console.log(`${C.y}Nothing to do. Pass one of:${C.x}`);
    console.log('  --core    School, SystemSettings, payment methods, legal docs');
    console.log('  --demo    Demo trainer + demo courses');
    console.log('  --all     core + demo');
    console.log('  --reset   Clear users/trainers/students/courses/enrollments first\n');
    return process.exit(0);
  }

  await connect();

  if (flags.reset) {
    await resetAll();
  }

  if (flags.core) {
    await seedCore();
  }

  if (flags.demo) {
    await seedCore();
    await seedDemo();
  }

  console.log(`\n${C.g}Seed complete${C.x}\n`);
  await mongoose.connection.close();
  process.exit(0);
};

main().catch(async (err) => {
  console.error(`${C.r}Seed failed:${C.x}`, err);
  try {
    await mongoose.connection.close();
  } catch {}
  process.exit(1);
});
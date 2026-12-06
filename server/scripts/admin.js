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

import User from '../models/User.js';
import AuditLog from '../models/AuditLog.js';
import { loadAdminConfig } from '../config/adminConfig.js';
import { dispatch } from '../utils/dispatcher.js';
import emailService from '../services/emailService.js';

const C = {
  b: '\x1b[1m',
  g: '\x1b[32m',
  y: '\x1b[33m',
  r: '\x1b[31m',
  c: '\x1b[36m',
  x: '\x1b[0m',
};

const APP_NAME = process.env.APP_NAME || 'School System';
const ADMIN_ROLES = ['super_admin', 'admin'];

const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
const ask = (q) => new Promise((r) => rl.question(q, r));

const banner = () => {
  console.log(`
${C.g}${C.b}   ╔════════════════════════════════════╗
   ║   ${APP_NAME.toUpperCase().slice(0, 30).padEnd(30)}   ║
   ║   ADMIN CLI                        ║
   ╚════════════════════════════════════╝${C.x}
`);
};

const closeAndExit = async (code = 0) => {
  rl.close();
  try {
    await mongoose.connection.close();
  } catch {}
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

const activeSuperAdmins = async () =>
  User.countDocuments({ role: 'super_admin', isActive: true });

// ───────────────────────────────────────────────────────────────────
// 1. List admins
// ───────────────────────────────────────────────────────────────────
const listAdmins = async () => {
  const admins = await User.find({ role: { $in: ADMIN_ROLES } }).select('-password');
  if (admins.length === 0) {
    console.log(`\n${C.y}No admins found.${C.x}\n`);
    return;
  }
  console.log(`\n${C.b}Admins (${admins.length}):${C.x}\n`);
  admins.forEach((a, i) => {
    const status = a.isActive ? `${C.g}active${C.x}` : `${C.r}inactive${C.x}`;
    console.log(
      `  ${i + 1}. ${a.name} | ${a.email} | ${a.role} | ${status}`,
    );
  });
  console.log('');
};

// ───────────────────────────────────────────────────────────────────
// 2. Create admin (super_admin or admin)
// ───────────────────────────────────────────────────────────────────
const createAdmin = async () => {
  console.log(`\n${C.b}Create New Admin${C.x}\n`);

  const name = (await ask('  Full name: ')).trim();
  const email = (await ask('  Email: ')).toLowerCase().trim();
  const phone = (await ask('  Phone (optional): ')).trim();
  const roleInput = (await ask('  Role [super_admin/admin] (default admin): '))
    .trim()
    .toLowerCase() || 'admin';
  const password = await ask('  Password (min 12): ');
  const confirm = await ask('  Confirm password: ');

  if (!name || !email || !password) {
    console.log(`\n${C.r}Name, email and password are required.${C.x}\n`);
    return;
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    console.log(`\n${C.r}Invalid email.${C.x}\n`);
    return;
  }
  if (!ADMIN_ROLES.includes(roleInput)) {
    console.log(`\n${C.r}Role must be super_admin or admin.${C.x}\n`);
    return;
  }
  if (password.length < 12) {
    console.log(`\n${C.r}Password must be at least 12 characters.${C.x}\n`);
    return;
  }
  if (password !== confirm) {
    console.log(`\n${C.r}Passwords do not match.${C.x}\n`);
    return;
  }

  const existing = await User.findOne({ email }).select('_id');
  if (existing) {
    console.log(`\n${C.r}A user with that email already exists.${C.x}\n`);
    return;
  }

  const hashed = await bcrypt.hash(password, 12);

  const user = await User.create({
    name,
    email,
    phone,
    password: hashed,
    role: roleInput,
    isActive: true,
    mustResetPassword: true,
    createdBy: null,
  });

  await AuditLog.create({
    actor: null,
    actorRole: 'system',
    action: 'cli_create_admin',
    resource: 'User',
    resourceId: user._id,
    after: { email: user.email, role: user.role },
    ip: 'cli',
    userAgent: 'scripts/admin.js',
  });

  console.log(`\n${C.g}${roleInput} "${name}" created (${email}).${C.x}`);

  const sendWelcome = (await ask('  Send welcome email? [y/N]: '))
    .trim()
    .toLowerCase();

  if (sendWelcome === 'y' || sendWelcome === 'yes') {
    if (!process.env.APP_URL) {
      console.log(`${C.y}APP_URL missing — cannot build login link. Skipping.${C.x}`);
    } else {
      dispatch(
        () =>
          emailService.welcomeNewUser({
            to: user.email,
            name: user.name,
            tempPassword: password,
            loginUrl: `${process.env.APP_URL}/school/auth/login`,
            mustReset: true,
          }),
        { occasion: 'welcomeNewUser', userId: String(user._id), source: 'scripts/admin.js' },
      );
      console.log(`${C.g}welcomeNewUser queued (fire-and-forget).${C.x}`);
    }
  } else {
    console.log(`${C.y}Welcome email skipped.${C.x}`);
  }

  console.log(`${C.y}Password shown only in this session. Clear your terminal.${C.x}\n`);
};

// ───────────────────────────────────────────────────────────────────
// 3. Manage admin
// ───────────────────────────────────────────────────────────────────
const manageAdmin = async () => {
  const admins = await User.find({ role: { $in: ADMIN_ROLES } }).select('-password');
  if (admins.length === 0) {
    console.log(`\n${C.y}No admins found.${C.x}\n`);
    return;
  }

  console.log(`\n${C.b}Manage Admin${C.x}\n`);
  admins.forEach((a, i) => {
    const status = a.isActive ? `${C.g}active${C.x}` : `${C.r}inactive${C.x}`;
    console.log(`  ${i + 1}. ${a.name} (${a.email}) [${a.role}, ${status}]`);
  });

  const choice = await ask(`\n  Select admin number (0 to cancel): `);
  const index = parseInt(choice, 10) - 1;
  if (choice === '0' || Number.isNaN(index) || index < 0 || index >= admins.length) {
    console.log(`\n${C.y}Cancelled.${C.x}\n`);
    return;
  }

  const admin = await User.findById(admins[index]._id);
  console.log(`\n  Selected: ${C.b}${admin.name}${C.x} (${admin.role})`);
  console.log('  1. Toggle active status');
  console.log('  2. Change role (super_admin <-> admin)');
  console.log('  3. Reset password');
  console.log('  4. Deactivate (soft-delete)');
  console.log('  0. Cancel');

  const action = (await ask('\n  Action: ')).trim();

  switch (action) {
    case '1': {
      if (admin.role === 'super_admin' && admin.isActive) {
        const remaining = await activeSuperAdmins();
        if (remaining <= 1) {
          console.log(`\n${C.r}Cannot deactivate the last active super_admin.${C.x}\n`);
          return;
        }
      }
      admin.isActive = !admin.isActive;
      await admin.save();
      console.log(`\n${C.g}isActive: ${admin.isActive}${C.x}\n`);
      break;
    }

    case '2': {
      const target = admin.role === 'super_admin' ? 'admin' : 'super_admin';
      if (admin.role === 'super_admin' && target === 'admin') {
        const remaining = await activeSuperAdmins();
        if (remaining <= 1) {
          console.log(`\n${C.r}Cannot demote the last active super_admin.${C.x}\n`);
          return;
        }
      }
      admin.role = target;
      await admin.save();
      await AuditLog.create({
        actor: null,
        actorRole: 'system',
        action: 'cli_change_admin_role',
        resource: 'User',
        resourceId: admin._id,
        after: { role: admin.role },
        ip: 'cli',
        userAgent: 'scripts/admin.js',
      });
      console.log(`\n${C.g}Role: ${admin.role}${C.x}\n`);
      break;
    }

    case '3': {
      const pw = await ask('  New password (min 12): ');
      const pw2 = await ask('  Confirm password: ');
      if (pw.length < 12) {
        console.log(`\n${C.r}Too short.${C.x}\n`);
        break;
      }
      if (pw !== pw2) {
        console.log(`\n${C.r}Passwords do not match.${C.x}\n`);
        break;
      }
      admin.password = await bcrypt.hash(pw, 12);
      admin.mustResetPassword = true;
      admin.passwordChangedAt = new Date();
      await admin.save();
      await AuditLog.create({
        actor: null,
        actorRole: 'system',
        action: 'cli_reset_admin_password',
        resource: 'User',
        resourceId: admin._id,
        ip: 'cli',
        userAgent: 'scripts/admin.js',
      });
      console.log(`\n${C.g}Password reset. mustResetPassword=true.${C.x}\n`);
      break;
    }

    case '4': {
      if (admin.role === 'super_admin') {
        const remaining = await activeSuperAdmins();
        if (remaining <= 1) {
          console.log(`\n${C.r}Cannot deactivate the last active super_admin.${C.x}\n`);
          return;
        }
      }
      admin.isActive = false;
      await admin.save();
      await AuditLog.create({
        actor: null,
        actorRole: 'system',
        action: 'cli_deactivate_admin',
        resource: 'User',
        resourceId: admin._id,
        ip: 'cli',
        userAgent: 'scripts/admin.js',
      });
      console.log(`\n${C.g}Deactivated (soft-delete).${C.x}\n`);
      break;
    }

    default:
      console.log(`\n${C.y}Cancelled.${C.x}\n`);
  }
};

// ───────────────────────────────────────────────────────────────────
// 4. List DB collections
// ───────────────────────────────────────────────────────────────────
const listCollections = async () => {
  const collections = await mongoose.connection.db.listCollections().toArray();
  console.log(`\n${C.b}Database Collections:${C.x}\n`);
  let total = 0;
  for (const col of collections) {
    const count = await mongoose.connection.db.collection(col.name).countDocuments();
    total += count;
    console.log(`  ${col.name} | ${count} documents`);
  }
  console.log(`\n  Total: ${collections.length} collections, ${total} documents\n`);
};

// ───────────────────────────────────────────────────────────────────
// 5. Drop collection
// ───────────────────────────────────────────────────────────────────
const dropCollection = async () => {
  if (process.env.NODE_ENV === 'production') {
    const confirmProd = await ask(
      `  ${C.r}NODE_ENV=production. Type PRODUCTION to proceed: ${C.x}`,
    );
    if (confirmProd !== 'PRODUCTION') {
      console.log(`\n${C.y}Cancelled.${C.x}\n`);
      return;
    }
  }

  const collections = await mongoose.connection.db.listCollections().toArray();
  console.log(`\n${C.b}Drop Collection${C.x}\n`);
  collections.forEach((col, i) => console.log(`  ${i + 1}. ${col.name}`));

  const choice = await ask(`\n  Select number (0 to cancel): `);
  const index = parseInt(choice, 10) - 1;
  if (choice === '0' || Number.isNaN(index) || index < 0 || index >= collections.length) {
    console.log(`\n${C.y}Cancelled.${C.x}\n`);
    return;
  }

  const name = collections[index].name;
  const confirm = await ask(`  ${C.r}Type "${name}" to DROP: ${C.x}`);
  if (confirm === name) {
    await mongoose.connection.db.collection(name).drop();
    console.log(`\n${C.g}Dropped "${name}".${C.x}\n`);
  } else {
    console.log(`\n${C.y}Cancelled.${C.x}\n`);
  }
};

// ───────────────────────────────────────────────────────────────────
// 6. Drop database
// ───────────────────────────────────────────────────────────────────
const dropDatabase = async () => {
  if (process.env.NODE_ENV === 'production') {
    const confirmProd = await ask(
      `  ${C.r}NODE_ENV=production. Type PRODUCTION to proceed: ${C.x}`,
    );
    if (confirmProd !== 'PRODUCTION') {
      console.log(`\n${C.y}Cancelled.${C.x}\n`);
      return;
    }
  }

  const dbName = mongoose.connection.db.databaseName;
  console.log(`\n${C.r}${C.b}DROP ENTIRE DATABASE${C.x}\n`);
  const c1 = await ask(`  ${C.r}Type database name "${dbName}": ${C.x}`);
  if (c1 !== dbName) {
    console.log(`\n${C.y}Cancelled.${C.x}\n`);
    return;
  }
  const c2 = await ask(`  ${C.r}Type YES to confirm: ${C.x}`);
  if (c2 !== 'YES') {
    console.log(`\n${C.y}Cancelled.${C.x}\n`);
    return;
  }
  await mongoose.connection.db.dropDatabase();
  console.log(`\n${C.g}Database "${dbName}" dropped.${C.x}\n`);
};

// ───────────────────────────────────────────────────────────────────
// Main menu
// ───────────────────────────────────────────────────────────────────
const mainMenu = async () => {
  while (true) {
    console.log(`${C.b}${C.c}   ┌──────────────────────────────┐${C.x}`);
    console.log(`${C.b}${C.c}   │   ADMIN CLI                  │${C.x}`);
    console.log(`${C.b}${C.c}   ├──────────────────────────────┤${C.x}`);
    console.log(`${C.c}   │  1. List Admins              │${C.x}`);
    console.log(`${C.c}   │  2. Create Admin             │${C.x}`);
    console.log(`${C.c}   │  3. Manage Admin             │${C.x}`);
    console.log(`${C.c}   │  4. List DB Collections      │${C.x}`);
    console.log(`${C.c}   │  5. Drop Collection          │${C.x}`);
    console.log(`${C.c}   │  6. Drop Database            │${C.x}`);
    console.log(`${C.c}   │  0. Exit                     │${C.x}`);
    console.log(`${C.b}${C.c}   └──────────────────────────────┘${C.x}`);

    const choice = (await ask('\n  Select option: ')).trim();
    switch (choice) {
      case '1': await listAdmins(); break;
      case '2': await createAdmin(); break;
      case '3': await manageAdmin(); break;
      case '4': await listCollections(); break;
      case '5': await dropCollection(); break;
      case '6': await dropDatabase(); break;
      case '0':
        console.log(`\n${C.g}Goodbye!${C.x}\n`);
        return closeAndExit(0);
      default:
        console.log(`\n${C.y}Invalid option.${C.x}\n`);
    }
  }
};

// ───────────────────────────────────────────────────────────────────
// Entry
// ───────────────────────────────────────────────────────────────────
(async () => {
  banner();
  const ok = await connectDB();
  if (!ok) return closeAndExit(1);

  console.log(`${C.g}Connected: ${mongoose.connection.host}${C.x}`);
  console.log(`${C.g}Database: ${mongoose.connection.db.databaseName}${C.x}\n`);

  await loadAdminConfig();
  await mainMenu();
})().catch(async (err) => {
  console.error(`${C.r}Admin CLI failed:${C.x}`, err);
  await closeAndExit(1);
});
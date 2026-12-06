#!/usr/bin/env node
import './dnsSet.js';

import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dns from 'node:dns/promises';
import dotenv from 'dotenv';
import mongoose from 'mongoose';
import axios from 'axios';
import { createClient } from 'redis';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.join(__dirname, '..', '.env') });

const C = {
  b: '\x1b[1m',
  g: '\x1b[32m',
  y: '\x1b[33m',
  r: '\x1b[31m',
  x: '\x1b[0m',
};

const APP_NAME = process.env.APP_NAME || 'School System';
const results = [];

const record = (name, ok, detail = '') => {
  results.push({ name, ok, detail });
  const tag = ok ? `${C.g}PASS${C.x}` : `${C.r}FAIL${C.x}`;
  console.log(`  [${tag}] ${name}${detail ? ` — ${detail}` : ''}`);
};

const checkEnv = (keys) => {
  const missing = keys.filter((k) => !process.env[k]);
  if (missing.length === 0) {
    record(`env: ${keys.join(', ')}`, true);
  } else {
    record(`env: ${keys.join(', ')}`, false, `missing ${missing.join(', ')}`);
  }
};

const checkDns = async (name, host) => {
  try {
    const addrs = await dns.lookup(host, { all: true });
    const ips = addrs.map((a) => a.address);
    record(`dns: ${name} (${host})`, true, ips.join(', '));
  } catch (err) {
    record(`dns: ${name} (${host})`, false, err.message);
  }
};

const checkMongo = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 8000 });
    const ping = await mongoose.connection.db.admin().command({ ping: 1 });
    record('mongo: connect + ping', ping.ok === 1);
    await mongoose.connection.close();
  } catch (err) {
    record('mongo: connect + ping', false, err.message);
  }
};

const checkRedis = async () => {
  if (String(process.env.REDIS_ENABLED).toLowerCase() !== 'true') {
    record('redis: disabled by env', true, 'skipped');
    return;
  }
  let client;
  try {
    client = createClient({ url: process.env.REDIS_URL });
    client.on('error', () => {});
    await client.connect();
    await client.set('preflight:ping', '1', { EX: 5 });
    const v = await client.get('preflight:ping');
    record('redis: connect + set/get', v === '1');
  } catch (err) {
    record('redis: connect + set/get', false, err.message);
  } finally {
    try {
      if (client) await client.quit();
    } catch {}
  }
};

const checkHttp = async (name, url, headers = {}) => {
  try {
    const res = await axios.get(url, { headers, timeout: 8000, validateStatus: () => true });
    record(`http: ${name} (${url})`, res.status < 500, `status ${res.status}`);
  } catch (err) {
    record(`http: ${name} (${url})`, false, err.message);
  }
};

const main = async () => {
  console.log(`\n${C.b}${C.c}${APP_NAME} — preflight${C.x}\n`);

  console.log(`${C.b}Env${C.x}`);
  checkEnv([
    'NODE_ENV',
    'PORT',
    'CLIENT_URL',
    'APP_URL',
    'API_URL',
    'APP_SLUG',
    'APP_DOMAIN',
    'MONGODB_URI',
    'REDIS_ENABLED',
    'JWT_SECRET',
    'JWT_REFRESH_SECRET',
    'CLOUDINARY_CLOUD_NAME',
    'CLOUDINARY_API_KEY',
    'CLOUDINARY_API_SECRET',
  ]);
  if (String(process.env.REDIS_ENABLED).toLowerCase() === 'true') {
    checkEnv(['REDIS_URL']);
  }
  if (String(process.env.HDM_EMAIL_ENABLED).toLowerCase() === 'true' ||
      String(process.env.HDM_SMS_ENABLED).toLowerCase() === 'true') {
    checkEnv(['HDM_API_KEY', 'HDM_API_URL', 'HDM_FROM_EMAIL', 'HDM_FROM_NAME']);
  }

  console.log(`\n${C.b}DNS${C.x}`);
  try {
    const mongoHost = new URL(process.env.MONGODB_URI).hostname;
    await checkDns('mongo', mongoHost);
  } catch (err) {
    record('dns: mongo', false, err.message);
  }
  if (String(process.env.REDIS_ENABLED).toLowerCase() === 'true' && process.env.REDIS_URL) {
    try {
      const redisHost = new URL(process.env.REDIS_URL).hostname;
      await checkDns('redis', redisHost);
    } catch (err) {
      record('dns: redis', false, err.message);
    }
  }
  if (process.env.HDM_API_URL) {
    try {
      const host = new URL(process.env.HDM_API_URL).hostname;
      await checkDns('bridge', host);
    } catch (err) {
      record('dns: bridge', false, err.message);
    }
  }
  if (process.env.LIVEKIT_URL) {
    try {
      const host = new URL(process.env.LIVEKIT_URL.replace(/^wss:\/\//, 'https://')).hostname;
      await checkDns('livekit', host);
    } catch (err) {
      record('dns: livekit', false, err.message);
    }
  }

  console.log(`\n${C.b}Datastores${C.x}`);
  await checkMongo();
  await checkRedis();

  console.log(`\n${C.b}External endpoints${C.x}`);
  if (process.env.HDM_API_URL) {
    await checkHttp('bridge', process.env.HDM_API_URL.replace(/\/api$/, ''), {});
  } else {
    record('http: bridge (not configured)', true, 'skipped');
  }
  if (process.env.LIVEKIT_URL) {
    record('http: livekit (config present)', true, 'not probed');
  }

  const failed = results.filter((r) => !r.ok).length;
  console.log(`\n${C.b}Summary${C.x}`);
  console.log(`  ${results.length - failed} passed, ${failed} failed\n`);
  process.exit(failed === 0 ? 0 : 1);
};

main().catch((err) => {
  console.error(`${C.r}Preflight crashed:${C.x}`, err);
  process.exit(1);
});
import os from 'node:os';
import mongoose from 'mongoose';
import env, { corsOrigins } from '../../config/env.js';
import { getRedis, getRedisStatus } from '../../config/redis.js';
import { getDBStatus } from '../../config/db.js';
import { getIO } from '../../config/socket.js';
import asyncHandler from '../../utils/asyncHandler.js';
import { success } from '../../utils/apiResponse.js';
import ApiError from '../../utils/apiError.js';
import SystemSettings from '../../models/SystemSettings.js';
import { getSchoolConfig } from '../../config/adminConfig.js';
import logger from '../../utils/logger.js';
import { getNexguardMetrics } from '../../middleware/global/nexguard.js';

async function loadHealthSettings() {
  if (mongoose.connection.readyState !== 1) return null;

  try {
    return await SystemSettings.findOne().lean();
  } catch (err) {
    logger.warn({ err }, 'Unable to read current settings for health report');
    return null;
  }
}

async function checkDatabase() {
  const started = Date.now();
  const result = {
    status: getDBStatus(),
    type: 'MongoDB',
    host: mongoose.connection.host || '',
    database: mongoose.connection.name || '',
    pingMs: null,
    collections: null,
    documents: null,
  };

  if (mongoose.connection.readyState !== 1 || !mongoose.connection.db) return result;

  try {
    await mongoose.connection.db.admin().ping();
    result.pingMs = Date.now() - started;
    const collections = await mongoose.connection.db.listCollections().toArray();
    result.collections = collections.length;
    const counts = await Promise.all(
      collections.map((c) => mongoose.connection.db.collection(c.name).estimatedDocumentCount())
    );
    result.documents = counts.reduce((total, count) => total + count, 0);
  } catch (err) {
    result.status = 'down';
    result.error = err.message;
  }

  return result;
}

async function checkRedis() {
  if (!env.REDIS_ENABLED) {
    return { status: 'skip', enabled: false, host: '', memoryUsed: null };
  }

  let host = '';
  try {
    host = new URL(env.REDIS_URL).host;
  } catch (err) {
    return { status: 'down', enabled: true, host: '', memoryUsed: null, error: err.message };
  }

  try {
    const client = getRedis();
    if (!client) return { status: 'down', enabled: true, host, memoryUsed: null };
    
    const started = Date.now();
    await client.ping();
    
    let memoryUsed = null;
    try {
      const info = await client.info('memory');
      const match = /used_memory_human:([^\r\n]+)/.exec(info);
      if (match) memoryUsed = match[1].trim();
    } catch (e) {}

    return { status: 'up', enabled: true, host, pingMs: Date.now() - started, memoryUsed };
  } catch (err) {
    return { status: 'down', enabled: true, host, memoryUsed: null, error: err.message };
  }
}

async function collectCounts() {
  try {
    const db = mongoose.connection.db;
    const [users, trainees, courses, enrollments, payments, certificates] = await Promise.all([
      db.collection('users').countDocuments(),
      db.collection('trainees').countDocuments(),
      db.collection('courses').countDocuments(),
      db.collection('enrollments').countDocuments(),
      db.collection('payments').countDocuments(),
      db.collection('certificates').countDocuments(),
    ]);
    return { users, trainees, courses, enrollments, payments, certificates };
  } catch (err) {
    return { error: err.message };
  }
}

function collectMetrics() {
  const memory = process.memoryUsage();
  const cpus = os.cpus();
  const roundMb = (bytes) => Math.round(bytes / 1024 / 1024);
  const uptimeSeconds = Math.floor(process.uptime());
  
  return {
    node: process.version,
    platform: os.platform(),
    platformFull: `${os.type()} ${os.release()}`,
    arch: process.arch,
    hostname: os.hostname(),
    pid: process.pid,
    uptimeSeconds,
    uptimeHuman: `${Math.floor(uptimeSeconds / 3600)}h ${Math.floor((uptimeSeconds % 3600) / 60)}m`,
    startedAt: new Date(Date.now() - uptimeSeconds * 1000).toISOString(),
    cpu: {
      cores: cpus.length,
      model: cpus[0]?.model?.trim() || '',
      loadAvg: os.loadavg().map((v) => Number(v.toFixed(2))),
    },
    memory: {
      rssMb: roundMb(memory.rss),
      heapUsedMb: roundMb(memory.heapUsed),
      heapTotalMb: roundMb(memory.heapTotal),
      freeSystemMb: roundMb(os.freemem()),
      totalSystemMb: roundMb(os.totalmem()),
    },
  };
}

function getMpesaStatus() {
  const required = [
    ['MPESA_CONSUMER_KEY', env.MPESA_CONSUMER_KEY],
    ['MPESA_CONSUMER_SECRET', env.MPESA_CONSUMER_SECRET],
    ['MPESA_PASSKEY', env.MPESA_PASSKEY],
    ['MPESA_SHORTCODE', env.MPESA_SHORTCODE],
    ['MPESA_CALLBACK_URL', env.MPESA_CALLBACK_URL],
  ];

  if (env.MPESA_TRANSACTION_TYPE === 'CustomerBuyGoodsOnline') {
    required.push(['MPESA_TILL_NUMBER', env.MPESA_TILL_NUMBER]);
  }

  const missingVariables = required
    .filter(([, value]) => !value)
    .map(([name]) => name);

  return {
    status: missingVariables.length === 0 ? 'configured' : 'missing',
    environment: env.MPESA_ENV,
    baseUrl: env.MPESA_BASE_URL,
    transactionType: env.MPESA_TRANSACTION_TYPE,
    shortcode: env.MPESA_SHORTCODE,
    tillNumber: env.MPESA_TILL_NUMBER,
    callbackUrl: env.MPESA_CALLBACK_URL,
    missingVariables,
  };
}

function getPaystackStatus() {
  const missingVariables = [
    ['PAYSTACK_SECRET_KEY', env.PAYSTACK_SECRET_KEY],
    ['PAYSTACK_WEBHOOK_URL', env.PAYSTACK_WEBHOOK_URL],
  ]
    .filter(([, value]) => !value)
    .map(([name]) => name);
  const secretKey = env.PAYSTACK_SECRET_KEY;
  const environment = secretKey.startsWith('sk_live_')
    ? 'live'
    : secretKey.startsWith('sk_test_')
      ? 'test'
      : 'unknown';

  return {
    status: missingVariables.length === 0 ? 'configured' : 'missing',
    environment,
    secretKeyConfigured: Boolean(secretKey),
    callbackUrl: env.PAYSTACK_CALLBACK_URL,
    webhookUrl: env.PAYSTACK_WEBHOOK_URL,
    missingVariables,
  };
}

export const getHealth = asyncHandler(async (req, res) => {
  const { access } = req.query;
  
  if (access !== env.HEALTH_ACCESS_HASH) {
    throw ApiError.notFound();
  }

  const started = Date.now();
  const [database, redis, school, settings] = await Promise.all([
    checkDatabase(),
    checkRedis(),
    getSchoolConfig(),
    loadHealthSettings(),
  ]);

  let socketClients = 0;
  let socketAdapter = 'Memory';
  try {
    const io = getIO();
    if (io) {
      socketClients = io.engine?.clientsCount || 0;
      socketAdapter = env.REDIS_ENABLED ? 'Redis' : 'Memory';
    }
  } catch (err) {
    // Socket.io might not be initialized in some test environments
  }

  const metrics = collectMetrics();
  const counts = mongoose.connection.readyState === 1 && mongoose.connection.db 
    ? await collectCounts() 
    : null;

  const maintenance = settings?.maintenance || {};
  const nexguardMetrics = getNexguardMetrics();

  // Proper healthy/degraded check
  const dbOk = database.status === 'up' || database.status === 'connected';
  const redisOk = !redis.enabled || redis.status === 'up';
  const isHealthy = dbOk && redisOk;

  return success(res, {
    status: isHealthy ? 'healthy' : 'degraded',
    timestamp: new Date().toISOString(),
    checkedInMs: Date.now() - started,
    version: {
      name: school?.name || env.APP_NAME,
      version: env.APP_VERSION,
      env: env.NODE_ENV,
      node: process.version,
    },
    server: {
      status: 'up',
      appName: school?.name || env.APP_NAME,
      url: env.API_URL,
      env: env.NODE_ENV,
      version: env.APP_VERSION,
      ...metrics,
    },
    database,
    redis,
    mpesa: getMpesaStatus(),
    paystack: getPaystackStatus(),
    cloudinary: {
      status: env.CLOUDINARY_CLOUD_NAME ? 'configured' : 'missing',
      cloud: env.CLOUDINARY_CLOUD_NAME,
      folder: env.CLOUDINARY_FOLDER_PREFIX,
    },
    hdmBridge: {
      status: env.HDM_API_KEY ? 'configured' : 'missing',
      fromEmail: school?.fromEmail || env.HDM_FROM_EMAIL,
      fromName: school?.fromName || env.HDM_FROM_NAME,
      smsSender: school?.smsSenderId || env.HDM_SMS_SENDER_ID,
      settingsStatus: settings ? 'up' : 'unavailable',
      smsEnabled: settings?.smsEnabled ?? null,
      emailEnabled: settings?.emailEnabled ?? null,
    },
    livekit: {
      status: env.LIVEKIT_API_KEY ? 'configured' : 'missing',
      url: env.LIVEKIT_URL,
    },
    nexguard: {
      status: env.NEXGUARD_API_KEY ? 'configured' : 'missing',
      baseUrl: env.NEXGUARD_BASE_URL,
      allowed: nexguardMetrics.allowed,
      blocked: nexguardMetrics.blocked,
    },
    socket: {
      status: 'up',
      adapter: socketAdapter,
      clients: socketClients,
    },
    cors: {
      status: 'configured',
      origins: corsOrigins,
    },
    maintenance: {
      web: maintenance.web || 'off',
      staff: maintenance.staff || 'off',
      trainee: maintenance.trainee || 'off',
      message: maintenance.message || '',
    },
    counts,
  }, 'Health details');
});

export default { getHealth };
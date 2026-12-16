import { getRedis } from '../../config/redis.js';
import env from '../../config/env.js';
import logger from '../../utils/logger.js';
import NexguardMetrics from '../../models/NexguardMetrics.js';

const BLOCK_TTL_SECONDS = 3600;
const SYNC_TIMEOUT_MS = 2000;
const BG_TIMEOUT_MS = 5000;
const metrics = { allowed: 0, blocked: 0 };

const getBlockKey = (ip) => `nexguard:blocked:${ip}`;

const persistMetric = async (name) => {
  try {
    await NexguardMetrics.updateOne(
      { _id: 'global' },
      { $inc: { [name]: 1 } },
      { upsert: true },
    );
  } catch (err) {
    if (err.code === 11000) {
      try {
        await NexguardMetrics.updateOne({ _id: 'global' }, { $inc: { [name]: 1 } });
        return;
      } catch (retryError) {
        logger.error({ err: retryError, metric: name }, 'Failed to persist NexGuard metric');
        return;
      }
    }
    logger.error({ err, metric: name }, 'Failed to persist NexGuard metric');
  }
};

const recordMetric = async (name) => {
  metrics[name] += 1;
  if (NexguardMetrics.db.readyState === 1) await persistMetric(name);
};

export const getNexguardMetrics = async () => {
  if (NexguardMetrics.db.readyState !== 1) return { ...metrics };

  try {
    const persisted = await NexguardMetrics.findById('global').select('allowed blocked').lean();
    return {
      allowed: persisted?.allowed || 0,
      blocked: persisted?.blocked || 0,
    };
  } catch (err) {
    logger.warn({ err }, 'Failed to load persisted NexGuard metrics; using process counters');
    return { ...metrics };
  }
};

const isBlocked = async (ip) => {
  if (!ip) return false;
  try {
    const redis = getRedis();
    const blocked = await redis.get(getBlockKey(ip));
    return Boolean(blocked);
  } catch (err) {
    logger.warn({ err, ip }, 'NexGuard Redis block lookup failed; failing open');
    return false;
  }
};

const banIp = async (ip) => {
  if (!ip) return;
  try {
    const redis = getRedis();
    await redis.set(getBlockKey(ip), '1', 'EX', BLOCK_TTL_SECONDS);
    logger.warn({ ip, ttlSeconds: BLOCK_TTL_SECONDS }, 'NexGuard banned IP');
  } catch (err) {
    logger.error({ err, ip }, 'Failed to ban IP in Redis');
  }
};

const safeSerializePayload = (req) => {
  if (typeof req.rawBody === 'string') return req.rawBody;
  if (Buffer.isBuffer(req.rawBody)) return req.rawBody.toString('utf8');
  if (req.body === undefined || req.body === null) return '';
  if (typeof req.body === 'string') return req.body;
  try {
    return JSON.stringify(req.body);
  } catch {
    return '';
  }
};

const inspectPayload = async (
  { ip, method, path, payload, userAgent },
  timeoutMs = SYNC_TIMEOUT_MS
) => {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);
  const baseUrl = env.NEXGUARD_BASE_URL.replace(/\/+$/, '');

  try {
    const response = await fetch(`${baseUrl}/v1/inspect`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': env.NEXGUARD_API_KEY,
      },
      body: JSON.stringify({
        ip_address: ip,
        http_method: method,
        path,
        payload: payload || '',
        user_agent: userAgent || '',
      }),
      signal: controller.signal,
    });

    if (!response.ok) {
      return { success: false, action: 'allow', error: `HTTP_${response.status}` };
    }

    const data = await response.json();
    return {
      success: true,
      action: data.action === 'block' ? 'block' : 'allow',
      reason: data.reason ?? null,
      threat_type: data.threat_type ?? null,
    };
  } catch (err) {
    return {
      success: false,
      action: 'allow',
      error: err?.name === 'AbortError' ? 'TimeoutError' : (err?.name || 'FetchError'),
    };
  } finally {
    clearTimeout(timeoutId);
  }
};

export const nexguard = async (req, res, next) => {
  const ip = req.ip || req.socket?.remoteAddress || '';

  if (await isBlocked(ip)) {
    await recordMetric('blocked');
    return res.status(403).json({ success: false, message: 'Forbidden' });
  }

  const requestMeta = {
    ip,
    method: req.method,
    path: req.originalUrl || req.path,
    payload: safeSerializePayload(req),
    userAgent: req.headers['user-agent'] || '',
  };

  const result = await inspectPayload(requestMeta, SYNC_TIMEOUT_MS);

  if (result.success && result.action === 'block') {
    await recordMetric('blocked');
    await banIp(ip);
    logger.warn(
      { ip, reason: result.reason, threat_type: result.threat_type },
      'NexGuard blocked request'
    );
    return res.status(403).json({
      success: false,
      message: `Blocked: ${result.reason || 'Security violation'}`,
    });
  }

  if (!result.success) {
    logger.warn(
      { ip, error: result.error },
      'NexGuard sync check failed; retrying in background'
    );

    inspectPayload(requestMeta, BG_TIMEOUT_MS)
      .then(async (bgResult) => {
        if (bgResult.success && bgResult.action === 'block') {
          await banIp(ip);
          logger.warn(
            { ip, reason: bgResult.reason, threat_type: bgResult.threat_type },
            'NexGuard background check banned IP'
          );
        }
      })
      .catch((err) => {
        logger.debug({ err, ip }, 'NexGuard background inspection error');
      });
  }

  await recordMetric('allowed');
  return next();
};

export default nexguard;
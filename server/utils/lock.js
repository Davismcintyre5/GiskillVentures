import { getRedis } from '../config/redis.js';
import logger from './logger.js';

const KEY_PREFIX = 'lock:';

export const acquireLock = async (name, ttlSeconds = 60) => {
  const client = getRedis();
  const key = `${KEY_PREFIX}${name}`;
  const token = `${Date.now()}-${Math.random().toString(36).slice(2)}`;

  if (client.setnx) {
    const ok = await client.setnx(key, token);
    if (!ok) return null;
    await client.expire(key, ttlSeconds);
    return { key, token };
  }

  const existing = await client.get(key);
  if (existing) return null;
  await client.set(key, token, 'EX', ttlSeconds);
  return { key, token };
};

export const releaseLock = async (lock) => {
  if (!lock) return false;
  const client = getRedis();
  try {
    const current = await client.get(lock.key);
    if (current === lock.token) {
      await client.del(lock.key);
      return true;
    }
    return false;
  } catch (err) {
    logger.error({ err, lock: lock.key }, 'releaseLock failed');
    return false;
  }
};

export const withLock = async (name, ttlSeconds, fn) => {
  const lock = await acquireLock(name, ttlSeconds);
  if (!lock) throw new Error(`Could not acquire lock: ${name}`);
  try {
    return await fn();
  } finally {
    await releaseLock(lock);
  }
};
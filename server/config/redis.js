import Redis from 'ioredis';
import env from './env.js';
import logger from '../utils/logger.js';

class InMemoryCache {
  #store = new Map();
  #subs = new Map();
  #timers = new Map();

  #clearTimer(key) {
    const t = this.#timers.get(key);
    if (t) {
      clearTimeout(t);
      this.#timers.delete(key);
    }
  }

  async get(key) {
    const entry = this.#store.get(key);
    if (!entry) return null;
    if (entry.expiresAt && Date.now() > entry.expiresAt) {
      this.#store.delete(key);
      return null;
    }
    return entry.value;
  }

  async set(key, value, ...args) {
    let expiresAt = null;
    const exIdx = args.findIndex((a) => typeof a === 'string' && a.toUpperCase() === 'EX');
    if (exIdx !== -1 && args[exIdx + 1] != null) {
      expiresAt = Date.now() + Number(args[exIdx + 1]) * 1000;
    }
    this.#store.set(key, { value, expiresAt });
    this.#clearTimer(key);
    if (expiresAt) {
      this.#timers.set(
        key,
        setTimeout(() => this.#store.delete(key), expiresAt - Date.now()),
      );
    }
    return 'OK';
  }

  async del(...keys) {
    let n = 0;
    for (const k of keys) {
      this.#clearTimer(k);
      if (this.#store.delete(k)) n++;
    }
    return n;
  }

  async incr(key) {
    const current = Number((await this.get(key)) || 0);
    const next = current + 1;
    const entry = this.#store.get(key);
    this.#store.set(key, { value: String(next), expiresAt: entry?.expiresAt ?? null });
    return next;
  }

  async expire(key, seconds) {
    const entry = this.#store.get(key);
    if (!entry) return 0;
    entry.expiresAt = Date.now() + seconds * 1000;
    this.#clearTimer(key);
    this.#timers.set(
      key,
      setTimeout(() => this.#store.delete(key), seconds * 1000),
    );
    return 1;
  }

  async hgetall(key) {
    const raw = await this.get(key);
    return raw && typeof raw === 'object' ? { ...raw } : {};
  }

  async hset(key, field, value) {
    const raw = (await this.get(key)) || {};
    raw[field] = value;
    await this.set(key, raw);
    return 1;
  }

  async publish(channel, message) {
    const handlers = this.#subs.get(channel) || new Set();
    for (const h of handlers) h(message);
    return handlers.size;
  }

  async subscribe(channel, handler) {
    if (!this.#subs.has(channel)) this.#subs.set(channel, new Set());
    this.#subs.get(channel).add(handler);
    return 1;
  }

  duplicate() {
    return this;
  }

  async quit() {
    for (const t of this.#timers.values()) clearTimeout(t);
    this.#timers.clear();
    this.#store.clear();
    this.#subs.clear();
  }
}

let client;

if (env.REDIS_ENABLED) {
  client = new Redis(env.REDIS_URL, {
    maxRetriesPerRequest: 3,
    enableReadyCheck: true,
    lazyConnect: false,
  });
  client.on('connect', () => logger.info('Redis connected'));
  client.on('error', (err) => logger.error({ err }, 'Redis error'));
} else {
  if (env.NODE_ENV === 'production') {
    throw new Error('REDIS_ENABLED must be true in production');
  }
  client = new InMemoryCache();
  logger.warn('Redis disabled — using in-memory shim (dev only)');
}

export const getRedis = () => client;

export const getRedisStatus = () => {
  if (client instanceof InMemoryCache) return 'in-memory';
  return client.status || 'unknown';
};

export const closeRedis = async () => {
  try {
    await client.quit();
    logger.info('Redis closed');
  } catch (err) {
    logger.error({ err }, 'Redis close failed');
  }
};

export default client;
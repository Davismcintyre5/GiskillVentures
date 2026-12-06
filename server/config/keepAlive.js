import axios from 'axios';
import env from './env.js';
import logger from '../utils/logger.js';

const START_DELAY_MS = 60 * 1000;
const INTERVAL_MS = 10 * 60 * 1000;
const REQUEST_TIMEOUT_MS = 15000;

let startTimer = null;
let intervalTimer = null;
let running = false;
let hasPingedOnce = false;

const ping = async () => {
  if (running) return;
  running = true;

  const url = `${env.API_URL.replace(/\/+$/, '')}/health`;
  const isFirst = !hasPingedOnce;
  const startedAt = Date.now();

  try {
    const res = await axios.get(url, {
      timeout: REQUEST_TIMEOUT_MS,
      validateStatus: () => true,
      headers: { 'User-Agent': `${env.APP_SLUG}-keepalive` },
    });

    if (isFirst) {
      hasPingedOnce = true;
      logger.info(
        { url, status: res.status, durationMs: Date.now() - startedAt },
        'keep-alive: first ping ok',
      );
    }
  } catch (err) {
    logger.warn(
      { url, err: err.message, durationMs: Date.now() - startedAt },
      'keep-alive: ping failed',
    );
  } finally {
    running = false;
  }
};

export const startKeepAlive = () => {
  if (!env.KEEP_ALIVE_ENABLED) {
    logger.info('keep-alive: disabled');
    return;
  }

  if (startTimer || intervalTimer) return;

  logger.info(
    {
      url: `${env.API_URL.replace(/\/+$/, '')}/health`,
      firstPingAt: new Date(Date.now() + START_DELAY_MS).toISOString(),
      intervalMinutes: INTERVAL_MS / 60000,
    },
    'keep-alive: enabled',
  );

  startTimer = setTimeout(() => {
    ping();
    intervalTimer = setInterval(ping, INTERVAL_MS);
    intervalTimer.unref?.();
  }, START_DELAY_MS);

  startTimer.unref?.();
};

export const stopKeepAlive = () => {
  if (startTimer) {
    clearTimeout(startTimer);
    startTimer = null;
  }
  if (intervalTimer) {
    clearInterval(intervalTimer);
    intervalTimer = null;
  }
};
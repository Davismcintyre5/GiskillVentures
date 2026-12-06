import axios from 'axios';
import env from './env.js';
import logger from '../utils/logger.js';

export const bridgeClient = axios.create({
  baseURL: env.HDM_API_URL,
  timeout: 15000,
  headers: {
    Authorization: `Bearer ${env.HDM_API_KEY}`,
    'Content-Type': 'application/json',
  },
});

bridgeClient.interceptors.response.use(
  (res) => res,
  (err) => {
    const code = err.response?.data?.code;
    const message = err.response?.data?.error || err.message;
    logger.error(
      { code, message, status: err.response?.status, url: err.config?.url },
      'Bridge request failed',
    );
    return Promise.reject(err);
  },
);

export default bridgeClient;
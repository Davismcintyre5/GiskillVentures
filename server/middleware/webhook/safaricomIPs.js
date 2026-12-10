import { mpesaAllowedIps } from '../../config/env.js';
import logger from '../../utils/logger.js';

const normalize = (ip = '') => ip.replace(/^::ffff:/, '');

const safaricomIPs = (req, res, next) => {
  const ip = normalize(req.ip || req.socket?.remoteAddress || '');
  const remoteAddress = normalize(req.socket?.remoteAddress || '');
  const forwardedFor = (req.get('x-forwarded-for') || '').slice(0, 256);

  if (mpesaAllowedIps.length === 0) {
    logger.warn({ ip }, 'MPESA_ALLOWED_IPS empty — allowing all (dev only)');
    return next();
  }

  if (!mpesaAllowedIps.includes(ip)) {
    logger.warn({ ip, remoteAddress, forwardedFor, ips: req.ips }, 'M-Pesa webhook from unauthorized IP');
    return res.status(403).json({ success: false, message: 'Forbidden' });
  }

  next();
};

export default safaricomIPs;
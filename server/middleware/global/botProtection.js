import logger from '../../utils/logger.js';

const BLOCKED_UA_FRAGMENTS = [
  'curl/',
  'wget/',
  'python-requests',
  'scrapy',
  'httpclient',
  'libwww-perl',
  'java/',
  'go-http-client',
  'headlesschrome',
  'phantomjs',
];

const MALICIOUS_PATHS = [
  '/.env',
  '/.git',
  '/config.json',
  '/config.js',
  '/js/env.js',
  '/README.md',
  '/AGENTS.md',
  '/CLAUDE.md',
  '/.github',
  '/wp-admin',
  '/wp-login',
  '/phpmyadmin',
  '/.aws',
];

const botProtection = (req, res, next) => {
  const ua = (req.headers['user-agent'] || '').toLowerCase();
  const path = req.path.toLowerCase();

  // 1. Silently handle standard browser requests (no logging)
  if (path === '/favicon.ico' || path === '/robots.txt') {
    return res.status(204).end(); 
  }

  // 2. Instantly drop malicious scanner paths (no logging, 403 Forbidden)
  if (MALICIOUS_PATHS.some(p => path.startsWith(p))) {
    return res.status(403).end();
  }

  // 3. Block known bot User-Agents
  if (!ua || ua.length < 10 || BLOCKED_UA_FRAGMENTS.some(frag => ua.includes(frag))) {
    return res.status(403).json({ success: false, message: 'Forbidden' });
  }

  // 4. Check honeypot field in body
  if (req.body && typeof req.body === 'object' && req.body._hp) {
    return res.status(400).json({ success: false, message: 'Bad request' });
  }

  next();
};

export default botProtection;
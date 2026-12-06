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

const botProtection = (req, res, next) => {
  const ua = (req.headers['user-agent'] || '').toLowerCase();

  if (!ua || ua.length < 10) {
    return res.status(403).json({ success: false, message: 'Forbidden' });
  }

  for (const frag of BLOCKED_UA_FRAGMENTS) {
    if (ua.includes(frag)) {
      return res.status(403).json({ success: false, message: 'Forbidden' });
    }
  }

  if (req.body && typeof req.body === 'object' && req.body._hp) {
    return res.status(400).json({ success: false, message: 'Bad request' });
  }

  next();
};

export default botProtection;
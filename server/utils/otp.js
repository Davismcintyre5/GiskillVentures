import crypto from 'node:crypto';

export const generateOtp = (length = 6) => {
  const max = 10 ** length;
  const n = crypto.randomInt(0, max);
  return String(n).padStart(length, '0');
};

export const hashOtp = (otp) => {
  return crypto.createHash('sha256').update(String(otp)).digest('hex');
};

export const verifyOtp = (input, hash) => {
  if (!input || !hash) return false;
  const candidate = hashOtp(input);
  const a = Buffer.from(candidate, 'hex');
  const b = Buffer.from(hash, 'hex');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
};

export const generateToken = (bytes = 32) => crypto.randomBytes(bytes).toString('hex');
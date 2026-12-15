import env from '../config/env.js';

export const getAdmissionLetterAppUrl = (referenceNumber) =>
  `${env.APP_URL.replace(/\/+$/, '')}/admission-letter?ref=${encodeURIComponent(referenceNumber)}`;

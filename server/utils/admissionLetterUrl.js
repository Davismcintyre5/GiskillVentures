import env from '../config/env.js';

export const getAdmissionLetterUrl = (referenceNumber) =>
  `${env.API_URL.replace(/\/+$/, '')}/api/public/admit-online/${encodeURIComponent(referenceNumber)}/admission-letter`;

const trim160 = (str) => (str.length <= 160 ? str : `${str.slice(0, 157)}...`);

export const applicationReceived = ({ brand, name, courseName }) =>
  trim160(
    `Hi ${name}, we received your application${courseName ? ` for ${courseName}` : ''}. ${brand.shortName} will review and get back to you. ${brand.phone}`,
  );

export const applicationAccepted = ({ brand, name, courseName }) =>
  trim160(
    `Congrats ${name}! Your application${courseName ? ` for ${courseName}` : ''} was accepted. Check your email for next steps. ${brand.shortName}`,
  );

export const applicationRejected = ({ brand, name }) =>
  trim160(
    `Hi ${name}, we're unable to offer you a place at this time. Thank you for applying to ${brand.shortName}.`,
  );

export const paymentReceivedTrainee = ({ brand, name, amountFormatted, receiptNo, balanceFormatted }) =>
  trim160(
    `Payment of ${amountFormatted} received. Receipt ${receiptNo}. Balance: ${balanceFormatted}. ${brand.shortName}`,
  );

export const paymentReceivedSuperAdmin = ({ brand, traineeName, amountFormatted, receiptNo }) =>
  trim160(
    `${traineeName} paid ${amountFormatted}. Receipt ${receiptNo}. ${brand.shortName}`,
  );

export const enrollmentConfirmed = ({ brand, name, courseName }) =>
  trim160(
    `Hi ${name}, you're enrolled in ${courseName}. Log in to start learning. ${brand.shortName}`,
  );

export const courseCompleted = ({ brand, name, courseName }) =>
  trim160(
    `Congrats ${name}! You completed ${courseName}. Certificate is under admin review. Please clear all fees. ${brand.shortName}`,
  );

export const certificateReady = ({ brand, name, courseName }) =>
  trim160(
    `Hi ${name}, your certificate for ${courseName} is ready. Log in to download. ${brand.shortName}`,
  );

export const liveSessionReminder = ({ brand, name, courseName, timeFormatted }) =>
  trim160(
    `Reminder: ${courseName} live session at ${timeFormatted}. ${brand.shortName}`,
  );

export default {
  applicationReceived,
  applicationAccepted,
  applicationRejected,
  paymentReceivedTrainee,
  paymentReceivedSuperAdmin,
  enrollmentConfirmed,
  courseCompleted,
  certificateReady,
  liveSessionReminder,
};
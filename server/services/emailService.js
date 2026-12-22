import bridgeClient from '../config/bridge.js';
import env from '../config/env.js';
import logger from '../utils/logger.js';
import * as templates from '../templates/emailTemplates.js';
import Notification from '../models/Notification.js';
import SystemSettings from '../models/SystemSettings.js';
import User from '../models/User.js';
import { getSchoolConfig } from '../config/adminConfig.js';

const sendRaw = async ({ to, subject, htmlBody, textBody, replyTo }) => {
  const [settings, school] = await Promise.all([
    SystemSettings.findOne().select('emailEnabled').lean(),
    getSchoolConfig(),
  ]);
  if (settings?.emailEnabled !== true) {
    logger.info({ to, subject }, 'Email disabled — log only');
    return { success: true, skipped: true };
  }

  try {
    const { data } = await bridgeClient.post('/emails/send', {
      from: school.fromEmail || env.HDM_FROM_EMAIL,
      fromName: school.fromName || env.HDM_FROM_NAME,
      to,
      subject,
      htmlBody,
      textBody,
      replyTo: replyTo || undefined,
    });

    logger.info({ to, subject, messageId: data?.messageId }, 'Email sent');
    return { success: true, messageId: data?.messageId };
  } catch (err) {
    const code = err.response?.data?.code;
    logger.error({ to, subject, code, err: err.message }, 'Email send failed');

    if (code === 'LIMIT_001' || code === 'PAYMENT_REQUIRED') {
      await notifyAdmins(`Email bridge error: ${code}`, err.response?.data?.error || 'Email bridge unavailable');
    }

    return { success: false, code, error: err.message };
  }
};

const notifyAdmins = async (title, message) => {
  try {
    const admins = await User.find({ role: 'super_admin', isActive: true }).select('_id').lean();
    await Notification.insertMany(
      admins.map((a) => ({
        user: a._id,
        type: 'bridge_error',
        title,
        message,
        data: {},
      })),
    );
  } catch (err) {
    logger.error({ err }, 'Failed to notify admins');
  }
};

const send = ({ to, tpl }) => sendRaw({ to, subject: tpl.subject, htmlBody: tpl.htmlBody, textBody: tpl.textBody });

const sendToSuperAdmins = async (tpl, context) => {
  const admins = await User.find({ role: 'super_admin', isActive: true }).select('email').lean();
  if (!admins.length) {
    logger.warn(context, 'No active super admins available for email notification');
    return;
  }
  await Promise.all(admins.map(({ email }) => send({ to: email, tpl })));
};

const sendToServiceAdmins = async (tpl, context) => {
  const admins = await User.find({
    role: { $in: ['super_admin', 'admin'] },
    isActive: true,
  }).select('email').lean();
  if (!admins.length) {
    logger.warn(context, 'No active admins available for service notification');
    return;
  }
  await Promise.all(admins.map(({ email }) => send({ to: email, tpl })));
};

export const applicationReceived = ({ to, brand, ...rest }) =>
  send({ to, tpl: templates.applicationReceived({ brand, ...rest }) });

export const adminApplicationSubmitted = ({ brand, ...rest }) =>
  sendToSuperAdmins(templates.adminApplicationSubmitted({ brand, ...rest }), { occasion: 'adminApplicationSubmitted' });

export const applicationAccepted = ({ to, brand, ...rest }) =>
  send({ to, tpl: templates.applicationAccepted({ brand, ...rest }) });

export const applicationRejected = ({ to, brand, ...rest }) =>
  send({ to, tpl: templates.applicationRejected({ brand, ...rest }) });

export const offerLetter = ({ to, brand, ...rest }) =>
  send({ to, tpl: templates.offerLetter({ brand, ...rest }) });

export const admissionLetter = ({ to, brand, ...rest }) =>
  send({ to, tpl: templates.admissionLetter({ brand, ...rest }) });

export const portalRegistrationReminder = ({ to, brand, ...rest }) =>
  send({ to, tpl: templates.portalRegistrationReminder({ brand, ...rest }) });

export const welcomeToPortal = ({ to, brand, ...rest }) =>
  send({ to, tpl: templates.welcomeToPortal({ brand, ...rest }) });

export const paymentReceipt = ({ to, brand, ...rest }) =>
  send({ to, tpl: templates.paymentReceipt({ brand, ...rest }) });

export const serviceRequestPaymentReceived = ({ to, brand, ...rest }) =>
  send({ to, tpl: templates.serviceRequestPaymentReceived({ brand, ...rest }) });

export const serviceRequestDelivered = ({ to, brand, ...rest }) =>
  send({ to, tpl: templates.serviceRequestDelivered({ brand, ...rest }) });

export const serviceRequestFeedbackReviewed = ({ to, brand, ...rest }) =>
  send({ to, tpl: templates.serviceRequestFeedbackReviewed({ brand, ...rest }) });

export const adminServiceRequestReceived = ({ brand, ...rest }) =>
  sendToServiceAdmins(
    templates.adminServiceRequestReceived({ brand, ...rest }),
    { occasion: 'adminServiceRequestReceived' },
  );

export const serviceRequestPaymentRequested = ({ to, brand, ...rest }) =>
  send({ to, tpl: templates.serviceRequestPaymentRequested({ brand, ...rest }) });

export const serviceRequestAssigned = ({ to, brand, ...rest }) =>
  send({ to, tpl: templates.serviceRequestAssigned({ brand, ...rest }) });

export const serviceRequestMeetingRequested = ({ to, brand, ...rest }) =>
  send({ to, tpl: templates.serviceRequestMeetingRequested({ brand, ...rest }) });

export const adminServiceRequestMeetingRequested = ({ brand, ...rest }) =>
  sendToServiceAdmins(
    templates.adminServiceRequestMeetingRequested({ brand, ...rest }),
    { occasion: 'adminServiceRequestMeetingRequested' },
  );

export const serviceRequestRedoAssigned = ({ to, brand, ...rest }) =>
  send({ to, tpl: templates.serviceRequestRedoAssigned({ brand, ...rest }) });

export const serviceRequestRevisionRequested = ({ to, brand, ...rest }) =>
  send({ to, tpl: templates.serviceRequestRevisionRequested({ brand, ...rest }) });

export const adminServiceRequestFeedback = ({ brand, ...rest }) =>
  sendToServiceAdmins(
    templates.adminServiceRequestFeedback({ brand, ...rest }),
    { occasion: 'adminServiceRequestFeedback' },
  );

export const adminServiceWorkSubmitted = ({ brand, ...rest }) =>
  sendToServiceAdmins(
    templates.adminServiceWorkSubmitted({ brand, ...rest }),
    { occasion: 'adminServiceWorkSubmitted' },
  );

export const adminOnlineAdmissionCompleted = ({ brand, ...rest }) =>
  sendToSuperAdmins(
    templates.adminOnlineAdmissionCompleted({ brand, ...rest }),
    { occasion: 'adminOnlineAdmissionCompleted' },
  );

export const adminPaymentRecorded = ({ brand, ...rest }) =>
  sendToSuperAdmins(templates.adminPaymentRecorded({ brand, ...rest }), { occasion: 'adminPaymentRecorded' });

export const sponsorshipSubmitted = ({ to, brand, ...rest }) =>
  send({ to, tpl: templates.sponsorshipSubmitted({ brand, ...rest }) });

export const adminSponsorshipSubmitted = ({ brand, ...rest }) =>
  sendToServiceAdmins(
    templates.adminSponsorshipSubmitted({ brand, ...rest }),
    { occasion: 'adminSponsorshipSubmitted' },
  );

export const sponsorshipPaymentReceived = ({ to, brand, ...rest }) =>
  send({ to, tpl: templates.sponsorshipPaymentReceived({ brand, ...rest }) });

export const adminSponsorshipPaymentReceived = ({ brand, ...rest }) =>
  sendToServiceAdmins(
    templates.adminSponsorshipPaymentReceived({ brand, ...rest }),
    { occasion: 'adminSponsorshipPaymentReceived' },
  );

export const paymentOverdue = ({ to, brand, ...rest }) =>
  send({ to, tpl: templates.paymentOverdue({ brand, ...rest }) });

export const instalmentDueSoon = ({ to, brand, ...rest }) =>
  send({ to, tpl: templates.instalmentDueSoon({ brand, ...rest }) });

export const paymentVoided = ({ to, brand, ...rest }) =>
  send({ to, tpl: templates.paymentVoided({ brand, ...rest }) });

export const feeStructureUpdated = ({ to, brand, ...rest }) =>
  send({ to, tpl: templates.feeStructureUpdated({ brand, ...rest }) });

export const balanceCleared = ({ to, brand, ...rest }) =>
  send({ to, tpl: templates.balanceCleared({ brand, ...rest }) });

export const enrollmentConfirmed = ({ to, brand, ...rest }) =>
  send({ to, tpl: templates.enrollmentConfirmed({ brand, ...rest }) });

export const assessmentResult = ({ to, brand, ...rest }) =>
  send({ to, tpl: templates.assessmentResult({ brand, ...rest }) });

export const courseCompleted = ({ to, brand, ...rest }) =>
  send({ to, tpl: templates.courseCompleted({ brand, ...rest }) });

export const certificateIssued = ({ to, brand, ...rest }) =>
  send({ to, tpl: templates.certificateIssued({ brand, ...rest }) });

export const transcript = ({ to, brand, ...rest }) =>
  send({ to, tpl: templates.transcript({ brand, ...rest }) });

export const liveSessionScheduled = ({ to, brand, ...rest }) =>
  send({ to, tpl: templates.liveSessionScheduled({ brand, ...rest }) });

export const liveSessionReminder = ({ to, brand, ...rest }) =>
  send({ to, tpl: templates.liveSessionReminder({ brand, ...rest }) });

export const liveSessionStarted = ({ to, brand, ...rest }) =>
  send({ to, tpl: templates.liveSessionStarted({ brand, ...rest }) });

export const liveSessionCancelled = ({ to, brand, ...rest }) =>
  send({ to, tpl: templates.liveSessionCancelled({ brand, ...rest }) });

export const newMaterialUploaded = ({ to, brand, ...rest }) =>
  send({ to, tpl: templates.newMaterialUploaded({ brand, ...rest }) });

export const assignmentDueSoon = ({ to, brand, ...rest }) =>
  send({ to, tpl: templates.assignmentDueSoon({ brand, ...rest }) });

export const submissionGraded = ({ to, brand, ...rest }) =>
  send({ to, tpl: templates.submissionGraded({ brand, ...rest }) });

export const welcomeNewUser = ({ to, brand, ...rest }) =>
  send({ to, tpl: templates.welcomeNewUser({ brand, ...rest }) });

export const passwordResetLink = ({ to, brand, ...rest }) =>
  send({ to, tpl: templates.passwordResetLink({ brand, ...rest }) });

export const passwordChanged = ({ to, brand, ...rest }) =>
  send({ to, tpl: templates.passwordChanged({ brand, ...rest }) });

export const newDeviceLogin = ({ to, brand, ...rest }) =>
  send({ to, tpl: templates.newDeviceLogin({ brand, ...rest }) });

export const accountDeactivated = ({ to, brand, ...rest }) =>
  send({ to, tpl: templates.accountDeactivated({ brand, ...rest }) });

export const customAnnouncement = ({ to, brand, ...rest }) =>
  send({ to, tpl: templates.customAnnouncement({ brand, ...rest }) });

export const feeStructureDocument = ({ to, brand, ...rest }) =>
  send({ to, tpl: templates.feeStructureDocument({ brand, ...rest }) });

export const brochure = ({ to, brand, ...rest }) =>
  send({ to, tpl: templates.brochure({ brand, ...rest }) });

export const schoolNotice = ({ to, brand, ...rest }) =>
  send({ to, tpl: templates.schoolNotice({ brand, ...rest }) });

export const scheduleChanged = ({ to, brand, ...rest }) =>
  send({ to, tpl: templates.scheduleChanged({ brand, ...rest }) });

export const careerActivation = ({ to, brand, ...rest }) =>
  send({ to, tpl: templates.careerActivation({ brand, ...rest }) });

export const careerWelcome = ({ to, brand, ...rest }) =>
  send({ to, tpl: templates.careerWelcome({ brand, ...rest }) });

export const careerApplicationSubmitted = ({ to, brand, ...rest }) =>
  send({ to, tpl: templates.careerApplicationSubmitted({ brand, ...rest }) });

export const careerPaymentFailed = ({ to, brand, ...rest }) =>
  send({ to, tpl: templates.careerPaymentFailed({ brand, ...rest }) });

export const adminCareerApplicationSubmitted = ({ brand, ...rest }) =>
  sendToServiceAdmins(
    templates.adminCareerApplicationSubmitted({ brand, ...rest }),
    { occasion: 'adminCareerApplicationSubmitted' },
  );

export const careerApplicationStatusUpdated = ({ to, brand, ...rest }) =>
  send({ to, tpl: templates.careerApplicationStatusUpdated({ brand, ...rest }) });

export const careerOpportunityPublished = ({ to, brand, ...rest }) =>
  send({ to, tpl: templates.careerOpportunityPublished({ brand, ...rest }) });

export const careerBidAwarded = ({ to, brand, ...rest }) =>
  send({ to, tpl: templates.careerBidAwarded({ brand, ...rest }) });

export const adminCareerBidSubmitted = ({ brand, ...rest }) =>
  sendToServiceAdmins(
    templates.adminCareerBidSubmitted({ brand, ...rest }),
    { occasion: 'adminCareerBidSubmitted' },
  );

export const adminCareerProposalSubmitted = ({ brand, ...rest }) =>
  sendToServiceAdmins(
    templates.adminCareerProposalSubmitted({ brand, ...rest }),
    { occasion: 'adminCareerProposalSubmitted' },
  );

export const careerOpportunityCompleted = ({ to, brand, ...rest }) =>
  send({ to, tpl: templates.careerOpportunityCompleted({ brand, ...rest }) });

export const careerPayoutReleased = ({ to, brand, ...rest }) =>
  send({ to, tpl: templates.careerPayoutReleased({ brand, ...rest }) });

export const backupCompleted = ({ to, brand, ...rest }) =>
  send({ to, tpl: templates.backupCompleted({ brand, ...rest }) });

export default {
  applicationReceived,
  adminApplicationSubmitted,
  applicationAccepted,
  applicationRejected,
  offerLetter,
  admissionLetter,
  portalRegistrationReminder,
  welcomeToPortal,
  paymentReceipt,
  serviceRequestPaymentReceived,
  serviceRequestDelivered,
  serviceRequestFeedbackReviewed,
  adminServiceRequestReceived,
  serviceRequestPaymentRequested,
  serviceRequestAssigned,
  serviceRequestMeetingRequested,
  adminServiceRequestMeetingRequested,
  serviceRequestRedoAssigned,
  serviceRequestRevisionRequested,
  adminServiceRequestFeedback,
  adminServiceWorkSubmitted,
  adminOnlineAdmissionCompleted,
  adminPaymentRecorded,
  sponsorshipSubmitted,
  adminSponsorshipSubmitted,
  sponsorshipPaymentReceived,
  adminSponsorshipPaymentReceived,
  paymentOverdue,
  instalmentDueSoon,
  paymentVoided,
  feeStructureUpdated,
  balanceCleared,
  enrollmentConfirmed,
  assessmentResult,
  courseCompleted,
  certificateIssued,
  transcript,
  liveSessionScheduled,
  liveSessionReminder,
  liveSessionStarted,
  liveSessionCancelled,
  newMaterialUploaded,
  assignmentDueSoon,
  submissionGraded,
  welcomeNewUser,
  passwordResetLink,
  passwordChanged,
  newDeviceLogin,
  accountDeactivated,
  customAnnouncement,
  feeStructureDocument,
  brochure,
  schoolNotice,
  scheduleChanged,
  careerActivation,
  careerWelcome,
  careerApplicationSubmitted,
  careerPaymentFailed,
  adminCareerApplicationSubmitted,
  careerApplicationStatusUpdated,
  careerOpportunityPublished,
  careerBidAwarded,
  adminCareerBidSubmitted,
  adminCareerProposalSubmitted,
  careerOpportunityCompleted,
  careerPayoutReleased,
  backupCompleted,
};
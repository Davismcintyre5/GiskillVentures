import { Router } from 'express';
import authenticate from '../../middleware/global/authenticate.js';
import { authLimiter } from '../../middleware/global/rateLimiter.js';
import requireCareerApplicant from '../../middleware/staff/requireCareerApplicant.js';
import uploadCareerCv from '../../middleware/global/careerCvUpload.js';
import { uploadServiceRequestFiles } from '../../middleware/global/serviceRequestFileUpload.js';
import {
  activateCareerApplicant,
  registerCareerApplicant,
  resendCareerActivation,
} from '../../controllers/career/authController.js';
import notificationsRoutes from '../school/notificationsRoutes.js';
import {
  getCareerProfile,
  updateCareerProfile,
  uploadCareerCv as saveCareerCv,
} from '../../controllers/career/profileController.js';
import {
  getCareerSettings,
  getCareerApplications,
  createCareerApplication,
  retryCareerApplicationPayment,
  verifyCareerApplicationPayment,
} from '../../controllers/career/applicationsController.js';
import {
  createCareerBid,
  getMyCareerPayouts,
  listCareerOpportunities,
  listMyCareerBids,
  updateMyCareerPayoutAccount,
  submitMyCareerBidWork,
} from '../../controllers/career/marketplaceController.js';
import {
  endCareerLiveSession,
  getCareerLiveSession,
  getCareerLiveSessionToken,
  scheduleCareerLiveSession,
  startCareerLiveSession,
} from '../../controllers/career/liveSessionsController.js';

const router = Router();

router.post('/register', authLimiter, registerCareerApplicant);
router.post('/activate', authLimiter, activateCareerApplicant);
router.post('/activation/resend', authLimiter, resendCareerActivation);
router.get('/settings', getCareerSettings);

router.use(authenticate, requireCareerApplicant);
router.use('/notifications', notificationsRoutes);
router.get('/profile', getCareerProfile);
router.patch('/profile', updateCareerProfile);
router.post('/profile/cv', uploadCareerCv, saveCareerCv);
router.get('/opportunities', listCareerOpportunities);
router.post('/opportunities/:requestId/bids', createCareerBid);
router.get('/bids', listMyCareerBids);
router.post('/bids/:bidId/submission', uploadServiceRequestFiles, submitMyCareerBidWork);
router.post('/live-sessions', scheduleCareerLiveSession);
router.get('/live-sessions/:id', getCareerLiveSession);
router.post('/live-sessions/:id/start', startCareerLiveSession);
router.post('/live-sessions/:id/end', endCareerLiveSession);
router.get('/live-sessions/:id/token', getCareerLiveSessionToken);
router.get('/payouts', getMyCareerPayouts);
router.put('/payouts/settlement', updateMyCareerPayoutAccount);
router.get('/applications', getCareerApplications);
router.post('/applications', createCareerApplication);
router.post('/applications/verify', verifyCareerApplicationPayment);
router.post('/applications/:requestId/retry', retryCareerApplicationPayment);

export default router;

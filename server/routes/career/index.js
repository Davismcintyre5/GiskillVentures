import { Router } from 'express';
import authenticate from '../../middleware/global/authenticate.js';
import { authLimiter } from '../../middleware/global/rateLimiter.js';
import requireCareerApplicant from '../../middleware/staff/requireCareerApplicant.js';
import uploadCareerCv from '../../middleware/global/careerCvUpload.js';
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
router.get('/applications', getCareerApplications);
router.post('/applications', createCareerApplication);
router.post('/applications/verify', verifyCareerApplicationPayment);
router.post('/applications/:requestId/retry', retryCareerApplicationPayment);

export default router;

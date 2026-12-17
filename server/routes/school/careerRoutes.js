import { Router } from 'express';
import {
  getCareerSettings,
  listCareerApplicants,
  listCareerRequests,
  updateCareerRequestStatus,
  updateCareerSettings,
} from '../../controllers/school/careerController.js';

const router = Router();

router.get('/settings', getCareerSettings);
router.patch('/settings', updateCareerSettings);
router.get('/applicants', listCareerApplicants);
router.get('/requests', listCareerRequests);
router.patch('/requests/:id/status', updateCareerRequestStatus);

export default router;

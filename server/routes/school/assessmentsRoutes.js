import { Router } from 'express';
import {
  getCourseProgress,
  listAssessments,
  recordAssessment,
} from '../../controllers/school/assessmentsController.js';

const router = Router();

router.get('/progress', getCourseProgress);
router.get('/', listAssessments);
router.post('/', recordAssessment);

export default router;
import { Router } from 'express';
import { listAssessments, recordAssessment } from '../../controllers/school/assessmentsController.js';

const router = Router();

router.get('/', listAssessments);
router.post('/', recordAssessment);

export default router;
import { Router } from 'express';
import { getTraineeBalance } from '../../controllers/school/feesController.js';

const router = Router();

router.get('/:traineeId/balance', getTraineeBalance);

export default router;
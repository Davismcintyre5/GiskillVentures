import { Router } from 'express';
import { getResults } from '../../controllers/trainee/resultsController.js';

const router = Router();

router.get('/', getResults);

export default router;
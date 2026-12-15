import { Router } from 'express';
import {
  getLiveSessionToken,
  getMySessions,
  getSessionDetails,
} from '../../controllers/trainee/liveSessionsController.js';

const router = Router();

router.get('/', getMySessions);
router.get('/:id/join', getLiveSessionToken);
router.get('/:id', getSessionDetails);

export default router;
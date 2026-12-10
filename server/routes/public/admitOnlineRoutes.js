import { Router } from 'express';
import { checkAdmissionStatus, initiateAdmitPayment } from '../../controllers/public/admitOnlineController.js';

const router = Router();

router.get('/:ref', checkAdmissionStatus);
router.post('/:ref/pay', initiateAdmitPayment);

export default router;
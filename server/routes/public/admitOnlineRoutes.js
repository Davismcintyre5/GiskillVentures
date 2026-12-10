import { Router } from 'express';
import {
  checkAdmissionStatus,
  downloadAdmissionLetterPdf,
  initiateAdmitPayment,
} from '../../controllers/public/admitOnlineController.js';

const router = Router();

router.get('/:ref', checkAdmissionStatus);
router.get('/:ref/admission-letter', downloadAdmissionLetterPdf);
router.post('/:ref/pay', initiateAdmitPayment);

export default router;
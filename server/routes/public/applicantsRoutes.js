import { Router } from 'express';
import { getOfferLetter, downloadOfferLetterPdf } from '../../controllers/public/applicantsController.js';

const router = Router();

router.get('/offer/:ref', getOfferLetter);
router.get('/offer/:ref/download', downloadOfferLetterPdf);

export default router;
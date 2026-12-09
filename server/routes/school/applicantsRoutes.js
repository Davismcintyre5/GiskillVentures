import { Router } from 'express';
import { 
  listApplicants, acceptApplicant, rejectApplicant, resendOfferLetter, admitApplicant, deleteApplicant 
} from '../../controllers/school/applicantsController.js';

const router = Router();

router.get('/', listApplicants);
router.post('/:id/accept', acceptApplicant);
router.post('/:id/reject', rejectApplicant);
router.post('/:id/resend', resendOfferLetter);
router.post('/:id/admit', admitApplicant);
router.delete('/:id', deleteApplicant);

export default router;
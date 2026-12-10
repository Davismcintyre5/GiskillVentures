import { Router } from 'express';
import { 
  listTrainees,
  getTrainee,
  downloadTraineeAdmissionLetter,
  createTrainee,
  updateTrainee,
  enrollTrainee,
  deleteTrainee,
} from '../../controllers/school/traineesController.js';

const router = Router();

router.get('/', listTrainees);
router.post('/', createTrainee);
router.get('/:id/admission-letter', downloadTraineeAdmissionLetter);
router.get('/:id', getTrainee);
router.patch('/:id', updateTrainee);
router.post('/:id/enroll', enrollTrainee);
router.delete('/:id', deleteTrainee);

export default router;
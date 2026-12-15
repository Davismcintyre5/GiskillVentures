import { Router } from 'express';
import uploadWorkFile from '../../middleware/global/workFileUpload.js';
import {
  getWork,
  getQuiz,
  downloadWorkFile,
  submitAssignment,
  submitQuiz,
} from '../../controllers/trainee/workController.js';

const router = Router();

router.get('/:courseId', getWork);
router.get('/:courseId/quizzes/:quizId', getQuiz);
router.get('/:courseId/download/:type/:itemId', downloadWorkFile);
router.post('/:courseId/assignments/:assignmentId/submit', uploadWorkFile, submitAssignment);
router.post('/:courseId/quizzes/:quizId/submit', submitQuiz);

export default router;

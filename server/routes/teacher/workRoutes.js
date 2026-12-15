import { Router } from 'express';
import uploadWorkFileMiddleware from '../../middleware/global/workFileUpload.js';
import {
  uploadWorkFile,
  listAssignments,
  createAssignment,
  listQuizzes,
  createQuiz,
  deleteAssignment,
  deleteQuiz,
  listSubmissions,
  downloadSubmissionFile,
  updateSubmission,
  listQuizAttempts,
  getAssignmentPerformance,
  getQuizPerformance,
} from '../../controllers/teacher/workController.js';

const router = Router();

router.post('/upload', uploadWorkFileMiddleware, uploadWorkFile);
router.get('/:courseId/assignments', listAssignments);
router.post('/:courseId/assignments', createAssignment);
router.get('/:courseId/quizzes', listQuizzes);
router.post('/:courseId/quizzes', createQuiz);
router.delete('/:courseId/assignments/:assignmentId', deleteAssignment);
router.delete('/:courseId/quizzes/:quizId', deleteQuiz);
router.get('/:courseId/assignments/:assignmentId/submissions', listSubmissions);
router.get('/:courseId/submissions/:submissionId/download', downloadSubmissionFile);
router.patch('/:courseId/submissions/:submissionId', updateSubmission);
router.get('/:courseId/quiz-attempts', listQuizAttempts);
router.get('/:courseId/assignments/:assignmentId/performance', getAssignmentPerformance);
router.get('/:courseId/quizzes/:quizId/performance', getQuizPerformance);

export default router;

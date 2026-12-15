import { Router } from 'express';
import requireModuleOwnership from '../../middleware/staff/requireModuleOwnership.js';
import requireLessonOwnership from '../../middleware/staff/requireLessonOwnership.js';
import { listLessons, createLesson, uploadFile, updateLesson } from '../../controllers/teacher/lessonsController.js';

const router = Router();

router.get('/:moduleId/lessons', requireModuleOwnership('moduleId'), listLessons);
router.post('/:moduleId/lessons', requireModuleOwnership('moduleId'), createLesson);
router.post('/upload', uploadFile);
router.patch('/:id', requireLessonOwnership('id'), updateLesson);

export default router;
import { Router } from 'express';
import { listLessons, createLesson, uploadFile, updateLesson } from '../../controllers/school/lessonsController.js';

const router = Router();

router.get('/:moduleId/lessons', listLessons);
router.post('/:moduleId/lessons', createLesson);
router.post('/upload', uploadFile);
router.patch('/:id', updateLesson);

export default router;
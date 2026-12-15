import { Router } from 'express';
import requireCourseOwnership from '../../middleware/staff/requireCourseOwnership.js';
import requireModuleOwnership from '../../middleware/staff/requireModuleOwnership.js';
import { listModules, createModule, updateModule, deleteModule } from '../../controllers/teacher/modulesController.js';

const router = Router();

router.get('/:courseId/modules', requireCourseOwnership('courseId'), listModules);
router.post('/:courseId/modules', requireCourseOwnership('courseId'), createModule);
router.patch('/:id', requireModuleOwnership('id'), updateModule);
router.delete('/:id', requireModuleOwnership('id'), deleteModule);

export default router;
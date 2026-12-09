import { Router } from 'express';
import { listModules, createModule, updateModule, deleteModule } from '../../controllers/school/modulesController.js';

const router = Router();

router.get('/:courseId/modules', listModules);
router.post('/:courseId/modules', createModule);
router.patch('/:id', updateModule);
router.delete('/:id', deleteModule);

export default router;
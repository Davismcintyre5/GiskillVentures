import { Router } from 'express';
import { listBackups, triggerBackup, uploadBackup, downloadBackup, emailBackup, deleteBackup } from '../../controllers/school/backupController.js';

const router = Router();

router.get('/', listBackups);
router.post('/', triggerBackup);
router.post('/upload', uploadBackup);
router.get('/:id/download', downloadBackup);
router.post('/:id/email', emailBackup);
router.delete('/:id', deleteBackup);

export default router;
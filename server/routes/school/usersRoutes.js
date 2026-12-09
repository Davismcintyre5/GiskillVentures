import { Router } from 'express';
import { listUsers, createUser } from '../../controllers/school/usersController.js';

const router = Router();

router.get('/', listUsers);
router.post('/', createUser);

export default router;
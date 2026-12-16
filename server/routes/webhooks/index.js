import { Router } from 'express';
import mpesaRoutes from './mpesaRoutes.js';
import livekitRoutes from './livekitRoutes.js';
import paystackRoutes from './paystackRoutes.js';

const router = Router();
router.use('/mpesa', mpesaRoutes);
router.use('/livekit', livekitRoutes);
router.use('/paystack', paystackRoutes);
export default router;
import { Router } from 'express';
import * as dashboardController from '../controllers/dashboardController';
import { requireAuth } from '../middleware/authMiddleware';
import { requireRole } from '../middleware/roleMiddleware';

const router = Router();

router.use(requireAuth);

router.get('/manager', requireRole('MANAGER'), dashboardController.getManagerDashboard);
router.get('/member', dashboardController.getMemberDashboard);

export default router;

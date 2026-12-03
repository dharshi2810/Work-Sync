import { Router } from 'express';
import * as reportController from '../controllers/reportController';
import { requireAuth } from '../middleware/authMiddleware';

const router = Router();

router.use(requireAuth);
router.get('/', reportController.getReports);

export default router;

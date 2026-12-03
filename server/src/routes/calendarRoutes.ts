import { Router } from 'express';
import * as calendarController from '../controllers/calendarController';
import { requireAuth } from '../middleware/authMiddleware';

const router = Router();

router.use(requireAuth);
router.get('/events', calendarController.getEvents);

export default router;

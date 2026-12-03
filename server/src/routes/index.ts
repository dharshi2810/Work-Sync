import { Router } from 'express';
import authRoutes from './authRoutes';
import calendarRoutes from './calendarRoutes';
import dashboardRoutes from './dashboardRoutes';
import notificationRoutes from './notificationRoutes';
import profileRoutes from './profileRoutes';
import projectRoutes from './projectRoutes';
import reportRoutes from './reportRoutes';
import taskRoutes from './taskRoutes';
import teamRoutes from './teamRoutes';

const router = Router();

router.use('/auth', authRoutes);
router.use('/dashboard', dashboardRoutes);
router.use('/projects', projectRoutes);
router.use('/tasks', taskRoutes);
router.use('/team', teamRoutes);
router.use('/reports', reportRoutes);
router.use('/calendar', calendarRoutes);
router.use('/profile', profileRoutes);
router.use('/notifications', notificationRoutes);

export default router;

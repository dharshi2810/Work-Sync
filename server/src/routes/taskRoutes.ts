import { Router } from 'express';
import * as taskController from '../controllers/taskController';
import { requireAuth } from '../middleware/authMiddleware';
import { requireRole } from '../middleware/roleMiddleware';
import { validateBody } from '../middleware/validateMiddleware';
import {
  assignTaskSchema,
  createSubtaskSchema,
  createTaskSchema,
  updateSubtaskSchema,
  updateTaskSchema,
  updateTaskStatusSchema,
} from '../validators/taskValidator';

const router = Router();

router.use(requireAuth);

router.get('/', taskController.getTasks);
router.get('/:id', taskController.getTask);
router.post('/', requireRole('MANAGER'), validateBody(createTaskSchema), taskController.createTask);
router.put('/:id', requireRole('MANAGER'), validateBody(updateTaskSchema), taskController.updateTask);
router.patch('/:id/status', validateBody(updateTaskStatusSchema), taskController.updateTaskStatus);
router.patch('/:id/assign', requireRole('MANAGER'), validateBody(assignTaskSchema), taskController.assignTask);
router.delete('/:id', requireRole('MANAGER'), taskController.deleteTask);

router.post(
  '/:id/subtasks',
  requireRole('MANAGER'),
  validateBody(createSubtaskSchema),
  taskController.addSubtask
);
router.patch(
  '/:id/subtasks/:subtaskId',
  validateBody(updateSubtaskSchema),
  taskController.updateSubtask
);
router.delete('/:id/subtasks/:subtaskId', requireRole('MANAGER'), taskController.deleteSubtask);

export default router;

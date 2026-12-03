import { Router } from 'express';
import * as projectController from '../controllers/projectController';
import { requireAuth } from '../middleware/authMiddleware';
import { requireRole } from '../middleware/roleMiddleware';
import { validateBody } from '../middleware/validateMiddleware';
import {
  addProjectMemberSchema,
  createProjectSchema,
  updateProjectSchema,
} from '../validators/projectValidator';

const router = Router();

router.use(requireAuth);

router.get('/', projectController.getProjects);
router.get('/:id', projectController.getProject);
router.post('/', requireRole('MANAGER'), validateBody(createProjectSchema), projectController.createProject);
router.put('/:id', requireRole('MANAGER'), validateBody(updateProjectSchema), projectController.updateProject);
router.delete('/:id', requireRole('MANAGER'), projectController.deleteProject);
router.post(
  '/:id/members',
  requireRole('MANAGER'),
  validateBody(addProjectMemberSchema),
  projectController.addMember
);
router.delete('/:id/members/:memberId', requireRole('MANAGER'), projectController.removeMember);

export default router;

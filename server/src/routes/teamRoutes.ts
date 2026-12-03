import { Router } from 'express';
import * as teamController from '../controllers/teamController';
import { requireAuth } from '../middleware/authMiddleware';
import { requireRole } from '../middleware/roleMiddleware';
import { validateBody } from '../middleware/validateMiddleware';
import { createTeamMemberSchema, updateTeamMemberSchema } from '../validators/teamValidator';

const router = Router();

router.use(requireAuth);

router.get('/', teamController.getTeam);
router.get('/:id', teamController.getMember);
router.post('/', requireRole('MANAGER'), validateBody(createTeamMemberSchema), teamController.createMember);
router.put('/:id', requireRole('MANAGER'), validateBody(updateTeamMemberSchema), teamController.updateMember);
router.delete('/:id', requireRole('MANAGER'), teamController.deleteMember);

export default router;

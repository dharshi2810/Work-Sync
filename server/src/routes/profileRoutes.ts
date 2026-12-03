import { Router } from 'express';
import * as profileController from '../controllers/profileController';
import { requireAuth } from '../middleware/authMiddleware';
import { validateBody } from '../middleware/validateMiddleware';
import { changePasswordSchema, updateProfileSchema } from '../validators/profileValidator';

const router = Router();

router.use(requireAuth);

router.get('/', profileController.getProfile);
router.put('/', validateBody(updateProfileSchema), profileController.updateProfile);
router.put('/password', validateBody(changePasswordSchema), profileController.updatePassword);

export default router;

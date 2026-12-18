import express from 'express';
import { changePassword } from '../controllers/authController.js';
import {
  getMyProfile,
  getProfileDirectoryEntry,
  updateMyProfile,
} from '../controllers/profileController.js';
import { authorize, protect } from '../middleware/authMiddleware.js';
import { ROLES } from '../config/roles.js';

const router = express.Router();

router.use(protect);
router.get('/me', getMyProfile);
router.put('/me', updateMyProfile);
router.put('/password', changePassword);
router.get(
  '/directory/:userId',
  authorize(ROLES.ADMIN, ROLES.HEAD, ROLES.PROPERTY_ADMIN, ROLES.CLERK, ROLES.STOREKEEPER),
  getProfileDirectoryEntry,
);

export default router;

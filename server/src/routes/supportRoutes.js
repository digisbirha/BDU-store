import express from 'express';
import { activateAccountFromRequest, createSupportRequest, getSupportRequests, updateSupportRequestStatus } from '../controllers/supportController.js';
import { authorize, protect, requirePermission } from '../middleware/authMiddleware.js';
import { ROLES } from '../config/roles.js';

const router = express.Router();

router.post('/', createSupportRequest);
router.get('/', protect, authorize(ROLES.ADMIN), requirePermission('user.manage'), getSupportRequests);
router.post('/:requestId/activate', protect, authorize(ROLES.ADMIN), requirePermission('user.manage'), activateAccountFromRequest);
router.patch('/:requestId/status', protect, authorize(ROLES.ADMIN), requirePermission('user.manage'), updateSupportRequestStatus);

export default router;
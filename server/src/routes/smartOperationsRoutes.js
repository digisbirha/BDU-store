import express from 'express';
import { protect, authorize, requireAnyPermission } from '../middleware/authMiddleware.js';
import { ROLES } from '../config/roles.js';
import { getSmartOperations } from '../controllers/smartOperationsController.js';

const router = express.Router();
router.get('/', protect, authorize(ROLES.ADMIN, ROLES.HEAD, ROLES.PROPERTY_ADMIN, ROLES.STOREKEEPER, ROLES.CLERK, ROLES.REQUESTER), requireAnyPermission('report.view', 'report.view_department', 'inventory.view'), getSmartOperations);
export default router;

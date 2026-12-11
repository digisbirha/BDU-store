import express from 'express';
import { getClerkDashboard, getDashboardStats, getHeadDepartmentDashboard, getPropertyAdminDashboard } from '../controllers/dashboardController.js';
import { protect, authorize, requirePermission } from '../middleware/authMiddleware.js';
import { ROLES } from '../config/roles.js';

const router = express.Router();

router.use(protect);
router.get('/stats', authorize(ROLES.ADMIN), requirePermission('report.view'), getDashboardStats);
router.get('/department', authorize(ROLES.HEAD), requirePermission('report.view_department'), getHeadDepartmentDashboard);
router.get('/clerk', authorize(ROLES.CLERK), requirePermission('transaction.record'), getClerkDashboard);
router.get('/property-admin', authorize(ROLES.PROPERTY_ADMIN), requirePermission('report.view'), getPropertyAdminDashboard);

export default router;
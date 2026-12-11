import express from 'express';
import { getStockStatus, getLowStockAlerts, getAuditLog, getDepartmentReport, getReportSummary } from '../controllers/reportController.js';
import { protect, authorize, requireAnyPermission, requirePermission } from '../middleware/authMiddleware.js';
import { ROLES } from '../config/roles.js';

const router = express.Router();

router.use(protect);

router.get('/stock-status', authorize(ROLES.STOREKEEPER, ROLES.PROPERTY_ADMIN, ROLES.ADMIN), requirePermission('inventory.view'), getStockStatus);
router.get('/low-stock-alerts', authorize(ROLES.STOREKEEPER, ROLES.PROPERTY_ADMIN, ROLES.ADMIN), requirePermission('inventory.view'), getLowStockAlerts);
router.get('/audit-log', authorize(ROLES.ADMIN), requirePermission('audit.view'), getAuditLog);
router.get('/department', authorize(ROLES.HEAD), requirePermission('report.view_department'), getDepartmentReport);
router.get('/summary', authorize(ROLES.ADMIN, ROLES.PROPERTY_ADMIN, ROLES.HEAD, ROLES.STOREKEEPER, ROLES.CLERK, ROLES.REQUESTER), requireAnyPermission('report.view', 'report.view_department', 'inventory.view', 'request.view_own'), getReportSummary);

export default router;

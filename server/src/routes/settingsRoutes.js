import express from 'express';
import { protect, authorize, requirePermission } from '../middleware/authMiddleware.js';
import { getSettings, getSystemInfo, updateSettings, sendTestEmail } from '../controllers/settingsController.js';
import { ROLES } from '../config/roles.js';

const router = express.Router();
router.use(protect, authorize(ROLES.ADMIN, ROLES.PROPERTY_ADMIN), requirePermission('settings.manage'));
router.get('/system-info', getSystemInfo);
router.get('/', getSettings);
router.patch('/:section', updateSettings);
router.post('/email/test', sendTestEmail);

export default router;

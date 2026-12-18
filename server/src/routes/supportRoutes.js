import express from 'express';
import {
  activateAccountFromRequest,
  createSupportRequest,
  createSupportTicket,
  getAdminSupportNotificationConfig,
  getPublicSupportNotificationConfig,
  getSupportRequests,
  testSupportNotificationChannel,
  updateSupportNotificationConfig,
  updateSupportRequestStatus,
  updateSupportTicketStatus,
} from '../controllers/supportController.js';
import { authorize, protect, requirePermission } from '../middleware/authMiddleware.js';
import { ROLES } from '../config/roles.js';
import { createRateLimiter } from '../middleware/rateLimitMiddleware.js';
import { testAfroMessageSms } from '../controllers/afroMessageController.js';

const router = express.Router();
const afroMessageTestLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 3,
  message: 'Too many SMS tests. Please wait before trying again.',
});

router.get('/config', getPublicSupportNotificationConfig);
router.get('/config/admin', protect, authorize(ROLES.ADMIN), requirePermission('settings.manage'), getAdminSupportNotificationConfig);
router.put('/config', protect, authorize(ROLES.ADMIN), requirePermission('settings.manage'), updateSupportNotificationConfig);
router.post('/config/test', protect, authorize(ROLES.ADMIN), requirePermission('settings.manage'), testSupportNotificationChannel);
router.post('/sms/test', protect, authorize(ROLES.ADMIN), requirePermission('settings.manage'), afroMessageTestLimiter, testAfroMessageSms);
router.post('/tickets', createSupportTicket);
router.patch('/tickets/:ticketId/status', protect, authorize(ROLES.ADMIN), requirePermission('user.manage'), updateSupportTicketStatus);
router.post('/', createSupportRequest);
router.get('/', protect, authorize(ROLES.ADMIN), requirePermission('user.manage'), getSupportRequests);
router.post('/:requestId/activate', protect, authorize(ROLES.ADMIN), requirePermission('user.manage'), activateAccountFromRequest);
router.patch('/:requestId/status', protect, authorize(ROLES.ADMIN), requirePermission('user.manage'), updateSupportRequestStatus);

export default router;
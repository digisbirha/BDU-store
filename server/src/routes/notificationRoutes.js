import express from 'express';
import { protect, authorize } from '../middleware/authMiddleware.js';
import { ROLES } from '../config/roles.js';
import { getNotifications, getUnreadCount, markNotificationRead, markAllNotificationsRead, archiveNotification } from '../controllers/notificationController.js';

const router = express.Router();
const notificationRoles = [ROLES.ADMIN, ROLES.REQUESTER, ROLES.HEAD, ROLES.PROPERTY_ADMIN, ROLES.STOREKEEPER, ROLES.CLERK];

router.use(protect, authorize(...notificationRoles));
router.get('/', getNotifications);
router.get('/unread-count', getUnreadCount);
router.patch('/read-all', markAllNotificationsRead);
router.patch('/:id/read', markNotificationRead);
router.delete('/:id', archiveNotification);

export default router;

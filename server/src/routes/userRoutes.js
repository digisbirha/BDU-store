import express from 'express';
import { getAllUsers, getUser, getUserActivity, resetUserPassword, createUser, bulkCreateUsers, getDepartmentUsers, getStorekeepers, updateUserRole, approveUser, rejectUser, updateUserStatus, deleteUser } from '../controllers/userController.js';
import { protect, requireAnyPermission, requirePermission } from '../middleware/authMiddleware.js';
import { roleMiddleware } from '../middleware/roleMiddleware.js';
import { ROLES } from '../config/roles.js';

const router = express.Router();

router.use(protect);
router.get('/department', roleMiddleware(ROLES.HEAD), requirePermission('user.view_department'), getDepartmentUsers);
router.get('/storekeepers', requireAnyPermission('request.assign', 'inventory.issue'), getStorekeepers);
router.get('/directory', roleMiddleware(ROLES.ADMIN, ROLES.CLERK), getAllUsers);
router.use(roleMiddleware(ROLES.ADMIN), requirePermission('user.manage'));

router.get('/', getAllUsers);
router.post('/', createUser);
router.post('/bulk', bulkCreateUsers);
router.get('/:userId', getUser);
router.get('/:userId/activity', getUserActivity);
router.post('/:userId/approve', approveUser);
router.post('/:userId/reject', rejectUser);
router.patch('/:userId/status', updateUserStatus);
router.patch('/:userId/role', requireAnyPermission('role.manage', 'permission.manage'), updateUserRole);
router.patch('/:userId/password', resetUserPassword);
router.delete('/:userId', deleteUser);

export default router;

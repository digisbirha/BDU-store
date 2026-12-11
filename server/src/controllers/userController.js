import User from '../models/User.js';
import bcryptjs from 'bcryptjs';
import { PERMISSIONS, ROLES, ROLE_PERMISSIONS } from '../config/roles.js';
import AuditLog from '../models/AuditLog.js';
import { notifyWorkflowNotification } from '../../socket.js';
import { DEPARTMENTS } from '../../../shared/departments.js';
import { USER_STATUSES } from '../constants/statuses.js';

export const getAllUsers = async (req, res, next) => {
  try {
    const { search = '', role, status, department } = req.query;
    const page = Math.max(Number(req.query.page) || 1, 1);
    const limit = Math.min(Math.max(Number(req.query.limit) || 10, 1), 100);
    const filter = {};
    if (search.trim()) {
      const escapedSearch = search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      filter.$or = [
        { name: new RegExp(escapedSearch, 'i') },
        { email: new RegExp(escapedSearch, 'i') },
        { employeeId: new RegExp(escapedSearch, 'i') },
        { department: new RegExp(escapedSearch, 'i') },
      ];
    }
    if (Object.values(ROLES).includes(role)) filter.role = role;
    if (Object.values(USER_STATUSES).includes(status)) filter.status = status;
    if (DEPARTMENTS.includes(department)) filter.department = department;
    const [users, total, summary] = await Promise.all([
      User.find(filter).select('-password').sort({ name: 1 }).skip((page - 1) * limit).limit(limit).lean(),
      User.countDocuments(filter),
      User.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
    ]);
    const summaryByStatus = Object.fromEntries(summary.map((entry) => [entry._id, entry.count]));
    if (Object.keys(req.query).length === 0) return res.json(users);
    res.json({ success: true, data: users, pagination: { page, limit, total, pages: Math.ceil(total / limit) }, summary: { total: await User.countDocuments(), active: summaryByStatus.active || 0, pending: summaryByStatus.pending || 0, suspended: summaryByStatus.suspended || 0 } });
  } catch (err) {
    next(err);
  }
};

export const getUser = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.userId).select('-password').lean();
    if (!user) return res.status(404).json({ success: false, message: 'User not found.' });
    res.json({ success: true, data: user });
  } catch (err) {
    next(err);
  }
};

export const getUserActivity = async (req, res, next) => {
  try {
    const user = await User.exists({ _id: req.params.userId });
    if (!user) return res.status(404).json({ success: false, message: 'User not found.' });
    const page = Math.max(Number(req.query.page) || 1, 1);
    const limit = Math.min(Math.max(Number(req.query.limit) || 15, 1), 100);
    const filter = { entity: 'User', entityId: req.params.userId };
    const [logs, total] = await Promise.all([
      AuditLog.find(filter).populate('actor', 'name email role').sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).lean(),
      AuditLog.countDocuments(filter),
    ]);
    res.json({ success: true, data: logs, pagination: { page, limit, total, pages: Math.ceil(total / limit) } });
  } catch (err) {
    next(err);
  }
};

export const resetUserPassword = async (req, res, next) => {
  try {
    const { newPassword } = req.body;
    if (!newPassword || newPassword.length < 8) return res.status(400).json({ success: false, message: 'A new password of at least 8 characters is required.' });
    const user = await User.findById(req.params.userId).select('+password');
    if (!user) return res.status(404).json({ success: false, message: 'User not found.' });
    user.password = await bcryptjs.hash(newPassword, 12);
    user.passwordChangedAt = new Date();
    user.sessionVersion = (user.sessionVersion || 0) + 1;
    await user.save();
    await AuditLog.create({ actor: req.user._id, actorRole: req.user.role, actorDepartment: req.user.department, action: 'user.password_reset', entity: 'User', entityId: user._id, description: 'Administrator reset the user password.' });
    res.json({ success: true, message: 'Password reset successfully.' });
  } catch (err) {
    next(err);
  }
};

export const createUser = async (req, res, next) => {
  try {
    const { name, email, password, role, department, employeeId } = req.body;
    const normalizedEmail = email?.trim().toLowerCase();
    if (!name?.trim() || !normalizedEmail || !password || password.length < 8 || !employeeId?.trim() || !department?.trim() || !Object.values(ROLES).includes(role)) {
      return res.status(400).json({ message: 'Name, email, employee ID, password (at least 8 characters), role, and department are required.' });
    }
    const normalizedDepartment = department.trim();
    if (!DEPARTMENTS.includes(normalizedDepartment)) return res.status(400).json({ message: `Select a valid department. '${normalizedDepartment}' is not in the department list.` });
    if (await User.exists({ email: normalizedEmail })) return res.status(409).json({ message: 'An account with that email already exists.' });
    if (employeeId && await User.exists({ employeeId: employeeId.trim() })) return res.status(409).json({ message: 'An account with that employee ID already exists.' });
    if (role === ROLES.HEAD && await User.exists({ role: ROLES.HEAD, department: normalizedDepartment, isActive: true })) {
      return res.status(409).json({ message: 'An active Head is already assigned to that department. Choose another department or assign this employee a different role.' });
    }
    const permissions = ROLE_PERMISSIONS[role] || [];
    const user = await User.create({ name: name.trim(), email: normalizedEmail, password: await bcryptjs.hash(password, 12), role, requestedRole: role, department: normalizedDepartment, employeeId: employeeId?.trim() || undefined, permissions, status: USER_STATUSES.ACTIVE, isActive: true, approvedBy: req.user._id, approvedAt: new Date() });
    await AuditLog.create({ actor: req.user._id, actorRole: req.user.role, actorDepartment: req.user.department, action: 'user.create', entity: 'User', entityId: user._id, newValue: { name: user.name, email: user.email, role: user.role, department: user.department, employeeId: user.employeeId } });
    const result = user.toObject();
    delete result.password;
    return res.status(201).json({ success: true, data: result });
  } catch (err) {
    if (err.code === 11000) {
      const duplicateField = Object.keys(err.keyPattern || {})[0] || 'account field';
      if (err.keyPattern?.role && err.keyPattern?.department) {
        return res.status(409).json({ message: 'An active Head is already assigned to that department. Choose another department or assign this employee a different role.' });
      }
      return res.status(409).json({ message: `An account with that ${duplicateField} already exists.` });
    }
    if (err.name === 'ValidationError') {
      return res.status(400).json({ message: Object.values(err.errors).map((validationError) => validationError.message).join(' ') });
    }
    return next(err);
  }
};

export const getDepartmentUsers = async (req, res, next) => {
  try {
    if (!req.user.department) return res.status(400).json({ message: 'Head account has no department assigned.' });
    const users = await User.find({ department: req.user.department }).select('-password').sort({ name: 1 });
    res.json(users);
  } catch (err) {
    next(err);
  }
};

export const getStorekeepers = async (req, res, next) => {
  try {
    const users = await User.find({ role: ROLES.STOREKEEPER, status: USER_STATUSES.ACTIVE, isActive: true })
      .select('name email employeeId department')
      .sort({ name: 1 });
    res.json({ success: true, data: users });
  } catch (err) {
    next(err);
  }
};

export const updateUserRole = async (req, res, next) => {
  try {
    const { name, email, employeeId, role, department, isActive, permissions } = req.body;
    const userId = req.params.userId;
    const normalizedEmail = email?.trim().toLowerCase();
    const normalizedEmployeeId = employeeId?.trim();
    if (!Object.values(ROLES).includes(role)) return res.status(400).json({ message: 'A valid canonical role is required.' });

    const existingUser = await User.findById(userId).select('role department isActive status sessionVersion');
    if (!existingUser) return res.status(404).json({ message: 'User not found.' });
    if (normalizedEmail && await User.exists({ _id: { $ne: userId }, email: normalizedEmail })) return res.status(409).json({ message: 'An account with that email already exists.' });
    if (normalizedEmployeeId && await User.exists({ _id: { $ne: userId }, employeeId: normalizedEmployeeId })) return res.status(409).json({ message: 'An account with that employee ID already exists.' });
    if (existingUser.role === ROLES.ADMIN && role !== ROLES.ADMIN && existingUser.isActive && await User.countDocuments({ role: ROLES.ADMIN, isActive: true }) <= 1) return res.status(400).json({ message: 'The last active administrator cannot be demoted.' });
    if (role === ROLES.HEAD && !(department || existingUser.department)) return res.status(400).json({ message: 'A Head must have a department.' });
    if (role === ROLES.HEAD && (isActive !== false) && await User.exists({ _id: { $ne: userId }, role: ROLES.HEAD, department: department || existingUser.department, isActive: true })) return res.status(409).json({ message: 'An active Head is already assigned to this department.' });
    const defaultPermissions = ROLE_PERMISSIONS[role] || [];
    const assignedPermissions = Array.isArray(permissions) ? [...new Set(permissions)].filter((permission) => defaultPermissions.includes(permission) && PERMISSIONS.includes(permission)) : defaultPermissions;
    const updates = { role, permissions: assignedPermissions, status: existingUser.status === USER_STATUSES.PENDING ? USER_STATUSES.PENDING : isActive === false ? USER_STATUSES.SUSPENDED : USER_STATUSES.ACTIVE, isActive: existingUser.status === USER_STATUSES.PENDING ? false : isActive !== false, sessionVersion: (existingUser.sessionVersion || 0) + 1 };
    if (department !== undefined) updates.department = department || null;
    if (name?.trim()) updates.name = name.trim();
    if (normalizedEmail) updates.email = normalizedEmail;
    if (normalizedEmployeeId) updates.employeeId = normalizedEmployeeId;
    const user = await User.findByIdAndUpdate(
      userId,
      updates,
      { returnDocument: 'after', runValidators: true }
    ).select('-password');

    await AuditLog.create({ actor: req.user._id, actorRole: req.user.role, actorDepartment: req.user.department, action: 'user.update_access', entity: 'User', entityId: user._id, previousValue: { role: existingUser.role, department: existingUser.department, isActive: existingUser.isActive }, newValue: { role: user.role, department: user.department, permissions: user.permissions, status: user.status } });
    notifyWorkflowNotification({ type: 'user_access_changed', message: 'Your BDU Smart Store access profile has been updated.', userId: user._id });

    res.json(user);
  } catch (err) {
    next(err);
  }
};

export const approveUser = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.userId);
    if (!user) return res.status(404).json({ message: 'User not found.' });
    if (user.status !== USER_STATUSES.PENDING) return res.status(409).json({ message: 'Only pending employees can be approved.' });
    const role = req.body.role || user.requestedRole || ROLES.REQUESTER;
    const department = req.body.department || user.department;
    if (!Object.values(ROLES).includes(role)) return res.status(400).json({ message: 'Invalid canonical role.' });
    if (!department || !DEPARTMENTS.includes(department)) return res.status(400).json({ message: 'An approved user must have a canonical department.' });
    const previousValue = { status: user.status, role: user.role, department: user.department, permissions: user.permissions };
    user.role = role;
    user.department = department;
    user.sessionVersion = (user.sessionVersion || 0) + 1;
    const defaultPermissions = ROLE_PERMISSIONS[role] || [];
    user.permissions = Array.isArray(req.body.permissions) ? [...new Set(req.body.permissions)].filter((permission) => defaultPermissions.includes(permission) && PERMISSIONS.includes(permission)) : defaultPermissions;
    user.status = USER_STATUSES.ACTIVE;
    user.isActive = true;
    user.approvedBy = req.user._id;
    user.approvedAt = new Date();
    user.rejectedBy = undefined;
    user.rejectedAt = undefined;
    user.rejectionReason = undefined;
    await user.save();
    await AuditLog.create({ actor: req.user._id, actorRole: req.user.role, actorDepartment: req.user.department, action: 'user.approve', entity: 'User', entityId: user._id, previousValue, newValue: { status: user.status, role: user.role, department: user.department, permissions: user.permissions } });
    notifyWorkflowNotification({ type: 'account_approved', message: 'Your BDU Smart Store account has been approved.', userId: user._id });
    res.json({ success: true, data: user.toObject({ transform: (_doc, result) => { delete result.password; return result; } }) });
  } catch (err) {
    if (err.code === 11000 && req.body.role === ROLES.HEAD) return res.status(409).json({ message: 'An active Head is already assigned to this department.' });
    next(err);
  }
};

export const rejectUser = async (req, res, next) => {
  try {
    const reason = req.body.reason?.trim();
    if (!reason) return res.status(400).json({ message: 'A rejection reason is required.' });
    const user = await User.findById(req.params.userId);
    if (!user) return res.status(404).json({ message: 'User not found.' });
    if (user.status !== USER_STATUSES.PENDING) return res.status(409).json({ message: 'Only pending employees can be rejected.' });
    const previousValue = { status: user.status };
    user.status = USER_STATUSES.REJECTED;
    user.isActive = false;
    user.sessionVersion = (user.sessionVersion || 0) + 1;
    user.rejectedBy = req.user._id;
    user.rejectedAt = new Date();
    user.rejectionReason = reason;
    await user.save();
    await AuditLog.create({ actor: req.user._id, actorRole: req.user.role, actorDepartment: req.user.department, action: 'user.reject', entity: 'User', entityId: user._id, previousValue, newValue: { status: user.status, rejectionReason: reason } });
    notifyWorkflowNotification({ type: 'account_rejected', message: 'Your BDU Smart Store account has been rejected.', userId: user._id });
    res.json({ success: true, data: { id: user._id, status: user.status, rejectionReason: user.rejectionReason } });
  } catch (err) { next(err); }
};

export const updateUserStatus = async (req, res, next) => {
  try {
    const status = req.body.status;
    if (![USER_STATUSES.ACTIVE, USER_STATUSES.SUSPENDED].includes(status)) return res.status(400).json({ message: 'Status must be active or suspended.' });
    const user = await User.findById(req.params.userId).select('role status isActive department sessionVersion');
    if (!user) return res.status(404).json({ message: 'User not found.' });
    if (user.status === USER_STATUSES.PENDING && status === USER_STATUSES.ACTIVE) return res.status(409).json({ message: 'Pending employees must be approved with a role and department before activation.' });
    if (user._id.toString() === req.user._id.toString()) return res.status(400).json({ message: 'You cannot change your own account status.' });
    if (user.role === ROLES.ADMIN && status === USER_STATUSES.SUSPENDED && user.isActive && await User.countDocuments({ role: ROLES.ADMIN, isActive: true }) <= 1) return res.status(400).json({ message: 'The last active administrator cannot be suspended.' });
    const previousValue = { status: user.status, isActive: user.isActive };
    user.status = status;
    user.isActive = status === USER_STATUSES.ACTIVE;
    user.sessionVersion = (user.sessionVersion || 0) + 1;
    await user.save();
    await AuditLog.create({ actor: req.user._id, actorRole: req.user.role, actorDepartment: req.user.department, action: `user.${status}`, entity: 'User', entityId: user._id, previousValue, newValue: { status: user.status, isActive: user.isActive } });
    notifyWorkflowNotification({ type: `account_${status}`, message: `Your BDU Smart Store account is now ${status}.`, userId: user._id });
    res.json({ success: true, data: { id: user._id, status: user.status, isActive: user.isActive } });
  } catch (err) { next(err); }
};

export const deleteUser = async (req, res, next) => {
  try {
    const { userId } = req.params;
    if (req.user._id.toString() === userId) return res.status(400).json({ message: 'You cannot deactivate your own administrator account.' });
    const target = await User.findById(userId).select('role isActive');
    if (!target) return res.status(404).json({ message: 'User not found.' });
    if (target.role === ROLES.ADMIN && target.isActive && await User.countDocuments({ role: ROLES.ADMIN, isActive: true }) <= 1) return res.status(400).json({ message: 'The last active administrator cannot be deactivated.' });

    await User.findByIdAndUpdate(userId, { isActive: false });
    await AuditLog.create({ actor: req.user._id, actorRole: req.user.role, actorDepartment: req.user.department, action: 'user.deactivate', entity: 'User', entityId: target._id, previousValue: { isActive: target.isActive }, newValue: { isActive: false } });

    res.json({ message: 'User deactivated' });
  } catch (err) {
    next(err);
  }
};

export default { getAllUsers, getUser, getUserActivity, resetUserPassword, getDepartmentUsers, getStorekeepers, updateUserRole, approveUser, rejectUser, updateUserStatus, deleteUser };

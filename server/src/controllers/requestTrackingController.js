import MaterialRequest from '../models/MaterialRequest.js';
import User from '../models/User.js';
import { getEffectivePermissions, ROLES } from '../config/roles.js';
import { DEPARTMENTS } from '../../../shared/departments.js';
import { ALL_REQUEST_STATUSES, REQUEST_STATUSES, REQUEST_WORKFLOW_STATUSES } from '../constants/statuses.js';

const present = { $exists: true, $ne: null };
const pendingStatuses = [
  REQUEST_STATUSES.DRAFT,
  REQUEST_STATUSES.PENDING_CLERK_VERIFICATION,
  REQUEST_STATUSES.RETURNED_FOR_CORRECTION,
  REQUEST_STATUSES.PENDING_HEAD_APPROVAL,
  REQUEST_STATUSES.PENDING_PROPERTY_AUTHORIZATION,
  REQUEST_WORKFLOW_STATUSES.PENDING_HEAD_APPROVAL,
  REQUEST_WORKFLOW_STATUSES.PENDING_PROPERTY_ADMIN_AUTHORIZATION,
  REQUEST_WORKFLOW_STATUSES.PENDING_CLERK_PRINTING,
  REQUEST_WORKFLOW_STATUSES.PENDING_STOREKEEPER_PROCESSING,
];
const approvedStatuses = [
  REQUEST_STATUSES.HEAD_APPROVED,
  REQUEST_STATUSES.AUTHORIZED,
  REQUEST_STATUSES.ASSIGNED,
  REQUEST_STATUSES.READY_FOR_ISSUE,
  REQUEST_STATUSES.ISSUED,
  REQUEST_STATUSES.TRANSACTION_RECORDED,
  REQUEST_WORKFLOW_STATUSES.PENDING_PROPERTY_ADMIN_AUTHORIZATION,
  REQUEST_WORKFLOW_STATUSES.PENDING_CLERK_PRINTING,
  REQUEST_WORKFLOW_STATUSES.PENDING_STOREKEEPER_PROCESSING,
  REQUEST_WORKFLOW_STATUSES.FULLY_ISSUED,
];
const rejectedStatuses = [
  REQUEST_STATUSES.HEAD_REJECTED,
  REQUEST_WORKFLOW_STATUSES.REJECTED_BY_HEAD,
  REQUEST_WORKFLOW_STATUSES.REJECTED_BY_PROPERTY_ADMIN,
];
const partialStatuses = [REQUEST_STATUSES.PARTIALLY_ISSUED, REQUEST_WORKFLOW_STATUSES.PARTIALLY_ISSUED];
const completedStatuses = [REQUEST_STATUSES.COMPLETED, REQUEST_WORKFLOW_STATUSES.COMPLETED];
const propertyAdminStatuses = [
  REQUEST_STATUSES.HEAD_APPROVED,
  REQUEST_STATUSES.PENDING_PROPERTY_AUTHORIZATION,
  REQUEST_STATUSES.AUTHORIZED,
  REQUEST_STATUSES.ASSIGNED,
  REQUEST_STATUSES.READY_FOR_ISSUE,
  REQUEST_STATUSES.PARTIALLY_ISSUED,
  REQUEST_STATUSES.ISSUED,
  REQUEST_STATUSES.TRANSACTION_RECORDED,
  REQUEST_STATUSES.COMPLETED,
  REQUEST_WORKFLOW_STATUSES.PENDING_PROPERTY_ADMIN_AUTHORIZATION,
  REQUEST_WORKFLOW_STATUSES.REJECTED_BY_PROPERTY_ADMIN,
  REQUEST_WORKFLOW_STATUSES.PENDING_CLERK_PRINTING,
  REQUEST_WORKFLOW_STATUSES.PENDING_STOREKEEPER_PROCESSING,
  REQUEST_WORKFLOW_STATUSES.PARTIALLY_ISSUED,
  REQUEST_WORKFLOW_STATUSES.FULLY_ISSUED,
  REQUEST_WORKFLOW_STATUSES.COMPLETED,
];

const rolePermission = {
  [ROLES.ADMIN]: 'request.view',
  [ROLES.REQUESTER]: 'request.view_own',
  [ROLES.HEAD]: 'request.view_department',
  [ROLES.PROPERTY_ADMIN]: 'request.view',
  [ROLES.CLERK]: 'request.view_assigned',
  [ROLES.STOREKEEPER]: 'request.view_assigned',
};

const roleScope = (user) => {
  switch (user.role) {
    case ROLES.REQUESTER:
      return { requester: user._id };
    case ROLES.HEAD:
      return user.department ? { department: user.department, responsibleHead: user._id } : null;
    case ROLES.PROPERTY_ADMIN:
      return {
        $or: [
          { headApprovedBy: present },
          { authorizedBy: present },
          { approvalTrail: { $elemMatch: { role: ROLES.PROPERTY_ADMIN } } },
          { status: { $in: propertyAdminStatuses } },
        ],
      };
    case ROLES.CLERK:
      return { authorizedBy: present };
    case ROLES.STOREKEEPER:
      return { assignedStorekeeper: user._id, clerkConfirmedAt: present };
    case ROLES.ADMIN:
      return {};
    default:
      return null;
  }
};

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const parseDateBoundary = (value, isEnd) => {
  if (!value) return null;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const date = new Date(`${value}T${isEnd ? '23:59:59.999' : '00:00:00.000'}Z`);
  return Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value ? null : date;
};

const populatedRequestQuery = (filter, includeRequesterAccess = false) => MaterialRequest.find(filter)
  .populate('requester', includeRequesterAccess
    ? 'name email employeeId department role permissions status isActive'
    : 'name email employeeId department')
  .populate('responsibleHead', 'name email employeeId')
  .populate('headApprovedBy', 'name role employeeId')
  .populate('authorizedBy', 'name role employeeId')
  .populate('clerkConfirmedBy', 'name role employeeId')
  .populate('assignedStorekeeper', 'name role employeeId')
  .populate('approvalTrail.approver', 'name role employeeId')
  .populate('logs.performedBy', 'name role employeeId')
  .populate('issuanceHistory.recordedBy', 'name role employeeId')
  .populate({ path: 'items', populate: { path: 'item', select: 'name code unit materialType' } });

export const getRequestTracking = async (req, res, next) => {
  try {
    const requiredPermission = rolePermission[req.user.role];
    if (!requiredPermission || !getEffectivePermissions(req.user).includes(requiredPermission)) {
      return res.status(403).json({ success: false, message: 'Your account does not have permission to view material request tracking.' });
    }
    const baseScope = roleScope(req.user);
    if (!baseScope) {
      return res.status(403).json({ success: false, message: 'Your role or department is not authorized to view material request tracking.' });
    }

    const page = Math.max(Number.parseInt(req.query.page, 10) || 1, 1);
    const limit = Math.min(Math.max(Number.parseInt(req.query.limit, 10) || 10, 1), 100);
    const filters = [baseScope];
    const requestNumber = req.query.requestNumber?.trim();
    const requesterName = req.query.requester?.trim();
    const department = req.query.department?.trim();
    const status = req.query.status?.trim();
    const from = req.query.from?.trim();
    const to = req.query.to?.trim();

    if (requestNumber) filters.push({ requestCode: { $regex: escapeRegex(requestNumber), $options: 'i' } });
    if (requesterName) {
      const requesters = await User.find({
        $or: [
          { name: { $regex: escapeRegex(requesterName), $options: 'i' } },
          { email: { $regex: escapeRegex(requesterName), $options: 'i' } },
          { employeeId: { $regex: escapeRegex(requesterName), $options: 'i' } },
        ],
      }).select('_id').lean();
      filters.push({ requester: { $in: requesters.map(({ _id }) => _id) } });
    }
    if (department) {
      if (!DEPARTMENTS.includes(department)) return res.status(400).json({ success: false, message: 'Choose a valid department filter.' });
      filters.push({ department });
    }
    if (status) {
      if (!ALL_REQUEST_STATUSES.includes(status)) return res.status(400).json({ success: false, message: 'Choose a valid request status filter.' });
      filters.push({ status });
    }
    if (from || to) {
      const start = from ? parseDateBoundary(from, false) : null;
      const end = to ? parseDateBoundary(to, true) : null;
      if ((from && !start) || (to && !end)) return res.status(400).json({ success: false, message: 'Enter valid dates using YYYY-MM-DD.' });
      if (start && end && start > end) return res.status(400).json({ success: false, message: 'The start date must be on or before the end date.' });
      filters.push({ requestDate: { ...(start ? { $gte: start } : {}), ...(end ? { $lte: end } : {}) } });
    }

    const filter = filters.length === 1 ? baseScope : { $and: filters };
    const [total, statisticsRows, requests, departments, activityRequests] = await Promise.all([
      MaterialRequest.countDocuments(filter),
      MaterialRequest.aggregate([
        { $match: baseScope },
        {
          $group: {
            _id: null,
            totalRequests: { $sum: 1 },
            pendingRequests: { $sum: { $cond: [{ $in: ['$status', pendingStatuses] }, 1, 0] } },
            approvedRequests: { $sum: { $cond: [{ $in: ['$status', approvedStatuses] }, 1, 0] } },
            rejectedRequests: { $sum: { $cond: [{ $in: ['$status', rejectedStatuses] }, 1, 0] } },
            partiallyIssuedRequests: { $sum: { $cond: [{ $in: ['$status', partialStatuses] }, 1, 0] } },
            completedRequests: { $sum: { $cond: [{ $in: ['$status', completedStatuses] }, 1, 0] } },
          },
        },
      ]),
      populatedRequestQuery(filter, req.user.role === ROLES.ADMIN).sort({ requestDate: -1, createdAt: -1 }).skip((page - 1) * limit).limit(limit),
      MaterialRequest.distinct('department', baseScope),
      populatedRequestQuery(baseScope, req.user.role === ROLES.ADMIN).select('requestCode status requester department logs updatedAt').sort({ updatedAt: -1 }).limit(12),
    ]);

    const recentActivities = activityRequests
      .flatMap((request) => (request.logs || []).map((log) => ({
        requestId: request._id,
        requestCode: request.requestCode,
        requestStatus: request.status,
        requester: request.requester,
        department: request.department,
        action: log.action,
        actor: log.performedBy,
        comments: log.comments || '',
        timestamp: log.timestamp || request.updatedAt,
      })))
      .sort((left, right) => new Date(right.timestamp) - new Date(left.timestamp))
      .slice(0, 10);

    res.json({
      success: true,
      data: {
        requests,
        statistics: statisticsRows[0] || {
          totalRequests: 0,
          pendingRequests: 0,
          approvedRequests: 0,
          rejectedRequests: 0,
          partiallyIssuedRequests: 0,
          completedRequests: 0,
        },
        recentActivities,
        departments: departments.filter((value) => DEPARTMENTS.includes(value)).sort(),
        pagination: { page, limit, total, pages: Math.ceil(total / limit) },
      },
    });
  } catch (error) {
    next(error);
  }
};

import User from '../models/User.js';
import MaterialRequest from '../models/MaterialRequest.js';
import Inventory from '../models/Inventory.js';
import StockTransaction from '../models/StockTransaction.js';
import Document from '../models/Document.js';
import AuditLog from '../models/AuditLog.js';
import Notification from '../models/Notification.js';
import { REQUEST_STATUSES, REQUEST_WORKFLOW_STATUSES } from '../utils/workflow.js';

const requestStatuses = [REQUEST_STATUSES.PENDING_HEAD_APPROVAL, REQUEST_STATUSES.HEAD_APPROVED, REQUEST_STATUSES.AUTHORIZED, REQUEST_STATUSES.ASSIGNED, REQUEST_STATUSES.READY_FOR_ISSUE, REQUEST_STATUSES.PARTIALLY_ISSUED, REQUEST_STATUSES.ISSUED, REQUEST_STATUSES.TRANSACTION_RECORDED, REQUEST_STATUSES.COMPLETED, REQUEST_STATUSES.HEAD_REJECTED, ...Object.values(REQUEST_WORKFLOW_STATUSES)];

export const getDashboardStats = async (req, res, next) => {
  try {
    const [userCount, itemCount, requestCount, lowStockCount, pendingApproval, roleBreakdown, requestTrend, recentRequests, recentTransactions, lowStockItems, unreadNotifications] = await Promise.all([
      User.countDocuments(),
      Inventory.countDocuments(),
      MaterialRequest.countDocuments({ status: { $in: requestStatuses } }),
      Inventory.countDocuments({ $expr: { $lte: ['$quantityOnHand', '$reorderLevel'] } }),
      MaterialRequest.countDocuments({ status: { $in: [REQUEST_STATUSES.PENDING_HEAD_APPROVAL, REQUEST_STATUSES.HEAD_APPROVED, REQUEST_WORKFLOW_STATUSES.PENDING_HEAD_APPROVAL, REQUEST_WORKFLOW_STATUSES.PENDING_PROPERTY_ADMIN_AUTHORIZATION] } }),
      User.aggregate([{ $group: { _id: '$role', count: { $sum: 1 } } }, { $sort: { count: -1 } }]),
      MaterialRequest.aggregate([
        { $match: { requestDate: { $gte: new Date(new Date().getFullYear(), new Date().getMonth() - 5, 1) } } },
        { $group: { _id: { year: { $year: '$requestDate' }, month: { $month: '$requestDate' } }, count: { $sum: 1 } } },
        { $sort: { '_id.year': 1, '_id.month': 1 } },
      ]),
      MaterialRequest.find().populate('requester', 'name role').sort({ requestDate: -1 }).limit(6).lean(),
      StockTransaction.find().populate('item', 'name itemCode').populate('performedBy', 'name').sort({ transactionDate: -1 }).limit(6).lean(),
      Inventory.find({ $expr: { $lte: ['$quantityOnHand', '$reorderLevel'] } }).populate('item', 'name code').sort({ quantityOnHand: 1 }).limit(6).lean(),
      Notification.countDocuments({ recipient: req.user._id, archivedAt: null, read: false }),
    ]);

    const attention = [];
    if (lowStockCount) attention.push(`${lowStockCount} inventory ${lowStockCount === 1 ? 'item is' : 'items are'} at or below reorder level.`);
    if (pendingApproval) attention.push(`${pendingApproval} material ${pendingApproval === 1 ? 'request needs' : 'requests need'} approval review.`);
    if (!attention.length) attention.push('Core workflow queues are clear. Keep monitoring new requests and stock movement.');

    res.json({
      success: true,
      data: {
        totals: { users: userCount, items: itemCount, requests: requestCount, lowStock: lowStockCount, pendingApproval, unreadNotifications },
        roleBreakdown: roleBreakdown.map(({ _id, count }) => ({ role: _id, count })),
        requestTrend,
        recentRequests,
        recentTransactions,
        lowStockItems,
        smartBrief: attention,
        generatedAt: new Date().toISOString(),
      },
    });
  } catch (error) {
    next(error);
  }
};

export const getHeadDepartmentDashboard = async (req, res, next) => {
  try {
    if (req.user.role !== 'head' || !req.user.department) {
      return res.status(403).json({ success: false, message: 'Only a department head may access the departmental dashboard.' });
    }

    const department = req.user.department;
    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);
    const startOfMonth = new Date(startOfDay.getFullYear(), startOfDay.getMonth(), 1);

    const [pendingReview, approved, rejected, totalRequests, recentRequests, employeeCount, lowStockCount, transactions, documents, activity] = await Promise.all([
      MaterialRequest.countDocuments({ department, responsibleHead: req.user._id, status: { $in: [REQUEST_STATUSES.PENDING_HEAD_APPROVAL, REQUEST_STATUSES.HEAD_APPROVED, REQUEST_WORKFLOW_STATUSES.PENDING_HEAD_APPROVAL] } }),
      MaterialRequest.countDocuments({ department, responsibleHead: req.user._id, status: { $in: [REQUEST_STATUSES.HEAD_APPROVED, REQUEST_STATUSES.AUTHORIZED, REQUEST_STATUSES.ASSIGNED, REQUEST_STATUSES.READY_FOR_ISSUE, REQUEST_STATUSES.PARTIALLY_ISSUED, REQUEST_STATUSES.ISSUED, REQUEST_STATUSES.TRANSACTION_RECORDED, REQUEST_STATUSES.COMPLETED, REQUEST_WORKFLOW_STATUSES.PENDING_PROPERTY_ADMIN_AUTHORIZATION, REQUEST_WORKFLOW_STATUSES.PENDING_CLERK_PRINTING, REQUEST_WORKFLOW_STATUSES.PENDING_STOREKEEPER_PROCESSING, REQUEST_WORKFLOW_STATUSES.PARTIALLY_ISSUED, REQUEST_WORKFLOW_STATUSES.FULLY_ISSUED, REQUEST_WORKFLOW_STATUSES.COMPLETED] } }),
      MaterialRequest.countDocuments({ department, responsibleHead: req.user._id, status: { $in: [REQUEST_STATUSES.HEAD_REJECTED, REQUEST_STATUSES.CANCELLED, REQUEST_WORKFLOW_STATUSES.REJECTED_BY_HEAD, REQUEST_WORKFLOW_STATUSES.REJECTED_BY_PROPERTY_ADMIN] } }),
      MaterialRequest.countDocuments({ department, responsibleHead: req.user._id }),
      MaterialRequest.find({ department, responsibleHead: req.user._id }).populate('requester', 'name role department').sort({ requestDate: -1 }).limit(6).lean(),
      User.countDocuments({ department }),
      Inventory.countDocuments({ $expr: { $lte: ['$quantityOnHand', '$reorderLevel'] } }),
      StockTransaction.countDocuments({ department, transactionDate: { $gte: startOfMonth }, transactionType: 'ISSUE' }),
      Document.countDocuments({ metadata: { $exists: true, $ne: null }, createdAt: { $gte: startOfMonth } }),
      AuditLog.find({ actorDepartment: department }).populate('actor', 'name role').sort({ createdAt: -1 }).limit(10).lean(),
    ]);

    res.json({
      success: true,
      data: {
        generatedAt: new Date().toISOString(),
        department,
        totals: {
          totalRequests,
          pendingReview,
          approved,
          rejected,
          employeeCount,
          lowStockCount,
          transactions,
          documents,
          todayRequests: await MaterialRequest.countDocuments({ department, responsibleHead: req.user._id, requestDate: { $gte: startOfDay } }),
        },
        recentRequests,
        recentActivity: activity,
      },
    });
  } catch (error) {
    next(error);
  }
};

export const getClerkDashboard = async (req, res, next) => {
  try {
    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);
    const startOfMonth = new Date(startOfDay.getFullYear(), startOfDay.getMonth(), 1);
    const startOfWeek = new Date(startOfDay);
    startOfWeek.setDate(startOfDay.getDate() - 6);
    startOfWeek.setHours(0, 0, 0, 0);
    const requestFilter = { status: { $in: [REQUEST_STATUSES.ISSUED, REQUEST_STATUSES.PARTIALLY_ISSUED, REQUEST_STATUSES.TRANSACTION_RECORDED, REQUEST_STATUSES.COMPLETED, REQUEST_WORKFLOW_STATUSES.PARTIALLY_ISSUED, REQUEST_WORKFLOW_STATUSES.FULLY_ISSUED, REQUEST_WORKFLOW_STATUSES.COMPLETED] } };
    const [totalRequests, pendingVerification, awaitingHeadApproval, approved, rejected, completed, queue, todayRequests, monthRequests, transactions, documents, recentTransactions, recentActivity, recentRequests, lowStockItems, transactionTrend, requestTrend, activeStorekeepers] = await Promise.all([
      MaterialRequest.countDocuments(),
      MaterialRequest.countDocuments({ status: { $in: [REQUEST_STATUSES.PENDING_CLERK_VERIFICATION, REQUEST_STATUSES.RETURNED_FOR_CORRECTION, REQUEST_WORKFLOW_STATUSES.PENDING_CLERK_PRINTING] } }),
      MaterialRequest.countDocuments({ status: { $in: [REQUEST_STATUSES.PENDING_HEAD_APPROVAL, REQUEST_WORKFLOW_STATUSES.PENDING_HEAD_APPROVAL] } }),
      MaterialRequest.countDocuments({ status: { $in: [REQUEST_STATUSES.HEAD_APPROVED, REQUEST_STATUSES.AUTHORIZED, REQUEST_STATUSES.ASSIGNED, REQUEST_STATUSES.READY_FOR_ISSUE, REQUEST_STATUSES.PARTIALLY_ISSUED, REQUEST_STATUSES.ISSUED, REQUEST_STATUSES.TRANSACTION_RECORDED, REQUEST_WORKFLOW_STATUSES.PENDING_PROPERTY_ADMIN_AUTHORIZATION, REQUEST_WORKFLOW_STATUSES.PENDING_CLERK_PRINTING, REQUEST_WORKFLOW_STATUSES.PENDING_STOREKEEPER_PROCESSING, REQUEST_WORKFLOW_STATUSES.PARTIALLY_ISSUED, REQUEST_WORKFLOW_STATUSES.FULLY_ISSUED] } }),
      MaterialRequest.countDocuments({ status: { $in: [REQUEST_STATUSES.HEAD_REJECTED, REQUEST_WORKFLOW_STATUSES.REJECTED_BY_HEAD, REQUEST_WORKFLOW_STATUSES.REJECTED_BY_PROPERTY_ADMIN] } }),
      MaterialRequest.countDocuments({ status: { $in: [REQUEST_STATUSES.COMPLETED, REQUEST_WORKFLOW_STATUSES.COMPLETED] } }),
      MaterialRequest.countDocuments({ status: { $in: [REQUEST_STATUSES.PENDING_CLERK_VERIFICATION, REQUEST_STATUSES.RETURNED_FOR_CORRECTION, REQUEST_STATUSES.AUTHORIZED, REQUEST_STATUSES.ASSIGNED, REQUEST_STATUSES.READY_FOR_ISSUE, REQUEST_STATUSES.PARTIALLY_ISSUED, REQUEST_STATUSES.ISSUED, REQUEST_STATUSES.TRANSACTION_RECORDED, REQUEST_WORKFLOW_STATUSES.PENDING_CLERK_PRINTING, REQUEST_WORKFLOW_STATUSES.PENDING_STOREKEEPER_PROCESSING, REQUEST_WORKFLOW_STATUSES.PARTIALLY_ISSUED] } }),
      MaterialRequest.countDocuments({ requestDate: { $gte: startOfDay } }),
      MaterialRequest.countDocuments({ requestDate: { $gte: startOfMonth } }),
      StockTransaction.countDocuments({ transactionDate: { $gte: startOfMonth }, transactionType: { $in: ['ISSUE', 'out'] } }),
      Document.countDocuments({ uploadDate: { $gte: startOfMonth } }),
      StockTransaction.find({ transactionType: { $in: ['ISSUE', 'out'] } }).populate('item', 'name code').populate('issuedTo', 'name').sort({ transactionDate: -1 }).limit(8).lean(),
      AuditLog.find().populate('actor', 'name role').sort({ createdAt: -1 }).limit(10).lean(),
      MaterialRequest.find().populate('requester', 'name department').populate('assignedStorekeeper', 'name').sort({ requestDate: -1 }).limit(8).lean(),
      Inventory.find({ $expr: { $lte: ['$quantityOnHand', '$reorderLevel'] } }).populate('item', 'name code').sort({ quantityOnHand: 1 }).limit(8).lean(),
      StockTransaction.aggregate([
        { $match: { transactionType: { $in: ['ISSUE', 'out'] }, transactionDate: { $gte: startOfWeek } } },
        { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$transactionDate' } }, quantity: { $sum: '$quantity' }, transactions: { $sum: 1 } } },
        { $sort: { _id: 1 } },
      ]),
      MaterialRequest.aggregate([
        { $match: { requestDate: { $gte: startOfWeek } } },
        { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$requestDate' } }, count: { $sum: 1 } } },
        { $sort: { _id: 1 } },
      ]),
      User.countDocuments({ role: 'storekeeper', status: 'active' }),
    ]);

    const trend = [];
    for (let offset = 6; offset >= 0; offset -= 1) {
      const date = new Date(startOfDay);
      date.setDate(startOfDay.getDate() - offset);
      const key = date.toISOString().slice(0, 10);
      const transaction = transactionTrend.find((entry) => entry._id === key);
      const request = requestTrend.find((entry) => entry._id === key);
      trend.push({
        date: key,
        label: date.toLocaleDateString(undefined, { weekday: 'short' }),
        issuedQuantity: transaction?.quantity || 0,
        transactions: transaction?.transactions || 0,
        requests: request?.count || 0,
      });
    }

    const smartBrief = [];
    if (pendingVerification > 0) smartBrief.push(`${pendingVerification} material request${pendingVerification === 1 ? '' : 's'} need clerk verification or printing.`);
    if (lowStockItems.length > 0) smartBrief.push(`${lowStockItems.length} low-stock item${lowStockItems.length === 1 ? '' : 's'} need attention before issuance.`);
    if (todayRequests > 0) smartBrief.push(`${todayRequests} new request${todayRequests === 1 ? '' : 's'} arrived today.`);
    if (!smartBrief.length) smartBrief.push('All visible workflow queues are clear.');

    res.json({
      success: true,
      data: {
        generatedAt: new Date().toISOString(),
        totals: { totalRequests, pendingVerification, awaitingHeadApproval, approved, rejected, completed, queue, todayRequests, monthRequests, transactions, documents, lowStock: lowStockItems.length, activeStorekeepers, notifications: await Notification.countDocuments({ recipient: req.user._id, archivedAt: null, read: false }) },
        recentTransactions,
        recentActivity,
        recentRequests,
        lowStockItems,
        trend,
        smartBrief,
        workflow: await MaterialRequest.aggregate([{ $match: requestFilter }, { $group: { _id: '$status', count: { $sum: 1 } } }]),
      },
    });
  } catch (error) {
    next(error);
  }
};

export const getPropertyAdminDashboard = async (req, res, next) => {
  try {
    const [approved, authorized, assigned, inventoryItems, lowStock, unreadNotifications, recentRequests] = await Promise.all([
      MaterialRequest.countDocuments({ status: { $in: [REQUEST_STATUSES.HEAD_APPROVED, REQUEST_STATUSES.AUTHORIZED, REQUEST_STATUSES.ASSIGNED, REQUEST_STATUSES.READY_FOR_ISSUE, REQUEST_STATUSES.PARTIALLY_ISSUED, REQUEST_STATUSES.ISSUED, REQUEST_STATUSES.TRANSACTION_RECORDED, REQUEST_STATUSES.COMPLETED, REQUEST_WORKFLOW_STATUSES.PENDING_PROPERTY_ADMIN_AUTHORIZATION, REQUEST_WORKFLOW_STATUSES.PENDING_CLERK_PRINTING, REQUEST_WORKFLOW_STATUSES.PENDING_STOREKEEPER_PROCESSING, REQUEST_WORKFLOW_STATUSES.PARTIALLY_ISSUED, REQUEST_WORKFLOW_STATUSES.FULLY_ISSUED, REQUEST_WORKFLOW_STATUSES.COMPLETED] } }),
      MaterialRequest.countDocuments({ status: { $in: [REQUEST_STATUSES.AUTHORIZED, REQUEST_STATUSES.ASSIGNED, REQUEST_STATUSES.READY_FOR_ISSUE, REQUEST_STATUSES.PARTIALLY_ISSUED, REQUEST_WORKFLOW_STATUSES.PENDING_CLERK_PRINTING, REQUEST_WORKFLOW_STATUSES.PENDING_STOREKEEPER_PROCESSING, REQUEST_WORKFLOW_STATUSES.PARTIALLY_ISSUED] } }),
      MaterialRequest.countDocuments({ status: { $in: [REQUEST_STATUSES.ASSIGNED, REQUEST_STATUSES.READY_FOR_ISSUE, REQUEST_STATUSES.PARTIALLY_ISSUED, REQUEST_WORKFLOW_STATUSES.PENDING_STOREKEEPER_PROCESSING, REQUEST_WORKFLOW_STATUSES.PARTIALLY_ISSUED] } }),
      Inventory.countDocuments(),
      Inventory.countDocuments({ $expr: { $lte: ['$quantityOnHand', '$reorderLevel'] } }),
      Notification.countDocuments({ recipient: req.user._id, archivedAt: null, read: false }),
      MaterialRequest.find().populate('requester', 'name department').sort({ requestDate: -1 }).limit(8).lean(),
    ]);
    res.json({ success: true, data: { generatedAt: new Date().toISOString(), totals: { approved, authorized, assigned, inventoryItems, lowStock, unreadNotifications }, recentRequests } });
  } catch (error) { next(error); }
};

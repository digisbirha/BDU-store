import MaterialRequest from '../models/MaterialRequest.js';
import Inventory from '../models/Inventory.js';
import StockTransaction from '../models/StockTransaction.js';
import Asset from '../models/Asset.js';
import LostAssetCase from '../models/LostAssetCase.js';
import RequestItem from '../models/RequestItem.js';
import Document from '../models/Document.js';
import { ROLES } from '../config/roles.js';
import { LOST_ASSET_STATUSES, REQUEST_STATUSES } from '../constants/statuses.js';

const activeRequestStatuses = [
  REQUEST_STATUSES.PENDING_CLERK_VERIFICATION,
  REQUEST_STATUSES.RETURNED_FOR_CORRECTION,
  REQUEST_STATUSES.PENDING_HEAD_APPROVAL,
  REQUEST_STATUSES.HEAD_APPROVED,
  REQUEST_STATUSES.PENDING_PROPERTY_AUTHORIZATION,
  REQUEST_STATUSES.AUTHORIZED,
  REQUEST_STATUSES.ASSIGNED,
  REQUEST_STATUSES.READY_FOR_ISSUE,
  REQUEST_STATUSES.PARTIALLY_ISSUED,
];
const approvalStatuses = [REQUEST_STATUSES.PENDING_HEAD_APPROVAL, REQUEST_STATUSES.PENDING_PROPERTY_AUTHORIZATION];
const unresolvedLostStatuses = Object.values(LOST_ASSET_STATUSES).filter((status) => ![LOST_ASSET_STATUSES.RESOLVED, LOST_ASSET_STATUSES.CLOSED].includes(status));

const scopeFor = (user) => {
  if (user.role === ROLES.REQUESTER) return { requester: user._id };
  if (user.role === ROLES.HEAD) return { department: user.department };
  if (user.role === ROLES.STOREKEEPER) return { assignedStorekeeper: user._id };
  if (user.role === ROLES.CLERK) return { status: { $in: activeRequestStatuses } };
  return {};
};

const uniqueIds = (values) => [...new Set(values.filter(Boolean).map((value) => value.toString()))];

export const buildSmartOperationsData = async (user) => {
    const now = new Date();
    const agingCutoff = new Date(now.getTime() - 48 * 60 * 60 * 1000);
    if (user.role === ROLES.HEAD && !user.department) throw Object.assign(new Error('Head account has no authorized department.'), { statusCode: 403 });
    const requestScope = scopeFor(user);
    const requestFilter = user.role === ROLES.REQUESTER
      ? requestScope
      : { ...requestScope, status: { $in: activeRequestStatuses } };
    const transactionFilter = user.role === ROLES.HEAD
      ? { department: user.department }
      : user.role === ROLES.REQUESTER ? { issuedTo: user._id } : {};
    const assetFilter = user.role === ROLES.REQUESTER
      ? { assignedTo: user._id, status: 'assigned' }
      : user.role === ROLES.HEAD ? { department: user.department } : {};
    const lostCaseFilter = user.role === ROLES.HEAD
      ? { department: user.department, status: { $in: unresolvedLostStatuses } }
      : user.role === ROLES.REQUESTER ? { assignedEmployee: user._id, status: { $in: unresolvedLostStatuses } } : { status: { $in: unresolvedLostStatuses } };
    const [inventory, requests, recentTransactions, assignedAssets, lostCases, demand] = await Promise.all([
      Inventory.find({ $expr: { $lte: ['$quantityOnHand', '$reorderLevel'] } }).populate('item', 'name code').sort({ quantityOnHand: 1 }).limit(50).lean(),
      MaterialRequest.find(requestFilter).populate('requester', 'name department').sort({ requestDate: user.role === ROLES.REQUESTER ? -1 : 1 }).limit(100).lean(),
      StockTransaction.find(transactionFilter).populate('item', 'name code').sort({ transactionDate: -1 }).limit(500).lean(),
      Asset.find(assetFilter).populate('item', 'name code').populate('request', 'requestCode requiredDate requestDate').populate('assignedTo', 'name department').sort({ assignedAt: 1 }).limit(100).lean(),
      LostAssetCase.find(lostCaseFilter).populate('asset', 'assetTag').populate('assignedEmployee', 'name department').sort({ reportedAt: 1 }).limit(100).lean(),
      RequestItem.aggregate([
        { $lookup: { from: 'materialrequests', localField: 'request', foreignField: '_id', as: 'request' } },
        { $unwind: '$request' },
        { $match: { 'request.requestDate': { $gte: new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000) }, ...(user.role === ROLES.HEAD ? { 'request.department': user.department } : {}), ...(user.role === ROLES.REQUESTER ? { 'request.requester': user._id } : {}), ...(user.role === ROLES.STOREKEEPER ? { 'request.assignedStorekeeper': user._id } : {}) } },
        { $lookup: { from: 'items', localField: 'item', foreignField: '_id', as: 'item' } },
        { $unwind: '$item' },
        { $group: { _id: { item: '$item._id', name: '$item.name', department: '$request.department' }, quantity: { $sum: '$requestedQuantity' }, requests: { $sum: 1 } } },
        { $sort: { quantity: -1 } },
      ]),
    ]);

    const activeRequests = requests.filter((request) => activeRequestStatuses.includes(request.status));
    const requestsAwaitingApproval = user.role === ROLES.REQUESTER
      ? requests.filter((request) => [REQUEST_STATUSES.PENDING_HEAD_APPROVAL, REQUEST_STATUSES.PENDING_PROPERTY_AUTHORIZATION].includes(request.status))
      : [];
    const roleApprovalStatuses = user.role === ROLES.REQUESTER ? [] : user.role === ROLES.HEAD
      ? [REQUEST_STATUSES.PENDING_HEAD_APPROVAL]
      : user.role === ROLES.PROPERTY_ADMIN ? [REQUEST_STATUSES.PENDING_PROPERTY_AUTHORIZATION] : approvalStatuses;
    const pendingApprovals = requests.filter((request) => roleApprovalStatuses.includes(request.status));
    const delayedWorkflows = activeRequests.filter((request) => new Date(request.requestDate) <= agingCutoff);
    const overdueRequests = activeRequests.filter((request) => request.requiredDate && new Date(request.requiredDate) < now);
    const overdueAssets = assignedAssets.filter((asset) => asset.request?.requiredDate && new Date(asset.request.requiredDate) < now);
    const unresolvedLostAssets = lostCases.filter((lossCase) => unresolvedLostStatuses.includes(lossCase.status));
    const issueTransactions = recentTransactions.filter((transaction) => transaction.transactionType === 'ISSUE' && transaction._id);
    const documentedTransactionIds = new Set((await Document.distinct('reference', { referenceModel: 'StockTransaction', 'metadata.type': 'issue_slip', reference: { $in: issueTransactions.map((transaction) => transaction._id) } })).map((id) => id.toString()));
    const transactionsNeedingDocumentation = issueTransactions
      .filter((transaction) => !documentedTransactionIds.has(transaction._id.toString()))
      .map((transaction) => ({ transactionNumber: transaction.transactionNumber || transaction.documentNumber, item: transaction.item?.name, transactionDate: transaction.transactionDate }));
    const recommendations = inventory.map((stock) => ({
      item: stock.item?.name || 'Unnamed item',
      itemCode: stock.item?.code || null,
      currentStock: stock.quantityOnHand,
      reorderLevel: stock.reorderLevel,
      recommendedOrder: Math.max(stock.reorderQuantity || stock.reorderLevel * 2, stock.reorderLevel - stock.quantityOnHand),
      severity: stock.quantityOnHand === 0 ? 'critical' : stock.quantityOnHand <= stock.reorderLevel / 2 ? 'high' : 'watch',
    }));
    const usage = recentTransactions.reduce((summary, transaction) => {
      const itemName = transaction.item?.name || 'Unknown item';
      const quantity = Math.abs(Number(transaction.quantity) || 0);
      summary[itemName] = (summary[itemName] || 0) + quantity;
      return summary;
    }, {});
    const fastestMovingItem = Object.entries(usage).sort(([, left], [, right]) => right - left)[0] || null;
    const departmentTotals = Object.entries(recentTransactions.reduce((summary, transaction) => {
      if (transaction.department) summary[transaction.department] = (summary[transaction.department] || 0) + Math.abs(Number(transaction.quantity) || 0);
      return summary;
    }, {}));
    const averageDepartmentUsage = departmentTotals.length ? departmentTotals.reduce((total, [, quantity]) => total + quantity, 0) / departmentTotals.length : 0;
    const unusualDepartmentConsumption = departmentTotals
      .filter(([, quantity]) => departmentTotals.length > 1 && averageDepartmentUsage > 0 && quantity > averageDepartmentUsage * 1.5)
      .map(([department, quantity]) => ({ department, quantity, averageQuantity: Math.round(averageDepartmentUsage) }));
    const attentionIds = uniqueIds([
      ...inventory.filter((item) => item.quantityOnHand <= item.reorderLevel).map((item) => item._id),
      ...pendingApprovals.map((request) => request._id),
      ...delayedWorkflows.map((request) => request._id),
      ...overdueRequests.map((request) => request._id),
      ...overdueAssets.map((asset) => asset._id),
      ...unresolvedLostAssets.map((lossCase) => lossCase._id),
      ...transactionsNeedingDocumentation.map((transaction) => transaction.transactionNumber),
    ]);
    const requesterRequestCounts = user.role === ROLES.REQUESTER ? {
      total: requests.length,
      active: activeRequests.length,
      awaitingApproval: requestsAwaitingApproval.length,
      completed: requests.filter((request) => request.status === REQUEST_STATUSES.COMPLETED).length,
      cancelled: requests.filter((request) => request.status === REQUEST_STATUSES.CANCELLED).length,
      rejected: requests.filter((request) => request.status === REQUEST_STATUSES.HEAD_REJECTED).length,
      returnedForCorrection: requests.filter((request) => request.status === REQUEST_STATUSES.RETURNED_FOR_CORRECTION).length,
    } : null;
    const insights = user.role === ROLES.REQUESTER
      ? [
        `You have ${activeRequests.length} active request${activeRequests.length === 1 ? '' : 's'}.`,
        `${requesterRequestCounts.awaitingApproval} of your requests are waiting for approval.`,
        `${requesterRequestCounts.returnedForCorrection} of your requests are returned for correction.`,
        `${requesterRequestCounts.completed} of your requests are completed.`,
      ]
      : [
        attentionIds.length ? `${attentionIds.length} operational signal${attentionIds.length === 1 ? '' : 's'} require your attention.` : 'No operational signals require attention.',
        inventory.length ? `${inventory[0].item?.name || 'An item'} is below its reorder level.` : 'Inventory is above configured reorder levels.',
        pendingApprovals.length ? `${pendingApprovals.length} request${pendingApprovals.length === 1 ? '' : 's'} require approval review.` : 'Approval queues are clear.',
        overdueAssets.length ? `${overdueAssets.length} asset${overdueAssets.length === 1 ? ' is' : 's are'} overdue for return.` : 'No assigned asset has passed its recorded required date.',
        unresolvedLostAssets.length ? `${unresolvedLostAssets.length} lost asset case${unresolvedLostAssets.length === 1 ? ' is' : 's are'} unresolved.` : 'No unresolved lost asset cases are recorded.',
        unusualDepartmentConsumption.length ? `${unusualDepartmentConsumption[0].department} consumption is above the recent department average.` : 'No unusual department consumption is detected from recorded transactions.',
        demand.length ? `${demand[0]._id.name} is the most frequently requested material in the last 90 days.` : 'More request history is needed for material demand insight.',
      ];

    return {
        role: user.role,
        generatedAt: now.toISOString(),
        attention: { total: attentionIds.length, lowStock: inventory.length, criticalStock: inventory.filter((item) => item.quantityOnHand === 0 || item.quantityOnHand <= item.reorderLevel / 2).length, pendingApprovals: pendingApprovals.length, pendingRequests: activeRequests.length, overdueRequests: overdueRequests.length, delayedWorkflows: delayedWorkflows.length, overdueAssets: overdueAssets.length, unresolvedLostAssets: unresolvedLostAssets.length, transactionsNeedingDocumentation: transactionsNeedingDocumentation.length, unusualDepartmentConsumption: unusualDepartmentConsumption.length, outOfStock: inventory.filter((item) => item.quantityOnHand === 0).length },
        requestCounts: requesterRequestCounts,
        requestHistory: user.role === ROLES.REQUESTER ? requests.slice(0, 10).map((request) => ({ requestCode: request.requestCode, status: request.status, requestDate: request.requestDate })) : [],
        requestsAwaitingApproval: requestsAwaitingApproval.slice(0, 10).map((request) => ({ requestCode: request.requestCode, status: request.status })),
        overdueRequests: overdueRequests.slice(0, 6).map((request) => ({ requestCode: request.requestCode, requester: request.requester?.name, department: request.department, requestDate: request.requestDate, requiredDate: request.requiredDate })),
        pendingApprovalRequests: pendingApprovals.slice(0, 10).map((request) => ({ requestCode: request.requestCode, status: request.status, department: request.department, requestDate: request.requestDate })),
        activeRequests: activeRequests.slice(0, 10).map((request) => ({ requestCode: request.requestCode, status: request.status, department: request.department, requestDate: request.requestDate })),
        delayedWorkflows: delayedWorkflows.slice(0, 6).map((request) => ({ requestCode: request.requestCode, status: request.status, department: request.department, requestDate: request.requestDate })),
        overdueAssets: overdueAssets.slice(0, 6).map((asset) => ({ assetTag: asset.assetTag, item: asset.item?.name, assignedTo: asset.assignedTo?.name, requiredDate: asset.request?.requiredDate })),
        unresolvedLostAssets: unresolvedLostAssets.slice(0, 6).map((lossCase) => ({ assetTag: lossCase.assetTag, status: lossCase.status, department: lossCase.department, reportedAt: lossCase.reportedAt })),
        transactionsNeedingDocumentation: transactionsNeedingDocumentation.slice(0, 10),
        reorderRecommendations: recommendations,
        frequentMaterials: demand.slice(0, 5).map((entry) => ({ item: entry._id.name, quantity: entry.quantity, requests: entry.requests, department: entry._id.department })),
        unusualDepartmentConsumption,
        fastestMovingItem: fastestMovingItem ? { item: fastestMovingItem[0], quantity: fastestMovingItem[1] } : null,
        insights,
    };
};

export const getSmartOperations = async (req, res, next) => {
  try {
    res.json({ success: true, data: await buildSmartOperationsData(req.user) });
  } catch (error) {
    next(error);
  }
};

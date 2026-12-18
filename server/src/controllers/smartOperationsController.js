import MaterialRequest from '../models/MaterialRequest.js';
import Inventory from '../models/Inventory.js';
import StockTransaction from '../models/StockTransaction.js';
import Asset from '../models/Asset.js';
import LostAssetCase from '../models/LostAssetCase.js';
import RequestItem from '../models/RequestItem.js';
import Document from '../models/Document.js';
import { getEffectivePermissions, ROLES } from '../config/roles.js';
import { LOST_ASSET_STATUSES, REQUEST_STATUSES, REQUEST_WORKFLOW_STATUSES } from '../constants/statuses.js';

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
  REQUEST_WORKFLOW_STATUSES.PENDING_HEAD_APPROVAL,
  REQUEST_WORKFLOW_STATUSES.PENDING_PROPERTY_ADMIN_AUTHORIZATION,
  REQUEST_WORKFLOW_STATUSES.PENDING_CLERK_PRINTING,
  REQUEST_WORKFLOW_STATUSES.PENDING_STOREKEEPER_PROCESSING,
  REQUEST_WORKFLOW_STATUSES.PARTIALLY_ISSUED,
  REQUEST_WORKFLOW_STATUSES.FULLY_ISSUED,
];
const approvalStatuses = [REQUEST_STATUSES.PENDING_HEAD_APPROVAL, REQUEST_STATUSES.PENDING_PROPERTY_AUTHORIZATION, REQUEST_WORKFLOW_STATUSES.PENDING_HEAD_APPROVAL, REQUEST_WORKFLOW_STATUSES.PENDING_PROPERTY_ADMIN_AUTHORIZATION];
const unresolvedLostStatuses = Object.values(LOST_ASSET_STATUSES).filter((status) => ![LOST_ASSET_STATUSES.RESOLVED, LOST_ASSET_STATUSES.CLOSED].includes(status));

const departmentFor = (user) => user.department?.trim() || user.actorProfile?.managedDepartment?.trim() || '';
const noRecords = { _id: null };

export const getAssistantDataScopes = (user, { requestIds = [], assetIds = [] } = {}) => {
  const department = departmentFor(user);
  const departmentScope = department ? { department } : noRecords;
  const requestIdScope = requestIds.length ? { referenceModel: 'MaterialRequest', reference: { $in: requestIds } } : noRecords;
  const assetIdScope = assetIds.length ? { asset: { $in: assetIds } } : noRecords;

  return {
    requests: user.role === ROLES.REQUESTER
      ? { requester: user._id }
      : user.role === ROLES.HEAD || user.role === ROLES.CLERK
        ? departmentScope
        : user.role === ROLES.STOREKEEPER
          ? { assignedStorekeeper: user._id }
          : {},
    transactions: user.role === ROLES.REQUESTER
      ? { issuedTo: user._id }
      : user.role === ROLES.HEAD || user.role === ROLES.CLERK
        ? departmentScope
        : user.role === ROLES.STOREKEEPER
          ? requestIdScope
          : {},
    assets: user.role === ROLES.REQUESTER
      ? { assignedTo: user._id, status: 'assigned' }
      : user.role === ROLES.HEAD || user.role === ROLES.CLERK
        ? departmentScope
        : user.role === ROLES.STOREKEEPER
          ? (requestIds.length ? { request: { $in: requestIds } } : noRecords)
          : {},
    lostCases: user.role === ROLES.REQUESTER
      ? { assignedEmployee: user._id, status: { $in: unresolvedLostStatuses } }
      : user.role === ROLES.HEAD || user.role === ROLES.CLERK
        ? { ...departmentScope, status: { $in: unresolvedLostStatuses } }
        : user.role === ROLES.STOREKEEPER
          ? { ...assetIdScope, status: { $in: unresolvedLostStatuses } }
          : { status: { $in: unresolvedLostStatuses } },
    demand: user.role === ROLES.HEAD || user.role === ROLES.CLERK
      ? (department ? { 'request.department': department } : { 'request._id': null })
      : user.role === ROLES.REQUESTER
        ? { 'request.requester': user._id }
        : user.role === ROLES.STOREKEEPER
          ? { 'request.assignedStorekeeper': user._id }
          : {},
  };
};

const uniqueIds = (values) => [...new Set(values.filter(Boolean).map((value) => value.toString()))];

export const buildSmartOperationsData = async (user) => {
    const now = new Date();
    const agingCutoff = new Date(now.getTime() - 48 * 60 * 60 * 1000);
    if (user.role === ROLES.HEAD && !departmentFor(user)) throw Object.assign(new Error('Head account has no authorized department.'), { statusCode: 403 });
    const scopes = getAssistantDataScopes(user);
    const requestFilter = user.role === ROLES.REQUESTER
      ? scopes.requests
      : { ...scopes.requests, status: { $in: activeRequestStatuses } };
    const canSearchAllStock = getEffectivePermissions(user).includes('inventory.view');
    const [inventory, requests, demand, searchableInventory] = await Promise.all([
      Inventory.find({ $expr: { $lte: ['$quantityOnHand', '$reorderLevel'] } }).populate('item', 'name code').sort({ quantityOnHand: 1 }).limit(50).lean(),
      MaterialRequest.find(requestFilter).populate('requester', 'name department').sort({ requestDate: user.role === ROLES.REQUESTER ? -1 : 1 }).limit(100).lean(),
      RequestItem.aggregate([
        { $lookup: { from: 'materialrequests', localField: 'request', foreignField: '_id', as: 'request' } },
        { $unwind: '$request' },
        { $match: { 'request.requestDate': { $gte: new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000) }, ...scopes.demand } },
        { $lookup: { from: 'items', localField: 'item', foreignField: '_id', as: 'item' } },
        { $unwind: '$item' },
        { $group: { _id: { item: '$item._id', name: '$item.name', department: '$request.department' }, quantity: { $sum: '$requestedQuantity' }, requests: { $sum: 1 } } },
        { $sort: { quantity: -1 } },
      ]),
      canSearchAllStock
        ? Inventory.find({}).populate('item', 'name code').sort({ lastUpdated: -1 }).limit(100).lean()
        : Promise.resolve([]),
    ]);
    const requestIds = requests.map((request) => request._id);
    const requestScopedData = getAssistantDataScopes(user, { requestIds });
    const [recentTransactions, assignedAssets] = await Promise.all([
      StockTransaction.find(requestScopedData.transactions).populate('item', 'name code').sort({ transactionDate: -1 }).limit(500).lean(),
      Asset.find(requestScopedData.assets).populate('item', 'name code').populate('request', 'requestCode requiredDate requestDate').populate('assignedTo', 'name department').sort({ assignedAt: 1 }).limit(100).lean(),
    ]);
    const assetIds = assignedAssets.map((asset) => asset._id);
    const [lostCases, documents] = await Promise.all([
      LostAssetCase.find(getAssistantDataScopes(user, { requestIds, assetIds }).lostCases).populate('asset', 'assetTag').populate('assignedEmployee', 'name department').sort({ reportedAt: 1 }).limit(100).lean(),
      Document.find({
        $or: [
          { referenceModel: 'MaterialRequest', reference: { $in: requestIds } },
          { referenceModel: 'StockTransaction', reference: { $in: recentTransactions.map((transaction) => transaction._id) } },
        ],
      }).select('documentNumber originalName fileType fileSize reference referenceModel uploadDate metadata.type').sort({ uploadDate: -1 }).lean(),
    ]);

    const activeRequests = requests.filter((request) => activeRequestStatuses.includes(request.status));
    const requestsAwaitingApproval = user.role === ROLES.REQUESTER
      ? requests.filter((request) => [REQUEST_STATUSES.PENDING_HEAD_APPROVAL, REQUEST_STATUSES.PENDING_PROPERTY_AUTHORIZATION, REQUEST_WORKFLOW_STATUSES.PENDING_HEAD_APPROVAL, REQUEST_WORKFLOW_STATUSES.PENDING_PROPERTY_ADMIN_AUTHORIZATION].includes(request.status))
      : [];
    const roleApprovalStatuses = user.role === ROLES.REQUESTER ? [] : user.role === ROLES.HEAD
      ? [REQUEST_STATUSES.PENDING_HEAD_APPROVAL, REQUEST_WORKFLOW_STATUSES.PENDING_HEAD_APPROVAL]
      : user.role === ROLES.PROPERTY_ADMIN ? [REQUEST_STATUSES.PENDING_PROPERTY_AUTHORIZATION, REQUEST_WORKFLOW_STATUSES.PENDING_PROPERTY_ADMIN_AUTHORIZATION] : approvalStatuses;
    const pendingApprovals = requests.filter((request) => roleApprovalStatuses.includes(request.status));
    const delayedWorkflows = activeRequests.filter((request) => new Date(request.requestDate) <= agingCutoff);
    const overdueRequests = activeRequests.filter((request) => request.requiredDate && new Date(request.requiredDate) < now);
    const overdueAssets = assignedAssets.filter((asset) => asset.request?.requiredDate && new Date(asset.request.requiredDate) < now);
    const unresolvedLostAssets = lostCases.filter((lossCase) => unresolvedLostStatuses.includes(lossCase.status));
    const issueTransactions = recentTransactions.filter((transaction) => transaction.transactionType === 'ISSUE' && transaction._id);
    const documentedTransactionIds = new Set(documents
      .filter((document) => document.referenceModel === 'StockTransaction' && document.metadata?.type === 'issue_slip')
      .map((document) => document.reference.toString()));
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
      completed: requests.filter((request) => [REQUEST_STATUSES.COMPLETED, REQUEST_WORKFLOW_STATUSES.COMPLETED].includes(request.status)).length,
      cancelled: requests.filter((request) => request.status === REQUEST_STATUSES.CANCELLED).length,
      rejected: requests.filter((request) => [REQUEST_STATUSES.HEAD_REJECTED, REQUEST_WORKFLOW_STATUSES.REJECTED_BY_HEAD, REQUEST_WORKFLOW_STATUSES.REJECTED_BY_PROPERTY_ADMIN].includes(request.status)).length,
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
    const requestCodeById = new Map(requests.map((request) => [request._id.toString(), request.requestCode]));
    const transactionById = new Map(recentTransactions.map((transaction) => [
      transaction._id.toString(),
      transaction.transactionNumber || transaction.documentNumber || transaction._id.toString(),
    ]));
    const searchRecords = [
      ...requests.map((request) => ({
        id: request._id.toString(),
        type: pendingApprovals.some((approval) => approval._id.toString() === request._id.toString()) ? 'Approval' : 'Request',
        title: request.requestCode || 'Material request',
        subtitle: [request.department, request.status].filter(Boolean).join(' · '),
        searchText: [request.requestCode, request.department, request.status, request.requester?.name].filter(Boolean).join(' ').toLowerCase(),
        prompt: `Summarize request ${request.requestCode || request._id}`,
      })),
      ...(canSearchAllStock ? searchableInventory : inventory).map((stock) => ({
        id: stock._id.toString(),
        type: 'Stock',
        title: stock.item?.name || 'Inventory item',
        subtitle: `${stock.quantityOnHand} on hand · reorder at ${stock.reorderLevel}${stock.item?.code ? ` · ${stock.item.code}` : ''}`,
        searchText: [stock.item?.name, stock.item?.code, stock.location].filter(Boolean).join(' ').toLowerCase(),
        prompt: `What should I know about stock for ${stock.item?.name || stock.item?.code || 'this item'}?`,
      })),
      ...recentTransactions.slice(0, 100).map((transaction) => ({
        id: transaction._id.toString(),
        type: 'Transaction',
        title: transaction.transactionNumber || transaction.documentNumber || 'Stock transaction',
        subtitle: [transaction.item?.name, transaction.transactionType, transaction.department].filter(Boolean).join(' · '),
        searchText: [transaction.transactionNumber, transaction.documentNumber, transaction.item?.name, transaction.item?.code, transaction.transactionType, transaction.department].filter(Boolean).join(' ').toLowerCase(),
        prompt: `Summarize transaction ${transaction.transactionNumber || transaction.documentNumber || transaction._id}`,
      })),
      ...documents.map((document) => {
        const referenceId = document.reference?.toString();
        const linkedRecord = document.referenceModel === 'MaterialRequest'
          ? requestCodeById.get(referenceId)
          : transactionById.get(referenceId);
        return {
          id: document._id.toString(),
          type: 'Document',
          title: document.originalName || document.documentNumber || 'Workspace document',
          subtitle: [document.documentNumber, linkedRecord].filter(Boolean).join(' · ') || 'Authorized workspace document',
          searchText: [document.originalName, document.documentNumber, linkedRecord, document.fileType].filter(Boolean).join(' ').toLowerCase(),
          fileType: document.fileType || '',
          fileSize: document.fileSize || 0,
          prompt: `What is the verified context for document ${document.originalName || document.documentNumber || document._id}?`,
        };
      }),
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
        searchRecords,
        webSearchAvailable: Boolean(process.env.BRAVE_SEARCH_API_KEY?.trim()),
    };
};

export const getSmartOperations = async (req, res, next) => {
  try {
    res.json({ success: true, data: await buildSmartOperationsData(req.user) });
  } catch (error) {
    next(error);
  }
};

import StockTransaction from '../models/StockTransaction.js';
import mongoose from 'mongoose';
import MaterialRequest from '../models/MaterialRequest.js';
import Inventory from '../models/Inventory.js';
import User from '../models/User.js';
import AuditLog from '../models/AuditLog.js';
import Asset from '../models/Asset.js';
import Category from '../models/Category.js';
import RequestItem from '../models/RequestItem.js';
import LostAssetCase from '../models/LostAssetCase.js';
import Item from '../models/Item.js';
import { ROLES } from '../config/roles.js';

const dateFilter = (query, field) => {
  const filter = {};
  if (query.startDate || query.endDate) filter[field] = {};
  if (query.startDate) filter[field].$gte = new Date(query.startDate);
  if (query.endDate) filter[field].$lte = new Date(`${query.endDate}T23:59:59.999Z`);
  return filter;
};

const departmentFilter = (department) => department ? { department } : {};
const escapeRegex = (value) => value.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export const getStockStatus = async (req, res, next) => {
  try {
    const inventory = await Inventory.find()
      .populate('item', 'name code')
      .lean();

    const report = inventory.map(item => ({
      ...item,
      status: item.quantityOnHand < item.reorderLevel ? 'low' : 'ok'
    }));

    res.json(report);
  } catch (err) {
    next(err);
  }
};

export const getLowStockAlerts = async (req, res, next) => {
  try {
    const alerts = await Inventory.find({
      $expr: { $lt: ['$quantityOnHand', '$reorderLevel'] }
    }).populate('item', 'name code');

    res.json(alerts);
  } catch (err) {
    next(err);
  }
};

export const getAuditLog = async (req, res, next) => {
  try {
    const { user, role, module, action, severity, search } = req.query;
    const page = Math.max(Number(req.query.page) || 1, 1);
    const limit = Math.min(Math.max(Number(req.query.limit) || 25, 1), 100);
    const filter = { ...dateFilter(req.query, 'createdAt') };
    if (user) filter.actor = user;
    if (role) filter.actorRole = role;
    if (module) {
      const modulePattern = new RegExp(escapeRegex(module), 'i');
      filter.$and = [{ $or: [{ module: modulePattern }, { entity: modulePattern }, { action: modulePattern }] }];
    }
    if (action) filter.action = new RegExp(escapeRegex(action), 'i');
    if (severity) filter.severity = severity;
    if (search) {
      const searchPattern = new RegExp(escapeRegex(search), 'i');
      const matchingActors = await User.find({ $or: [{ name: searchPattern }, { email: searchPattern }] }).select('_id').lean();
      filter.$and = [...(filter.$and || []), { $or: [{ action: searchPattern }, { entity: searchPattern }, { module: searchPattern }, { description: searchPattern }, { actorDepartment: searchPattern }, { ipAddress: searchPattern }, { actor: { $in: matchingActors.map((user) => user._id) } }] }];
    }
    const [logs, total] = await Promise.all([AuditLog.find(filter)
      .populate('actor', 'name email role department permissions isActive status')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(), AuditLog.countDocuments(filter)]);

    const data = logs.map((log) => ({ ...log, module: log.module || log.entity, severity: log.severity || 'info' }));
    res.json({ success: true, data, pagination: { page, limit, total, pages: Math.ceil(total / limit) } });
  } catch (err) {
    next(err);
  }
};

export const getDepartmentReport = async (req, res, next) => {
  try {
    if (!req.user.department) return res.status(400).json({ success: false, message: 'Head account has no department assigned.' });
    const [requests, employees] = await Promise.all([
      MaterialRequest.find({ department: req.user.department }).select('requestCode requestTitle requester department status requestDate').populate('requester', 'name email department').sort({ requestDate: -1 }),
      User.countDocuments({ department: req.user.department }),
    ]);
    res.json({ success: true, data: { department: req.user.department, employeeCount: employees, requestCount: requests.length, requests } });
  } catch (err) {
    next(err);
  }
};

export const getReportSummary = async (req, res, next) => {
  try {
    const { department, category, item, status } = req.query;
    if (req.user.role === ROLES.HEAD && department && department !== req.user.department) return res.status(403).json({ success: false, message: 'You can only report on your authorized department.' });
    if (req.user.role === ROLES.REQUESTER && department && department !== req.user.department) return res.status(403).json({ success: false, message: 'You can only report on your own requests.' });
    const scopedDepartment = req.user.role === ROLES.HEAD ? req.user.department : req.user.role === ROLES.REQUESTER ? null : department;
    const scopedRequester = req.user.role === ROLES.REQUESTER ? req.user._id : null;
    const itemFilter = {};
    if (item) {
      if (mongoose.isValidObjectId(item)) itemFilter._id = item;
      else {
        const itemPattern = new RegExp(escapeRegex(item.trim()), 'i');
        itemFilter.$or = [{ name: itemPattern }, { code: itemPattern }];
      }
    }
    if (category) {
      if (mongoose.isValidObjectId(category)) itemFilter.category = category;
      else {
        const categoryPattern = new RegExp(escapeRegex(category.trim()), 'i');
        itemFilter.category = { $in: await Category.find({ name: categoryPattern }).distinct('_id') };
      }
    }
    const matchingItemIds = Object.keys(itemFilter).length ? await Item.find(itemFilter).distinct('_id') : null;
    const matchingRequestIds = matchingItemIds ? await RequestItem.find({ item: { $in: matchingItemIds } }).distinct('request') : null;
    const requesterRequestIds = scopedRequester ? await MaterialRequest.find({ requester: scopedRequester }).distinct('_id') : null;
    const requestFilter = { ...dateFilter(req.query, 'requestDate'), ...departmentFilter(scopedDepartment), ...(scopedRequester ? { requester: scopedRequester } : {}), ...(status ? { status } : {}), ...(matchingRequestIds ? { _id: { $in: matchingRequestIds } } : {}) };
    const transactionFilter = { ...dateFilter(req.query, 'transactionDate'), ...departmentFilter(scopedDepartment), ...(matchingItemIds ? { item: { $in: matchingItemIds } } : {}), ...(requesterRequestIds ? { reference: { $in: matchingRequestIds ? matchingRequestIds.filter((id) => requesterRequestIds.some((ownedId) => ownedId.toString() === id.toString())) : requesterRequestIds } } : {}) };
    const auditFilter = {
      ...dateFilter(req.query, 'createdAt'),
      ...(scopedDepartment ? { actorDepartment: scopedDepartment } : {}),
      ...(scopedRequester ? { actor: scopedRequester } : {}),
    };
    const assetFilter = { ...(scopedDepartment ? { department: scopedDepartment } : {}), ...(matchingItemIds ? { item: { $in: matchingItemIds } } : {}), ...(status ? { status } : {}) };
    const lostAssetFilter = { ...dateFilter(req.query, 'reportedAt'), ...(scopedDepartment ? { department: scopedDepartment } : {}), ...(status ? { status } : {}) };
    if (scopedRequester) assetFilter.assignedTo = scopedRequester;
    if (scopedRequester) lostAssetFilter.assignedEmployee = scopedRequester;

    const [stock, requests, transactions, assets, lostAssets, activity, monthlyRequests, monthlyTransactions] = await Promise.all([
      Inventory.find(matchingItemIds ? { item: { $in: matchingItemIds } } : {}).populate({ path: 'item', select: 'name code unit materialType category', populate: { path: 'category', select: 'name' } }).lean(),
      MaterialRequest.find(requestFilter).select('requestCode requestTitle department status requestDate items').populate('items', 'requestedQuantity approvedQuantity issuedQuantity').lean(),
      StockTransaction.find(transactionFilter).select('transactionNumber documentNumber item itemType transactionType quantity previousQuantity newQuantity department transactionDate performedBy').populate('item', 'name code unit').populate('performedBy', 'name role').lean(),
      Asset.find(assetFilter).select('assetTag item status condition department assignedTo request').populate('item', 'name code').lean(),
      LostAssetCase.find(lostAssetFilter).populate('asset', 'assetTag status condition').populate('assignedEmployee', 'name email department').populate('reportedBy', 'name role').sort({ reportedAt: -1 }).lean(),
      AuditLog.find(auditFilter).select('action actor actorRole actorDepartment entity createdAt').populate('actor', 'name email role').sort({ createdAt: -1 }).limit(100).lean(),
      MaterialRequest.aggregate([{ $match: requestFilter }, { $group: { _id: { $dateToString: { format: '%Y-%m', date: '$requestDate' } }, count: { $sum: 1 } } }, { $sort: { _id: 1 } }]),
      StockTransaction.aggregate([{ $match: transactionFilter }, { $group: { _id: { $dateToString: { format: '%Y-%m', date: '$transactionDate' } }, quantity: { $sum: '$quantity' }, count: { $sum: 1 } } }, { $sort: { _id: 1 } }]),
    ]);
    const lowStock = stock.filter((entry) => entry.quantityOnHand <= entry.reorderLevel);
    const statusCounts = requests.reduce((counts, request) => ({ ...counts, [request.status]: (counts[request.status] || 0) + 1 }), {});
    const quantityTotals = requests.reduce((totals, request) => request.items.reduce((lineTotals, line) => {
      const requested = line.requestedQuantity || 0;
      const approved = line.approvedQuantity || 0;
      const issued = line.issuedQuantity || 0;
      if (requested < 1 || approved < 0 || approved > requested || issued < 0 || issued > approved) throw Object.assign(new Error('Stored request quantities are inconsistent.'), { statusCode: 500 });
      return { requested: lineTotals.requested + requested, approved: lineTotals.approved + approved, issued: lineTotals.issued + issued, remaining: lineTotals.remaining + approved - issued };
    }, totals), { requested: 0, approved: 0, issued: 0, remaining: 0 });
    const transactionTotals = transactions.reduce((totals, transaction) => ({ ...totals, count: totals.count + 1, quantity: totals.quantity + transaction.quantity, [transaction.transactionType]: (totals[transaction.transactionType] || 0) + transaction.quantity }), { count: 0, quantity: 0 });
    const assetStatus = assets.reduce((counts, asset) => ({ ...counts, [asset.status]: (counts[asset.status] || 0) + 1 }), {});
    const departmentUsage = requests.reduce((counts, request) => ({ ...counts, [request.department]: (counts[request.department] || 0) + 1 }), {});
    const reportRequests = requests.map((request) => ({ ...request, items: request.items.map((line) => ({ ...line, remainingQuantity: (line.approvedQuantity || 0) - (line.issuedQuantity || 0) })) }));
    res.json({ success: true, data: { filters: { department: scopedDepartment || null, category: category || null, item: item || null, status: status || null, startDate: req.query.startDate || null, endDate: req.query.endDate || null }, summary: { requestCount: requests.length, approvedRequestCount: requests.filter((request) => ['approved_head', 'authorized', 'assigned', 'ready', 'partially_issued', 'issued', 'transaction_recorded', 'completed'].includes(request.status)).length, lowStockCount: lowStock.length, transactionCount: transactionTotals.count, issuedQuantity: quantityTotals.issued, assetCount: assets.length, lostAssetCount: lostAssets.length, ...quantityTotals }, stockStatus: stock, lowStock, requests: reportRequests, requestStatus: statusCounts, transactions, transactionTotals, assetStatus, assets, lostAssets, departmentUsage, activity, monthly: { requests: monthlyRequests, transactions: monthlyTransactions } } });
  } catch (error) { next(error); }
};

export default { getStockStatus, getLowStockAlerts, getAuditLog, getDepartmentReport, getReportSummary };

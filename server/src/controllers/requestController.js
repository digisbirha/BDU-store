import mongoose from 'mongoose';
import MaterialRequest from '../models/MaterialRequest.js';
import RequestItem from '../models/RequestItem.js';
import Approval from '../models/Approval.js';
import Inventory from '../models/Inventory.js';
import StockTransaction from '../models/StockTransaction.js';
import User from '../models/User.js';
import Item from '../models/Item.js';
import Asset from '../models/Asset.js';
import Document from '../models/Document.js';
import AuditLog from '../models/AuditLog.js';
import { ROLES } from '../config/roles.js';
import { DEPARTMENTS } from '../../../shared/departments.js';
import { normalizeEthiopianPhone, validateEthiopianPhone } from '../../../shared/ethiopianPhone.js';
import { REQUEST_STATUSES, REQUEST_WORKFLOW_STATUSES, getRequestAging, requireTransition } from '../utils/workflow.js';
import { notifyStatusChange, notifyLowStock, notifyWorkflowNotification } from '../../socket.js';
import { getSystemSetting } from '../services/systemSettingsService.js';
import { generateRequestPickListPDF } from '../services/pdfService.js';
import { createHash } from 'node:crypto';

const requestView = (request) => {
  const view = request.toObject();
  view.items = (view.items || []).map((line) => {
    if (typeof line.requestedQuantity !== 'number') return line;
    const approvedQuantity = line.approvedQuantity ?? 0;
    const issuedQuantity = line.issuedQuantity ?? 0;
    if (line.requestedQuantity < 1 || approvedQuantity < 0 || approvedQuantity > line.requestedQuantity || issuedQuantity < 0 || issuedQuantity > approvedQuantity) throw Object.assign(new Error('Stored request quantities are inconsistent.'), { statusCode: 500 });
    return { ...line, remainingQuantity: approvedQuantity - issuedQuantity };
  });
  view.requestedBy = view.requester;
  view.quantitySummary = view.items.reduce((summary, line) => ({
    requestedQuantity: summary.requestedQuantity + (line.requestedQuantity || 0),
    approvedQuantity: summary.approvedQuantity + (line.approvedQuantity || 0),
    issuedQuantity: summary.issuedQuantity + (line.issuedQuantity || 0),
    remainingQuantity: summary.remainingQuantity + (line.remainingQuantity || 0),
  }), { requestedQuantity: 0, approvedQuantity: 0, issuedQuantity: 0, remainingQuantity: 0 });
  return { ...view, requestId: request.requestCode, aging: getRequestAging(request) };
};

const findResponsibleHead = (department) => User.findOne({ role: ROLES.HEAD, department, status: 'active', isActive: true }).select('_id').lean();

export const getRequestById = async (req, res) => {
  try {
    const scope = req.user.role === ROLES.REQUESTER
      ? { requester: req.user._id }
      : req.user.role === ROLES.HEAD
        ? { department: req.user.department, responsibleHead: req.user._id }
        : req.user.role === ROLES.STOREKEEPER
          ? {
            assignedStorekeeper: req.user._id,
            authorizedBy: { $exists: true, $ne: null },
            clerkConfirmedAt: { $exists: true, $ne: null },
          }
          : req.user.role === ROLES.CLERK
            ? { authorizedBy: { $exists: true, $ne: null } }
          : {};
    const requesterProjection = req.user.role === ROLES.ADMIN
      ? 'name email employeeId department role permissions status isActive'
      : 'name email employeeId department';
    const request = await MaterialRequest.findOne({ _id: req.params.id, ...scope })
      .populate('requester', requesterProjection)
      .populate('responsibleHead', 'name email employeeId')
      .populate('headApprovedBy', 'name email employeeId')
      .populate('authorizedBy', 'name email employeeId')
      .populate('clerkConfirmedBy', 'name email employeeId')
      .populate('assignedStorekeeper', 'name email employeeId')
      .populate('printDocument', '-filePath')
      .populate('approvalTrail.approver', 'name role employeeId')
      .populate('logs.performedBy', 'name role employeeId')
      .populate('issuanceHistory.recordedBy', 'name employeeId')
      .populate('issuanceHistory.lines.item', 'name code unit')
      .populate({ path: 'items', populate: { path: 'item', select: 'name code unit materialType unitCost' } });
    if (!request) return res.status(403).json({ success: false, message: 'You do not have permission to access this request.' });
    res.json({ success: true, data: requestView(request) });
  } catch (error) {
    if (error.name === 'CastError') return res.status(404).json({ success: false, message: 'Request not found.' });
    res.status(500).json({ success: false, message: error.message });
  }
};

export const getMyRequests = async (req, res) => {
  try {
    const requests = await MaterialRequest.find({ requester: req.user._id }).populate('printDocument', 'documentNumber originalName fileName').populate({ path: 'items', populate: { path: 'item', select: 'name code unit materialType unitCost' } }).sort({ requestDate: -1 });
    res.json({ success: true, data: requests.map(requestView) });
  } catch (error) { res.status(500).json({ success: false, message: error.message }); }
};

export const getHeadRequests = async (req, res) => {
  try {
    if (req.user.role !== ROLES.HEAD || !req.user.department) return res.status(403).json({ success: false, message: 'Head account has no authorized department.' });
    const requests = await MaterialRequest.find({
      requester: { $exists: true },
      department: req.user.department,
      responsibleHead: req.user._id,
      status: { $in: [REQUEST_WORKFLOW_STATUSES.PENDING_HEAD_APPROVAL, REQUEST_STATUSES.PENDING_HEAD_APPROVAL] },
    }).populate('requester', 'name email employeeId department').populate('responsibleHead', 'name email employeeId department').populate('assignedStorekeeper', 'name email employeeId').populate('approvalTrail.approver', 'name role employeeId').populate({ path: 'items', populate: { path: 'item', select: 'name code unit materialType unitCost' } }).sort({ requestDate: -1 });
    res.json({ success: true, data: requests.map(requestView) });
  } catch (error) { res.status(500).json({ success: false, message: error.message }); }
};

export const getHeadRequestHistory = async (req, res) => {
  try {
    if (req.user.role !== ROLES.HEAD || !req.user.department) return res.status(403).json({ success: false, message: 'Head account has no authorized department.' });
    const requests = await MaterialRequest.find({
      requester: { $exists: true },
      department: req.user.department,
      responsibleHead: req.user._id,
    }).populate('requester', 'name email employeeId department').populate('responsibleHead', 'name email employeeId department').populate('assignedStorekeeper', 'name email employeeId').populate('approvalTrail.approver', 'name role employeeId').populate({ path: 'items', populate: { path: 'item', select: 'name code unit materialType unitCost' } }).sort({ requestDate: -1 });
    res.json({ success: true, data: requests.map(requestView) });
  } catch (error) { res.status(500).json({ success: false, message: error.message }); }
};

export const getClerkQueue = async (req, res) => {
  try {
    const requests = await MaterialRequest.find({ authorizedBy: { $exists: true, $ne: null }, status: { $in: [
      REQUEST_WORKFLOW_STATUSES.PENDING_CLERK_PRINTING,
      REQUEST_WORKFLOW_STATUSES.PENDING_STOREKEEPER_PROCESSING,
      REQUEST_WORKFLOW_STATUSES.PARTIALLY_ISSUED,
      REQUEST_WORKFLOW_STATUSES.FULLY_ISSUED,
      REQUEST_STATUSES.PENDING_CLERK_VERIFICATION,
      REQUEST_STATUSES.RETURNED_FOR_CORRECTION,
      REQUEST_STATUSES.AUTHORIZED,
      REQUEST_STATUSES.ASSIGNED,
      REQUEST_STATUSES.READY_FOR_ISSUE,
      REQUEST_STATUSES.PARTIALLY_ISSUED,
      REQUEST_STATUSES.ISSUED,
      REQUEST_STATUSES.TRANSACTION_RECORDED,
    ] } })
      .populate('requester', 'name email department')
      .populate('assignedStorekeeper', 'name email')
      .populate({ path: 'items', populate: { path: 'item', select: 'name code unit materialType unitCost' } })
      .sort({ requestDate: -1 });
    res.json({ success: true, data: requests.map(requestView) });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const getClerkPrintQueue = async (req, res) => {
  try {
    const requests = await MaterialRequest.find({
      authorizedBy: { $exists: true, $ne: null },
      status: REQUEST_WORKFLOW_STATUSES.PENDING_CLERK_PRINTING,
    })
      .populate('requester', 'name email employeeId department')
      .populate('responsibleHead', 'name email employeeId')
      .populate('headApprovedBy', 'name email employeeId')
      .populate('authorizedBy', 'name email employeeId')
      .populate('assignedStorekeeper', 'name email employeeId')
      .populate('approvalTrail.approver', 'name role employeeId')
      .populate({ path: 'items', populate: { path: 'item', select: 'name code unit materialType unitCost' } })
      .sort({ authorizedAt: 1, requestDate: 1 });
    res.json({ success: true, data: requests.map(requestView) });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const getClerkPrintHistory = async (req, res) => {
  try {
    const requests = await MaterialRequest.find({
      authorizedBy: { $exists: true, $ne: null },
      clerkConfirmedAt: { $exists: true, $ne: null },
    })
      .populate('requester', 'name email employeeId department')
      .populate('responsibleHead', 'name email employeeId')
      .populate('headApprovedBy', 'name email employeeId')
      .populate('authorizedBy', 'name email employeeId')
      .populate('clerkConfirmedBy', 'name email employeeId')
      .populate('assignedStorekeeper', 'name email employeeId')
      .populate('printDocument', '-filePath')
      .populate('approvalTrail.approver', 'name role employeeId')
      .populate({ path: 'items', populate: { path: 'item', select: 'name code unit materialType unitCost' } })
      .sort({ clerkConfirmedAt: -1 });
    res.json({ success: true, data: requests.map(requestView) });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const getClerkHistory = async (req, res) => {
  try {
    const historyStatuses = [
      ...Object.values(REQUEST_WORKFLOW_STATUSES),
      ...Object.values(REQUEST_STATUSES),
    ];
    const filter = { authorizedBy: { $exists: true, $ne: null }, status: { $in: historyStatuses } };
    const requestedDepartment = req.query.department?.trim();
    if (requestedDepartment && DEPARTMENTS.includes(requestedDepartment)) filter.department = requestedDepartment;
    if (req.query.status && historyStatuses.includes(req.query.status)) filter.status = req.query.status;
    if (req.query.from || req.query.to) {
      filter.requestDate = {};
      if (req.query.from) filter.requestDate.$gte = new Date(req.query.from);
      if (req.query.to) filter.requestDate.$lte = new Date(`${req.query.to}T23:59:59.999Z`);
    }
    const search = req.query.search?.trim();
    if (search) {
      const [requesters, items] = await Promise.all([
        User.find({ $or: [{ name: { $regex: search, $options: 'i' } }, { email: { $regex: search, $options: 'i' } }] }).select('_id').lean(),
        Item.find({ $or: [{ name: { $regex: search, $options: 'i' } }, { code: { $regex: search, $options: 'i' } }] }).select('_id').lean(),
      ]);
      const requestIds = items.length ? await RequestItem.find({ item: { $in: items.map((item) => item._id) } }).distinct('request') : [];
      filter.$or = [{ requestCode: { $regex: search, $options: 'i' } }, { requestTitle: { $regex: search, $options: 'i' } }, { purpose: { $regex: search, $options: 'i' } }, { department: { $regex: search, $options: 'i' } }, { requester: { $in: requesters.map((requester) => requester._id) } }, { _id: { $in: requestIds } }];
    }
    const [total, allRequests, departments] = await Promise.all([MaterialRequest.countDocuments(filter), MaterialRequest.find(filter).select('status requestDate').lean(), MaterialRequest.distinct('department', { authorizedBy: { $exists: true, $ne: null }, status: { $in: historyStatuses } })]);
    const approvedStatuses = [REQUEST_STATUSES.HEAD_APPROVED, REQUEST_STATUSES.AUTHORIZED, REQUEST_STATUSES.ASSIGNED, REQUEST_STATUSES.READY_FOR_ISSUE, REQUEST_STATUSES.PARTIALLY_ISSUED, REQUEST_STATUSES.ISSUED, REQUEST_STATUSES.TRANSACTION_RECORDED, REQUEST_STATUSES.COMPLETED, REQUEST_WORKFLOW_STATUSES.PENDING_PROPERTY_ADMIN_AUTHORIZATION, REQUEST_WORKFLOW_STATUSES.PENDING_CLERK_PRINTING, REQUEST_WORKFLOW_STATUSES.PENDING_STOREKEEPER_PROCESSING, REQUEST_WORKFLOW_STATUSES.PARTIALLY_ISSUED, REQUEST_WORKFLOW_STATUSES.FULLY_ISSUED, REQUEST_WORKFLOW_STATUSES.COMPLETED];
    const pendingStatuses = [REQUEST_STATUSES.PENDING_CLERK_VERIFICATION, REQUEST_STATUSES.PENDING_HEAD_APPROVAL, REQUEST_STATUSES.PENDING_PROPERTY_AUTHORIZATION, REQUEST_WORKFLOW_STATUSES.PENDING_HEAD_APPROVAL];
    const statistics = allRequests.reduce((result, request) => {
      result.total += 1;
      if (approvedStatuses.includes(request.status)) result.approved += 1;
      if (pendingStatuses.includes(request.status)) result.pending += 1;
      if ([REQUEST_STATUSES.HEAD_REJECTED, REQUEST_STATUSES.CANCELLED, REQUEST_WORKFLOW_STATUSES.REJECTED_BY_HEAD, REQUEST_WORKFLOW_STATUSES.REJECTED_BY_PROPERTY_ADMIN].includes(request.status)) result.rejected += 1;
      if (request.status === REQUEST_STATUSES.RETURNED_FOR_CORRECTION) result.returned += 1;
      const requestDate = new Date(request.requestDate); const now = new Date();
      if (requestDate.getFullYear() === now.getFullYear() && requestDate.getMonth() === now.getMonth()) result.thisMonth += 1;
      return result;
    }, { total: 0, thisMonth: 0, approved: 0, pending: 0, rejected: 0, returned: 0 });
    const page = Math.max(Number.parseInt(req.query.page, 10) || 1, 1);
    const limit = Math.min(Math.max(Number.parseInt(req.query.limit, 10) || 10, 1), 100);
    const requests = await MaterialRequest.find(filter).populate('requester', 'name email employeeId department').populate('assignedStorekeeper', 'name email employeeId').populate({ path: 'items', populate: { path: 'item', select: 'name code unit materialType' } }).sort({ requestDate: -1 }).skip((page - 1) * limit).limit(limit);
    res.json({ success: true, data: requests.map(requestView), statistics, departments: departments.filter((department) => DEPARTMENTS.includes(department)).sort(), pagination: { page, limit, total, pages: Math.ceil(total / limit) } });
  } catch (error) { res.status(500).json({ success: false, message: error.message }); }
};

export const getStorekeeperQueue = async (req, res) => {
  try {
    const requests = await MaterialRequest.find({
      assignedStorekeeper: req.user._id,
      authorizedBy: { $exists: true, $ne: null },
      clerkConfirmedAt: { $exists: true, $ne: null },
      status: { $in: [
      REQUEST_WORKFLOW_STATUSES.PENDING_STOREKEEPER_PROCESSING,
      REQUEST_WORKFLOW_STATUSES.PARTIALLY_ISSUED,
      REQUEST_STATUSES.ASSIGNED,
      REQUEST_STATUSES.READY_FOR_ISSUE,
      REQUEST_STATUSES.PARTIALLY_ISSUED,
      ] },
    })
      .populate('requester', 'name email employeeId department')
      .populate('responsibleHead', 'name email employeeId')
      .populate('headApprovedBy', 'name email employeeId')
      .populate('authorizedBy', 'name email employeeId')
      .populate('clerkConfirmedBy', 'name email employeeId')
      .populate('printDocument', '-filePath')
      .populate('issuanceHistory.recordedBy', 'name employeeId')
      .populate('issuanceHistory.lines.item', 'name code unit')
      .populate({ path: 'items', populate: { path: 'item', select: 'name code unit materialType' } })
      .sort({ requestDate: 1 });
    res.json({ success: true, data: requests.map(requestView) });
  } catch (error) { res.status(500).json({ success: false, message: error.message }); }
};

export const getStorekeeperHistory = async (req, res) => {
  try {
    const requests = await MaterialRequest.find({
      assignedStorekeeper: req.user._id,
      authorizedBy: { $exists: true, $ne: null },
      clerkConfirmedAt: { $exists: true, $ne: null },
      'issuanceHistory.0': { $exists: true },
    })
      .populate('requester', 'name email employeeId department')
      .populate('responsibleHead', 'name email employeeId')
      .populate('headApprovedBy', 'name email employeeId')
      .populate('authorizedBy', 'name email employeeId')
      .populate('clerkConfirmedBy', 'name email employeeId')
      .populate('printDocument', '-filePath')
      .populate('issuanceHistory.recordedBy', 'name employeeId')
      .populate('issuanceHistory.lines.item', 'name code unit')
      .populate({ path: 'items', populate: { path: 'item', select: 'name code unit materialType' } })
      .sort({ updatedAt: -1 });
    res.json({ success: true, data: requests.map(requestView) });
  } catch (error) { res.status(500).json({ success: false, message: error.message }); }
};

export const getPropertyAdminQueue = async (req, res) => {
  try {
    if (req.user.role !== ROLES.PROPERTY_ADMIN) return res.status(403).json({ success: false, message: 'Only authorized Property Admin users may view this request workflow.' });
    const requests = await MaterialRequest.find({
      status: { $in: [
        REQUEST_WORKFLOW_STATUSES.PENDING_PROPERTY_ADMIN_AUTHORIZATION,
        REQUEST_WORKFLOW_STATUSES.PENDING_CLERK_PRINTING,
        REQUEST_WORKFLOW_STATUSES.PENDING_STOREKEEPER_PROCESSING,
        REQUEST_WORKFLOW_STATUSES.PARTIALLY_ISSUED,
        REQUEST_STATUSES.HEAD_APPROVED,
        REQUEST_STATUSES.PENDING_PROPERTY_AUTHORIZATION,
        REQUEST_STATUSES.AUTHORIZED,
        REQUEST_STATUSES.ASSIGNED,
        REQUEST_STATUSES.READY_FOR_ISSUE,
        REQUEST_STATUSES.PARTIALLY_ISSUED,
      ] },
    })
      .populate('requester', 'name email employeeId department')
      .populate('responsibleHead', 'name email employeeId department')
      .populate('headApprovedBy', 'name email employeeId role')
      .populate('approvalTrail.approver', 'name email employeeId role')
      .populate('assignedStorekeeper', 'name email employeeId')
      .populate({ path: 'items', populate: { path: 'item', select: 'name code unit materialType' } })
      .sort({ requestDate: -1 });
    res.json({ success: true, data: requests.map(requestView) });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const getPropertyAdminHistory = async (req, res) => {
  try {
    if (req.user.role !== ROLES.PROPERTY_ADMIN) return res.status(403).json({ success: false, message: 'Only authorized Property Admin users may view authorization history.' });
    const requests = await MaterialRequest.find({
      approvalTrail: { $elemMatch: { role: ROLES.PROPERTY_ADMIN, action: { $in: ['authorize', 'reject'] } } },
    })
      .populate('requester', 'name email employeeId department')
      .populate('responsibleHead', 'name email employeeId department')
      .populate('headApprovedBy', 'name email employeeId role')
      .populate('approvalTrail.approver', 'name email employeeId role')
      .populate({ path: 'items', populate: { path: 'item', select: 'name code unit materialType unitCost' } })
      .sort({ updatedAt: -1 });
    res.json({ success: true, data: requests.map(requestView) });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const verifyRequest = async (req, res) => {
  try {
    const request = await MaterialRequest.findOne({ _id: req.params.id, status: { $in: [REQUEST_STATUSES.PENDING_CLERK_VERIFICATION, REQUEST_STATUSES.AUTHORIZED] } });
    if (!request) return res.status(404).json({ success: false, message: 'An authorized request awaiting Clerk verification was not found.' });
    if (request.clerkVerifiedAt) return res.status(409).json({ success: false, message: 'This request has already been verified by a Clerk.' });
    const nextStatus = request.status === REQUEST_STATUSES.PENDING_CLERK_VERIFICATION
      ? REQUEST_STATUSES.PENDING_HEAD_APPROVAL
      : request.assignedStorekeeper ? REQUEST_STATUSES.ASSIGNED : REQUEST_STATUSES.AUTHORIZED;
    requireTransition(request, nextStatus, { actor: req.user });
    request.status = nextStatus;
    request.clerkVerifiedBy = req.user._id;
    request.clerkVerifiedAt = new Date();
    request.logs.push({ action: nextStatus === REQUEST_STATUSES.PENDING_HEAD_APPROVAL ? 'Clerk verified request for Head approval' : 'Clerk verified authorized request', performedBy: req.user._id });
    await request.save();
    const nextStep = nextStatus === REQUEST_STATUSES.PENDING_HEAD_APPROVAL
      ? 'It is now waiting for Head approval.'
      : request.assignedStorekeeper
        ? 'It is now in the Storekeeper queue.'
        : 'It is now waiting for Property Admin assignment.';
    await notifyWorkflowNotification({
      type: 'request_verified',
      title: 'Request verified by Clerk',
      message: `${request.requestCode} was verified by the Clerk. ${nextStep}`,
      userId: request.requester,
      senderId: req.user._id,
      requestId: request._id,
      dedupeKey: `material-request:${request._id}:clerk-verified:requester`,
    });
    await notifyWorkflowNotification({
      type: 'request_verified',
      title: request.assignedStorekeeper ? 'Request ready for Storekeeper' : 'Clerk verification completed',
      message: request.assignedStorekeeper ? `${request.requestCode} was verified by the Clerk and is now in your Storekeeper queue.` : `${request.requestCode} was verified by the Clerk and is waiting for Property Admin assignment.`,
      userId: request.assignedStorekeeper,
      roles: request.assignedStorekeeper ? undefined : [ROLES.PROPERTY_ADMIN],
      senderId: req.user._id,
      requestId: request._id,
      dedupeKey: `material-request:${request._id}:clerk-verified:next-step`,
    });
    res.json({ success: true, data: requestView(request) });
  } catch (error) { res.status(error.statusCode || 400).json({ success: false, message: error.message }); }
};

export const returnRequestForCorrection = async (req, res) => {
  try {
    const request = await MaterialRequest.findOne({ _id: req.params.id, status: { $in: [REQUEST_STATUSES.PENDING_CLERK_VERIFICATION, REQUEST_STATUSES.AUTHORIZED] } });
    if (!request) return res.status(404).json({ success: false, message: 'A request awaiting Clerk verification was not found.' });
    requireTransition(request, REQUEST_STATUSES.RETURNED_FOR_CORRECTION, { actor: req.user });
    request.status = REQUEST_STATUSES.RETURNED_FOR_CORRECTION;
    request.logs.push({ action: 'Clerk returned request for correction', performedBy: req.user._id });
    await request.save();
    await notifyWorkflowNotification({
      type: 'request_returned',
      title: 'Request returned for correction',
      message: `${request.requestCode} was returned for correction. Please review the request and submit the required correction.`,
      userId: request.requester,
      senderId: req.user._id,
      requestId: request._id,
      dedupeKey: `material-request:${request._id}:returned-for-correction`,
    });
    res.json({ success: true, data: requestView(request) });
  } catch (error) { res.status(error.statusCode || 400).json({ success: false, message: error.message }); }
};

export const createRequest = async (req, res) => {
  try {
    const { requestTitle, requestCode: requestedCode, items = [], priority, reason, purpose, requestType, activity, sourceLocation, deliveryLocation, costCenter, contactPhone, justification, requestDate, requiredDate } = req.body;
    const requestPurpose = String(purpose || reason || requestTitle || '').trim();
    if (!requestPurpose) return res.status(400).json({ success: false, message: 'A request purpose is required.' });
    const phoneError = validateEthiopianPhone(contactPhone);
    if (phoneError) return res.status(400).json({ success: false, message: phoneError });
    const normalizedContactPhone = normalizeEthiopianPhone(contactPhone);
    if (!req.user.department) return res.status(400).json({ success: false, message: 'Your account has no department assigned.' });
    if (!items.length) return res.status(400).json({ success: false, message: 'At least one item is required.' });
    const requestCode = requestedCode?.trim().toUpperCase() || `REQ-${new Date().getFullYear()}-${Date.now().toString().slice(-6)}`;
    if (!/^[A-Z0-9][A-Z0-9-]{2,39}$/.test(requestCode)) return res.status(400).json({ success: false, message: 'Request No. must be 3-40 characters using letters, numbers, or hyphens.' });
    if (await MaterialRequest.exists({ requestCode })) return res.status(409).json({ success: false, message: 'That Request No. is already in use. Please choose another.' });
    const normalizedItems = items.map((entry) => ({ item: entry.item || entry.itemId, requestedQuantity: Number(entry.quantity || entry.requestedQuantity), remarks: entry.remarks }));
    if (normalizedItems.some((entry) => !mongoose.isValidObjectId(entry.item) || !Number.isInteger(entry.requestedQuantity) || entry.requestedQuantity < 1)) return res.status(400).json({ success: false, message: 'Each item must include a valid item and positive integer quantity.' });
    const activeItems = await Item.find({ _id: { $in: normalizedItems.map((entry) => entry.item) }, isActive: true }).select('_id category materialType').lean();
    if (activeItems.length !== new Set(normalizedItems.map((entry) => entry.item.toString())).size) return res.status(400).json({ success: false, message: 'Every requested item must be active.' });
    const itemById = new Map(activeItems.map((entry) => [entry._id.toString(), entry]));
    const inventoryRecords = await Inventory.find({ item: { $in: normalizedItems.map((entry) => entry.item) } }).select('item quantityOnHand damagedQuantity underRepairQuantity quarantinedQuantity').lean();
    const inventoryByItem = new Map(inventoryRecords.map((entry) => [entry.item.toString(), entry]));
    const reservationStatuses = [REQUEST_STATUSES.HEAD_APPROVED, REQUEST_STATUSES.PENDING_PROPERTY_AUTHORIZATION, REQUEST_STATUSES.AUTHORIZED, REQUEST_STATUSES.ASSIGNED, REQUEST_STATUSES.READY_FOR_ISSUE, REQUEST_STATUSES.PARTIALLY_ISSUED, REQUEST_WORKFLOW_STATUSES.PENDING_PROPERTY_ADMIN_AUTHORIZATION, REQUEST_WORKFLOW_STATUSES.PENDING_CLERK_PRINTING, REQUEST_WORKFLOW_STATUSES.PENDING_STOREKEEPER_PROCESSING, REQUEST_WORKFLOW_STATUSES.PARTIALLY_ISSUED];
    const openDemand = await RequestItem.aggregate([
      { $match: { item: { $in: activeItems.map((entry) => entry._id) } } },
      { $lookup: { from: MaterialRequest.collection.name, localField: 'request', foreignField: '_id', as: 'requestRecord' } },
      { $unwind: '$requestRecord' },
      { $match: { 'requestRecord.status': { $in: [...reservationStatuses, REQUEST_STATUSES.PENDING_HEAD_APPROVAL, REQUEST_WORKFLOW_STATUSES.PENDING_HEAD_APPROVAL] } } },
      { $addFields: { remainingQuantity: { $max: [{ $subtract: [{ $cond: [{ $gt: [{ $ifNull: ['$approvedQuantity', 0] }, 0] }, '$approvedQuantity', '$requestedQuantity'] }, { $ifNull: ['$issuedQuantity', 0] }] }, 0] } } },
      { $group: {
        _id: '$item',
        reservedQuantity: { $sum: { $cond: [{ $in: ['$requestRecord.status', reservationStatuses] }, '$remainingQuantity', 0] } },
        pendingRequestQuantity: { $sum: { $cond: [{ $in: ['$requestRecord.status', [REQUEST_STATUSES.PENDING_HEAD_APPROVAL, REQUEST_WORKFLOW_STATUSES.PENDING_HEAD_APPROVAL]] }, '$remainingQuantity', 0] } },
      } },
    ]);
    const demandByItem = new Map(openDemand.map((entry) => [entry._id.toString(), { reservedQuantity: entry.reservedQuantity, pendingRequestQuantity: entry.pendingRequestQuantity }]));
    const availableAssets = await Asset.aggregate([
      { $match: { item: { $in: activeItems.filter((entry) => entry.materialType === 'non_consumable').map((entry) => entry._id) }, status: 'available', isActive: true, assignedTo: null, request: null } },
      { $group: { _id: '$item', quantity: { $sum: 1 } } },
    ]);
    const assetsByItem = new Map(availableAssets.map((entry) => [entry._id.toString(), entry.quantity]));
    const categoryIds = [...new Map(activeItems.filter((entry) => entry.materialType === 'consumable' && entry.category).map((entry) => [entry.category.toString(), entry.category])).values()];
    const alternativeItems = categoryIds.length ? await Item.find({ isActive: true, materialType: 'consumable', category: { $in: categoryIds }, _id: { $nin: normalizedItems.map((entry) => entry.item) } }).select('_id category').lean() : [];
    const alternativeInventory = alternativeItems.length ? await Inventory.find({ item: { $in: alternativeItems.map((entry) => entry._id) } }).select('item quantityOnHand').lean() : [];
    const alternativeStock = new Map(alternativeInventory.map((entry) => [entry.item.toString(), Number(entry.quantityOnHand || 0)]));
    const alternativesByCategory = new Map();
    for (const alternative of alternativeItems) {
      const categoryId = alternative.category.toString();
      const availableToIssue = Math.max(0, (alternativeStock.get(alternative._id.toString()) || 0) - (demandByItem.get(alternative._id.toString())?.reservedQuantity || 0));
      const entries = alternativesByCategory.get(categoryId) || [];
      entries.push({ item: alternative._id, availableQuantity: availableToIssue });
      alternativesByCategory.set(categoryId, entries);
    }
    const availabilitySnapshot = normalizedItems.map((entry) => {
      const catalogItem = itemById.get(entry.item.toString());
      const inventory = inventoryByItem.get(entry.item.toString());
      const demand = demandByItem.get(entry.item.toString()) || { reservedQuantity: 0, pendingRequestQuantity: 0 };
      const unavailableQuantity = Number(inventory?.damagedQuantity || 0) + Number(inventory?.underRepairQuantity || 0) + Number(inventory?.quarantinedQuantity || 0);
      const physicalStock = catalogItem.materialType === 'non_consumable'
        ? Number(assetsByItem.get(entry.item.toString()) || 0)
        : Number(inventory?.quantityOnHand || 0) + unavailableQuantity;
      const availableToIssue = catalogItem.materialType === 'non_consumable'
        ? Number(assetsByItem.get(entry.item.toString()) || 0)
        : Math.max(0, Number(inventory?.quantityOnHand || 0) - demand.reservedQuantity);
      const shortageQuantity = Math.max(0, entry.requestedQuantity - availableToIssue);
      const alternatives = shortageQuantity && catalogItem.materialType === 'consumable'
        ? (alternativesByCategory.get(catalogItem.category?.toString()) || []).filter((alternative) => alternative.availableQuantity >= entry.requestedQuantity).slice(0, 3)
        : [];
      return {
        item: entry.item,
        requestedQuantity: entry.requestedQuantity,
        physicalStock,
        reservedQuantity: demand.reservedQuantity,
        pendingRequestQuantity: demand.pendingRequestQuantity,
        unavailableQuantity,
        availableToIssue,
        shortageQuantity,
        recommendation: shortageQuantity ? alternatives.length ? 'alternative_available' : 'continue_waiting_or_source' : 'available',
        alternatives,
        checkedAt: new Date(),
      };
    });
    const shortages = availabilitySnapshot.filter((entry) => entry.shortageQuantity > 0);
    const responsibleHead = await findResponsibleHead(req.user.department);
    if (!responsibleHead) return res.status(409).json({ success: false, message: `No active Head is assigned to the ${req.user.department} department.` });
    const request = await MaterialRequest.create({ requestCode, requestTitle: String(requestTitle || requestPurpose).trim(), requester: req.user._id, department: req.user.department, responsibleHead: responsibleHead._id, items: [], availabilitySnapshot, priority: priority || 'Medium', purpose: requestPurpose, requestType, activity, sourceLocation, deliveryLocation, costCenter, contactPhone: normalizedContactPhone, justification, requestDate: requestDate || undefined, requiredDate: requiredDate || undefined, status: REQUEST_WORKFLOW_STATUSES.PENDING_HEAD_APPROVAL, logs: [{ action: 'Request submitted for Head approval', performedBy: req.user._id, toStatus: REQUEST_WORKFLOW_STATUSES.PENDING_HEAD_APPROVAL }] });
    const requestItems = await RequestItem.create(normalizedItems.map((entry) => ({ ...entry, request: request._id })));
    request.items = requestItems.map((entry) => entry._id);
    await request.save();
    await AuditLog.create({ actor: req.user._id, actorRole: req.user.role, actorDepartment: req.user.department, action: 'consumable.request_created', entity: 'MaterialRequest', entityId: request._id, newValue: { department: request.department, responsibleHead: responsibleHead._id, status: request.status, availabilitySnapshot } });
    const populated = await request.populate([{ path: 'requester', select: 'name email department' }, { path: 'responsibleHead', select: 'name email employeeId department' }, { path: 'items', populate: { path: 'item', select: 'name code unit' } }]);
    const shortageMessage = shortages.length
      ? ` Stock check: ${shortages.map((entry) => `${entry.availableToIssue} available for ${entry.requestedQuantity} requested`).join('; ')}. The Head may continue it as a wait-for-stock request or select a suggested alternative.`
      : '';
    await notifyWorkflowNotification({
      type: 'request_submitted',
      title: 'Request needs your approval',
      message: `${request.requestCode} requires your department approval.${shortageMessage}`,
      userId: responsibleHead._id,
      senderId: req.user._id,
      requestId: request._id,
      dedupeKey: `material-request:${request._id}:submitted`,
    });
    res.status(201).json({ success: true, data: { ...requestView(populated), availabilitySnapshot } });
  } catch (error) {
    if (error.code === 11000) return res.status(409).json({ success: false, message: 'That Request No. is already in use. Please submit again with a new request number.' });
    res.status(400).json({ success: false, message: error.message });
  }
};

const requestFields = ['requestTitle', 'purpose', 'requestType', 'activity', 'sourceLocation', 'deliveryLocation', 'costCenter', 'contactPhone', 'justification', 'priority', 'requiredDate'];

export const updateRequest = async (req, res) => {
  try {
    const request = await MaterialRequest.findOne({ _id: req.params.id, requester: req.user._id });
    if (!request) return res.status(404).json({ success: false, message: 'Request not found.' });
    if (![REQUEST_STATUSES.DRAFT, REQUEST_STATUSES.PENDING_CLERK_VERIFICATION, REQUEST_STATUSES.RETURNED_FOR_CORRECTION].includes(request.status)) return res.status(409).json({ success: false, message: 'This request can no longer be edited.' });
    for (const field of requestFields) if (req.body[field] !== undefined) request[field] = req.body[field];
    if (req.body.contactPhone !== undefined) {
      const phoneError = validateEthiopianPhone(req.body.contactPhone);
      if (phoneError) return res.status(400).json({ success: false, message: phoneError });
      request.contactPhone = normalizeEthiopianPhone(req.body.contactPhone);
    }
    if (!Array.isArray(req.body.items) || !req.body.items.length) return res.status(400).json({ success: false, message: 'At least one item is required.' });
    const normalizedItems = req.body.items.map((entry) => ({ item: entry.item || entry.itemId, requestedQuantity: Number(entry.quantity || entry.requestedQuantity), remarks: entry.remarks }));
    if (normalizedItems.some((entry) => !mongoose.isValidObjectId(entry.item) || !Number.isInteger(entry.requestedQuantity) || entry.requestedQuantity < 1)) return res.status(400).json({ success: false, message: 'Each item must include a valid item and positive integer quantity.' });
    const activeItems = await Item.find({ _id: { $in: normalizedItems.map((entry) => entry.item) }, isActive: true }).select('_id');
    if (activeItems.length !== new Set(normalizedItems.map((entry) => entry.item.toString())).size) return res.status(400).json({ success: false, message: 'Every requested item must be active.' });
    await RequestItem.deleteMany({ request: request._id });
    const requestItems = await RequestItem.create(normalizedItems.map((entry) => ({ ...entry, request: request._id })));
    request.items = requestItems.map((entry) => entry._id);
    request.logs.push({ action: 'Requester edited request', performedBy: req.user._id });
    await request.save();
    await AuditLog.create({ actor: req.user._id, actorRole: req.user.role, actorDepartment: req.user.department, action: 'request.updated', entity: 'MaterialRequest', entityId: request._id, newValue: { status: request.status, itemCount: requestItems.length } });
    const populated = await request.populate([{ path: 'requester', select: 'name email department' }, { path: 'items', populate: { path: 'item', select: 'name code unit' } }]);
    res.json({ success: true, data: requestView(populated) });
  } catch (error) { res.status(error.statusCode || 400).json({ success: false, message: error.message }); }
};

export const submitRequest = async (req, res) => {
  try {
    const request = await MaterialRequest.findOne({ _id: req.params.id, requester: req.user._id });
    if (!request) return res.status(404).json({ success: false, message: 'Request not found.' });
    requireTransition(request, REQUEST_STATUSES.PENDING_HEAD_APPROVAL, { actor: req.user });
    if (!req.user.department) return res.status(400).json({ success: false, message: 'Your account has no department assigned.' });
    const responsibleHead = await findResponsibleHead(req.user.department);
    if (!responsibleHead) return res.status(409).json({ success: false, message: `No active Head is assigned to the ${req.user.department} department.` });
    request.department = req.user.department;
    request.responsibleHead = responsibleHead._id;
    request.status = REQUEST_STATUSES.PENDING_HEAD_APPROVAL;
    request.logs.push({ action: 'Requester submitted request for Head approval', performedBy: req.user._id });
    await request.save();
    await AuditLog.create({ actor: req.user._id, actorRole: req.user.role, actorDepartment: req.user.department, action: 'request.submitted', entity: 'MaterialRequest', entityId: request._id, newValue: { status: request.status } });
    await notifyWorkflowNotification({
      type: 'request_submitted',
      title: 'Request needs your approval',
      message: `${request.requestCode} requires your department approval.`,
      userId: responsibleHead._id,
      senderId: req.user._id,
      requestId: request._id,
      dedupeKey: `material-request:${request._id}:submitted`,
    });
    res.json({ success: true, data: requestView(request) });
  } catch (error) { res.status(error.statusCode || 400).json({ success: false, message: error.message }); }
};

export const cancelRequest = async (req, res) => {
  try {
    const request = await MaterialRequest.findOne({ _id: req.params.id, requester: req.user._id });
    if (!request) return res.status(404).json({ success: false, message: 'Request not found.' });
    requireTransition(request, REQUEST_STATUSES.CANCELLED, { actor: req.user });
    const previousStatus = request.status;
    request.status = REQUEST_STATUSES.CANCELLED;
    request.logs.push({ action: 'Requester cancelled request', performedBy: req.user._id });
    await request.save();
    await AuditLog.create({ actor: req.user._id, actorRole: req.user.role, actorDepartment: req.user.department, action: 'request.cancelled', entity: 'MaterialRequest', entityId: request._id, previousValue: { status: previousStatus }, newValue: { status: request.status }, description: req.body.reason });
    notifyStatusChange(request._id, request.status, request);
    res.json({ success: true, data: requestView(request) });
  } catch (error) { res.status(error.statusCode || 400).json({ success: false, message: error.message }); }
};

export const acknowledgeRequestReceipt = async (req, res) => {
  try {
    const request = await MaterialRequest.findOne({
      _id: req.params.id,
      requester: req.user._id,
      status: { $in: [REQUEST_WORKFLOW_STATUSES.FULLY_ISSUED, REQUEST_STATUSES.COMPLETED] },
    });
    if (!request) return res.status(409).json({ success: false, message: 'Only a fully issued request can be acknowledged as received.' });
    if (request.receivedAt) return res.status(409).json({ success: false, message: 'Receipt has already been acknowledged.' });
    const previousStatus = request.status;
    if (previousStatus === REQUEST_WORKFLOW_STATUSES.FULLY_ISSUED) {
      requireTransition(request, REQUEST_WORKFLOW_STATUSES.COMPLETED, { actor: req.user });
      request.status = REQUEST_WORKFLOW_STATUSES.COMPLETED;
      request.completedAt = new Date();
    }
    request.receivedAt = new Date();
    request.receivedBy = req.user._id;
    request.receiptNotes = String(req.body.notes || '').trim().slice(0, 500);
    request.logs.push({ action: 'Requester acknowledged material receipt', performedBy: req.user._id, fromStatus: previousStatus, toStatus: request.status, comments: request.receiptNotes });
    await request.save();
    await AuditLog.create({ actor: req.user._id, actorRole: req.user.role, actorDepartment: req.user.department, action: 'request.receipt_acknowledged', entity: 'MaterialRequest', entityId: request._id, newValue: { receivedAt: request.receivedAt, receiptNotes: request.receiptNotes } });
    await notifyWorkflowNotification({
      type: 'request_completed',
      title: 'Material request completed',
      message: `${request.requestCode} was received and marked completed.`,
      userIds: [request.responsibleHead, request.authorizedBy, request.clerkConfirmedBy, request.assignedStorekeeper],
      senderId: req.user._id,
      requestId: request._id,
      dedupeKey: `material-request:${request._id}:completed`,
    });
    res.json({ success: true, data: requestView(request) });
  } catch (error) { res.status(error.statusCode || 400).json({ success: false, message: error.message }); }
};

export const approveOrRejectRequest = async (req, res) => {
  try {
    const { status } = req.body;
    const approved = status === 'Approved' || status === REQUEST_WORKFLOW_STATUSES.PENDING_PROPERTY_ADMIN_AUTHORIZATION;
    const rejected = status === 'Rejected' || status === REQUEST_WORKFLOW_STATUSES.REJECTED_BY_HEAD;
    if (!approved && !rejected) return res.status(400).json({ success: false, message: 'Invalid approval status.' });
    const request = await MaterialRequest.findOne({ _id: req.params.id, department: req.user.department, responsibleHead: req.user._id });
    if (!request) return res.status(403).json({ success: false, message: 'You can only review requests assigned to your department head account.' });
    if (![REQUEST_WORKFLOW_STATUSES.PENDING_HEAD_APPROVAL, REQUEST_STATUSES.PENDING_HEAD_APPROVAL].includes(request.status)) return res.status(409).json({ success: false, message: 'This request is no longer awaiting Department Head approval.' });
    const comments = typeof req.body.comments === 'string' ? req.body.comments.trim() : '';
    const rejectionReason = typeof req.body.rejectionReason === 'string' ? req.body.rejectionReason.trim() : '';
    if (rejected && !rejectionReason) return res.status(400).json({ success: false, message: 'A rejection reason is required.' });
    const workflowSettings = await getSystemSetting('workflow');
    if (workflowSettings.requireApprovalRemarks && !comments && !rejectionReason) return res.status(400).json({ success: false, message: 'Remarks are required for this approval decision.' });
    const nextStatus = approved ? REQUEST_WORKFLOW_STATUSES.PENDING_PROPERTY_ADMIN_AUTHORIZATION : REQUEST_WORKFLOW_STATUSES.REJECTED_BY_HEAD;
    const previousStatus = request.status;
    requireTransition(request, nextStatus, { actor: req.user, department: req.user.department });
    const requestItems = await RequestItem.find({ request: request._id });
    const quantityChanges = [];
    const decisionAt = new Date();
    if (approved) {
      for (const line of requestItems) {
        const approvedQuantity = req.body.approvedQuantities?.[line._id.toString()] ?? line.requestedQuantity;
        if (!Number.isInteger(Number(approvedQuantity)) || Number(approvedQuantity) <= 0 || Number(approvedQuantity) > line.requestedQuantity || Number(approvedQuantity) < line.issuedQuantity) return res.status(400).json({ success: false, message: 'Approved quantity must be positive, no greater than requested, and no less than already issued.' });
        quantityChanges.push({ id: line._id, requestedQuantity: line.requestedQuantity, oldApprovedQuantity: line.approvedQuantity, newApprovedQuantity: Number(approvedQuantity) });
        line.approvedBy = req.user._id;
        line.approvedAt = decisionAt;
        line.approvalComment = comments;
        line.approvedQuantity = Number(approvedQuantity);
        await line.save();
      }
    }
    request.status = nextStatus;
    request.approvalTrail.push({ approver: req.user._id, role: ROLES.HEAD, department: req.user.department, action: approved ? 'approve' : 'reject', previousStatus, newStatus: nextStatus, status: nextStatus, comments, rejectionReason: rejected ? rejectionReason : undefined, approvalDate: decisionAt });
    request.logs.push({ action: approved ? 'Head approved request' : 'Head rejected request', performedBy: req.user._id, fromStatus: previousStatus, toStatus: nextStatus, comments: comments || rejectionReason });
    if (approved) {
      request.headApprovedBy = req.user._id;
      request.headApprovedAt = decisionAt;
      request.headApprovalComments = comments;
    } else {
      request.headRejectedBy = req.user._id;
      request.headRejectedAt = decisionAt;
      request.headRejectionReason = rejectionReason;
      request.rejectedBy = req.user._id;
      request.rejectedAt = decisionAt;
      request.rejectionComments = rejectionReason;
    }
    await request.save();
    await AuditLog.create({ actor: req.user._id, actorRole: req.user.role, actorDepartment: req.user.department, action: approved ? 'request.quantity_approved' : 'request.rejected', entity: 'MaterialRequest', entityId: request._id, previousValue: { status: previousStatus, quantities: quantityChanges.map((change) => ({ id: change.id, requestedQuantity: change.requestedQuantity, approvedQuantity: change.oldApprovedQuantity })) }, newValue: { status: nextStatus, quantities: quantityChanges.map((change) => ({ id: change.id, requestedQuantity: change.requestedQuantity, approvedQuantity: change.newApprovedQuantity })) }, description: comments || rejectionReason });
    await Approval.create({ request: request._id, approver: req.user._id, approverRole: ROLES.HEAD, department: req.user.department, action: approved ? 'approve' : 'reject', previousStatus, newStatus: nextStatus, status: approved ? 'approved' : 'rejected', comments: comments || rejectionReason });
    await AuditLog.create({ actor: req.user._id, actorRole: req.user.role, actorDepartment: req.user.department, action: approved ? 'request.approve' : 'request.reject', entity: 'MaterialRequest', entityId: request._id, previousValue: { status: previousStatus }, newValue: { status: nextStatus }, description: comments || rejectionReason });
    const updated = await request.populate([{ path: 'requester', select: 'name email department' }, { path: 'items', populate: { path: 'item', select: 'name code unit materialType' } }]);
    notifyStatusChange(request._id, nextStatus, updated);
    const isApproved = approved;
    const quantitySummary = quantityChanges
      .filter((change) => Number(change.oldApprovedQuantity || 0) !== Number(change.newApprovedQuantity))
      .map((change) => {
        const line = updated.items?.find((item) => item._id.toString() === change.id.toString());
        return `${line?.item?.name || 'requested material'}: ${change.newApprovedQuantity} approved`;
      })
      .join(', ');
    const requesterMessage = isApproved
      ? `${request.requestCode} was approved by your Head${quantitySummary ? ` (${quantitySummary})` : ''}.${comments ? ` Comment: ${comments}` : ''}`
      : `${request.requestCode} was rejected by your Head. Reason: ${rejectionReason}${comments ? ` Comment: ${comments}` : ''}`;
    await notifyWorkflowNotification({
      type: isApproved ? 'request_approved' : 'request_rejected',
      title: isApproved ? 'Request approved by Head' : 'Request rejected by Head',
      message: requesterMessage,
      userId: request.requester,
      senderId: req.user._id,
      requestId: request._id,
      dedupeKey: `material-request:${request._id}:head-${isApproved ? 'approved' : 'rejected'}:requester`,
    });
    if (isApproved) {
      await notifyWorkflowNotification({
        type: 'request_approved',
        title: 'Request ready for authorization',
        message: `${request.requestCode} was approved by the Head and is ready for property authorization.`,
        roles: [ROLES.PROPERTY_ADMIN],
        senderId: req.user._id,
        requestId: request._id,
        dedupeKey: `material-request:${request._id}:head-approved:property-admin`,
      });
    }
    res.json({ success: true, data: requestView(updated) });
  } catch (error) { res.status(error.statusCode || 400).json({ success: false, message: error.message }); }
};

export const authorizeRequest = async (req, res) => {
  try {
    if (req.user.role !== ROLES.PROPERTY_ADMIN) return res.status(403).json({ success: false, message: 'Only authorized Property Admin users may authorize requests.' });
    const request = await MaterialRequest.findById(req.params.id);
    if (!request) return res.status(404).json({ success: false, message: 'Request not found.' });
    const comments = typeof req.body.comments === 'string' ? req.body.comments.trim() : '';
    const workflowSettings = await getSystemSetting('workflow');
    if (workflowSettings.requireApprovalRemarks && !comments) return res.status(400).json({ success: false, message: 'Remarks are required for authorization.' });
    const nextStatus = REQUEST_WORKFLOW_STATUSES.PENDING_CLERK_PRINTING;
    requireTransition(request, nextStatus, { actor: req.user });
    const previousStatus = request.status;
    const authorizationAt = new Date();
    request.status = nextStatus;
    request.authorizedBy = req.user._id;
    request.authorizedAt = authorizationAt;
    request.authorizationComments = comments;
    request.approvalTrail.push({ approver: req.user._id, role: ROLES.PROPERTY_ADMIN, action: 'authorize', previousStatus, newStatus: nextStatus, status: 'approved', comments, approvalDate: authorizationAt });
    request.logs.push({ action: 'Property Administrator authorized request', performedBy: req.user._id, fromStatus: previousStatus, toStatus: nextStatus, comments });
    await request.save();
    await Approval.create({ request: request._id, approver: req.user._id, approverRole: ROLES.PROPERTY_ADMIN, action: 'authorize', previousStatus, newStatus: nextStatus, status: 'approved', comments });
    await AuditLog.create({ actor: req.user._id, actorRole: req.user.role, actorDepartment: req.user.department, action: 'request.authorize', entity: 'MaterialRequest', entityId: request._id, previousValue: { status: previousStatus }, newValue: { status: nextStatus }, description: comments });
    notifyStatusChange(request._id, request.status, request);
    await notifyWorkflowNotification({
      type: 'request_authorized',
      title: 'Request authorized by Property Admin',
      message: `${request.requestCode} was authorized by Property Administration and is now waiting for Clerk printing.${comments ? ` Comment: ${comments}` : ''}`,
      userId: request.requester,
      senderId: req.user._id,
      requestId: request._id,
      dedupeKey: `material-request:${request._id}:property-authorized:requester`,
    });
    await notifyWorkflowNotification({
      type: 'request_authorized',
      title: 'Request ready for Clerk processing',
      message: `${request.requestCode} is authorized and ready for Clerk printing.`,
      roles: [ROLES.CLERK],
      senderId: req.user._id,
      requestId: request._id,
      dedupeKey: `material-request:${request._id}:property-authorized:clerks`,
    });
    const updated = await request.populate([
      { path: 'requester', select: 'name email employeeId department' },
      { path: 'responsibleHead', select: 'name email employeeId department' },
      { path: 'headApprovedBy', select: 'name email employeeId' },
      { path: 'approvalTrail.approver', select: 'name role employeeId' },
      { path: 'items', populate: { path: 'item', select: 'name code unit materialType unitCost' } },
    ]);
    res.json({ success: true, data: requestView(updated) });
  } catch (error) { res.status(error.statusCode || 400).json({ success: false, message: error.message }); }
};

export const rejectPropertyAdminAuthorization = async (req, res) => {
  try {
    if (req.user.role !== ROLES.PROPERTY_ADMIN) return res.status(403).json({ success: false, message: 'Only authorized Property Admin users may reject requests.' });
    const rejectionReason = typeof req.body.rejectionReason === 'string' ? req.body.rejectionReason.trim() : '';
    const comments = typeof req.body.comments === 'string' ? req.body.comments.trim() : '';
    if (!rejectionReason) return res.status(400).json({ success: false, message: 'A rejection reason is required.' });
    const request = await MaterialRequest.findById(req.params.id);
    if (!request) return res.status(404).json({ success: false, message: 'Request not found.' });
    const previousStatus = request.status;
    requireTransition(request, REQUEST_WORKFLOW_STATUSES.REJECTED_BY_PROPERTY_ADMIN, { actor: req.user });
    request.status = REQUEST_WORKFLOW_STATUSES.REJECTED_BY_PROPERTY_ADMIN;
    request.rejectedBy = req.user._id;
    const rejectionAt = new Date();
    request.rejectedAt = rejectionAt;
    request.rejectionComments = rejectionReason;
    request.approvalTrail.push({ approver: req.user._id, role: ROLES.PROPERTY_ADMIN, action: 'reject', previousStatus, newStatus: request.status, status: 'rejected', comments, rejectionReason, approvalDate: rejectionAt });
    const decisionNotes = `Reason: ${rejectionReason}${comments ? ` Comment: ${comments}` : ''}`;
    request.logs.push({ action: 'Property Administrator rejected request', performedBy: req.user._id, fromStatus: previousStatus, toStatus: request.status, comments: decisionNotes });
    await request.save();
    await Approval.create({ request: request._id, approver: req.user._id, approverRole: ROLES.PROPERTY_ADMIN, action: 'reject', previousStatus, newStatus: request.status, status: 'rejected', comments: decisionNotes });
    await AuditLog.create({ actor: req.user._id, actorRole: req.user.role, actorDepartment: req.user.department, action: 'request.authorization_rejected', entity: 'MaterialRequest', entityId: request._id, previousValue: { status: previousStatus }, newValue: { status: request.status }, description: decisionNotes });
    await notifyWorkflowNotification({
      type: 'request_rejected',
      title: 'Request rejected by Property Admin',
      message: `${request.requestCode} was rejected by Property Administration. ${decisionNotes}`,
      userId: request.requester,
      senderId: req.user._id,
      requestId: request._id,
      dedupeKey: `material-request:${request._id}:property-rejected:requester`,
    });
    const departmentHead = request.responsibleHead || await findResponsibleHead(request.department);
    await notifyWorkflowNotification({
      type: 'request_rejected',
      title: 'Property Admin rejected a department request',
      message: `${request.requestCode} from ${request.department} was rejected by Property Administration. ${decisionNotes}`,
      ...(departmentHead ? { userId: departmentHead._id || departmentHead } : { roles: [ROLES.HEAD], department: request.department }),
      senderId: req.user._id,
      requestId: request._id,
      dedupeKey: `material-request:${request._id}:property-rejected:head`,
    });
    const updated = await request.populate([
      { path: 'requester', select: 'name email employeeId department' },
      { path: 'responsibleHead', select: 'name email employeeId department' },
      { path: 'headApprovedBy', select: 'name email employeeId' },
      { path: 'approvalTrail.approver', select: 'name role employeeId' },
      { path: 'items', populate: { path: 'item', select: 'name code unit materialType unitCost' } },
    ]);
    res.json({ success: true, data: requestView(updated) });
  } catch (error) { res.status(error.statusCode || 400).json({ success: false, message: error.message }); }
};

export const assignClerk = async (req, res) => {
  try {
    const assigneeId = req.body.storekeeperId;
    const request = await MaterialRequest.findById(req.params.id);
    if (!request || !assigneeId) return res.status(400).json({ success: false, message: 'Request and storekeeperId are required.' });
    if (!DEPARTMENTS.includes(request.department)) return res.status(400).json({ success: false, message: 'The request has an invalid department and cannot be assigned.' });
    const assignee = await User.findOne({ _id: assigneeId, role: ROLES.STOREKEEPER, department: 'Store', status: 'active', isActive: true });
    if (!assignee) return res.status(400).json({ success: false, message: 'The assigned user must be an active storekeeper.' });
    const isNewWorkflow = request.status === REQUEST_WORKFLOW_STATUSES.PENDING_CLERK_PRINTING;
    if (!isNewWorkflow && (request.status !== REQUEST_STATUSES.AUTHORIZED || !request.clerkVerifiedAt)) return res.status(409).json({ success: false, message: 'Only an authorized and Clerk-verified request can be assigned.' });
    const previousStatus = request.status;
    request.assignedStorekeeper = assigneeId;
    request.assignedAt = new Date();
    if (!isNewWorkflow) request.status = REQUEST_STATUSES.ASSIGNED;
    request.logs.push({ action: 'Storekeeper assigned', performedBy: req.user._id, fromStatus: previousStatus, toStatus: request.status });
    await request.save();
    await AuditLog.create({ actor: req.user._id, actorRole: req.user.role, actorDepartment: req.user.department, action: 'request.assigned', entity: 'MaterialRequest', entityId: request._id, previousValue: { status: previousStatus, assignedStorekeeper: null }, newValue: { status: request.status, assignedStorekeeper: assigneeId }, description: `Assigned to ${assignee.name}` });
    notifyStatusChange(request._id, request.status, request);
    await notifyWorkflowNotification({
      type: 'request_assigned',
      title: 'Request assigned',
      message: `${request.requestCode} has been assigned to you.`,
      userId: assigneeId,
      senderId: req.user._id,
      requestId: request._id,
      dedupeKey: `material-request:${request._id}:storekeeper-assigned:${assigneeId}`,
    });
    res.json({ success: true, data: requestView(request) });
  } catch (error) { res.status(error.statusCode || 400).json({ success: false, message: error.message }); }
};

export const printRequestForStorekeeper = async (req, res) => {
  try {
    const request = await MaterialRequest.findById(req.params.id)
      .populate('requester', 'name email employeeId department')
      .populate('responsibleHead', 'name email employeeId')
      .populate('headApprovedBy', 'name email employeeId')
      .populate('authorizedBy', 'name email employeeId')
      .populate('assignedStorekeeper', 'name email employeeId')
      .populate('approvalTrail.approver', 'name role employeeId')
      .populate({ path: 'items', populate: { path: 'item', select: 'name code unit materialType unitCost' } });
    if (!request) return res.status(404).json({ success: false, message: 'Request not found.' });
    if (!request.authorizedBy) return res.status(403).json({ success: false, message: 'Only requests authorized by Property Admin can be printed.' });
    if (request.status === REQUEST_WORKFLOW_STATUSES.PENDING_STOREKEEPER_PROCESSING && request.printDocument) {
      const existing = await Document.findOne({ _id: request.printDocument, reference: request._id, referenceModel: 'MaterialRequest', 'metadata.type': 'request_pick_list' });
      if (!existing) return res.status(409).json({ success: false, message: 'The saved official form is unavailable.' });
      return res.type(existing.fileType || 'application/pdf').sendFile(existing.filePath);
    }
    if (request.status !== REQUEST_WORKFLOW_STATUSES.PENDING_CLERK_PRINTING) return res.status(409).json({ success: false, message: 'Only an authorized request awaiting Clerk printing can be printed.' });
    if (!request.assignedStorekeeper) return res.status(409).json({ success: false, message: 'Assign a Storekeeper before printing the request.' });

    const clerk = await User.findById(req.user._id).select('name');
    const pdf = await generateRequestPickListPDF({ request, clerk });
    request.printPreviewedAt = new Date();
    await request.save();
    res.type(pdf.fileType).sendFile(pdf.filePath);
  } catch (error) { res.status(error.statusCode || 400).json({ success: false, message: error.message }); }
};

export const confirmRequestPrint = async (req, res) => {
  try {
    const request = await MaterialRequest.findById(req.params.id)
      .populate('requester', 'name email employeeId department')
      .populate('responsibleHead', 'name email employeeId')
      .populate('headApprovedBy', 'name email employeeId')
      .populate('authorizedBy', 'name email employeeId')
      .populate('assignedStorekeeper', 'name email employeeId')
      .populate('approvalTrail.approver', 'name role employeeId')
      .populate({ path: 'items', populate: { path: 'item', select: 'name code unit materialType unitCost' } });
    if (!request) return res.status(404).json({ success: false, message: 'Request not found.' });
    if (!request.authorizedBy) return res.status(403).json({ success: false, message: 'Only requests authorized by Property Admin can be confirmed.' });
    if (request.status !== REQUEST_WORKFLOW_STATUSES.PENDING_CLERK_PRINTING) return res.status(409).json({ success: false, message: 'This request is not awaiting Clerk print confirmation.' });
    if (!request.assignedStorekeeper) return res.status(409).json({ success: false, message: 'Assign a Storekeeper before confirming the printed request.' });
    if (!request.printPreviewedAt) return res.status(409).json({ success: false, message: 'Preview the official form before confirming that it was printed.' });

    const nextStatus = REQUEST_WORKFLOW_STATUSES.PENDING_STOREKEEPER_PROCESSING;
    requireTransition(request, nextStatus, { actor: req.user });
    const clerk = await User.findById(req.user._id).select('name');
    const pdf = await generateRequestPickListPDF({ request, clerk });
    let document;
    try {
      [document] = await Document.create([{
        fileName: pdf.fileName,
        originalName: pdf.fileName,
        filePath: pdf.filePath,
        fileType: pdf.fileType,
        fileSize: pdf.fileSize,
        reference: request._id,
        referenceModel: 'MaterialRequest',
        uploadedBy: req.user._id,
        metadata: pdf.metadata,
      }]);
    } catch (error) {
      if (error.code !== 11000) throw error;
      document = await Document.findOne({ reference: request._id, referenceModel: 'MaterialRequest', 'metadata.type': 'request_pick_list' });
      if (!document) throw error;
    }

    const confirmedAt = new Date();
    const confirmedRequest = await MaterialRequest.findOneAndUpdate(
      {
        _id: request._id,
        status: REQUEST_WORKFLOW_STATUSES.PENDING_CLERK_PRINTING,
        authorizedBy: { $exists: true, $ne: null },
        printPreviewedAt: { $exists: true, $ne: null },
        clerkConfirmedAt: null,
      },
      {
        $set: {
          status: nextStatus,
          clerkConfirmedBy: req.user._id,
          clerkConfirmedAt: confirmedAt,
          clerkVerifiedBy: req.user._id,
          clerkVerifiedAt: confirmedAt,
          printedBy: req.user._id,
          printedAt: confirmedAt,
          printDocument: document._id,
        },
        $push: {
          logs: {
            action: 'Clerk confirmed the official request form was printed',
            performedBy: req.user._id,
            fromStatus: request.status,
            toStatus: nextStatus,
            timestamp: confirmedAt,
          },
        },
      },
      { new: true, runValidators: true },
    );
    if (!confirmedRequest) return res.status(409).json({ success: false, message: 'This request has already been confirmed or is no longer awaiting Clerk confirmation.' });

    await AuditLog.create({
      actor: req.user._id,
      actorRole: req.user.role,
      actorDepartment: req.user.department,
      action: 'request.pick_list_print_confirmed',
      entity: 'MaterialRequest',
      entityId: request._id,
      previousValue: { status: request.status },
      newValue: { status: nextStatus, documentId: document._id, clerkConfirmedAt: confirmedAt },
    });
    await notifyWorkflowNotification({
      type: 'request_assigned',
      title: 'Request ready for Storekeeper processing',
      message: `${request.requestCode} has been printed and is ready for Storekeeper processing.`,
      userId: request.assignedStorekeeper._id || request.assignedStorekeeper,
      senderId: req.user._id,
      requestId: request._id,
      dedupeKey: `material-request:${request._id}:clerk-confirmed`,
    });

    await confirmedRequest.populate([
      { path: 'requester', select: 'name email employeeId department' },
      { path: 'responsibleHead', select: 'name email employeeId' },
      { path: 'headApprovedBy', select: 'name email employeeId' },
      { path: 'authorizedBy', select: 'name email employeeId' },
      { path: 'clerkConfirmedBy', select: 'name email employeeId' },
      { path: 'assignedStorekeeper', select: 'name email employeeId' },
      { path: 'approvalTrail.approver', select: 'name role employeeId' },
      { path: 'items', populate: { path: 'item', select: 'name code unit materialType unitCost' } },
    ]);
    res.json({ success: true, data: requestView(confirmedRequest) });
  } catch (error) { res.status(error.statusCode || 400).json({ success: false, message: error.message }); }
};

export const markReadyForDispatch = async (req, res) => {
  try {
    const request = await MaterialRequest.findById(req.params.id);
    if (!request) return res.status(404).json({ success: false, message: 'Request not found.' });
    if (!request.assignedStorekeeper || request.assignedStorekeeper.toString() !== req.user._id.toString()) return res.status(403).json({ success: false, message: 'Only the assigned storekeeper can prepare this request.' });
    if (!request.authorizedBy || !request.clerkConfirmedAt) return res.status(403).json({ success: false, message: 'Only requests confirmed by the Clerk can be processed.' });
    if (request.status === REQUEST_WORKFLOW_STATUSES.PENDING_STOREKEEPER_PROCESSING) {
      if (!request.processingStartedAt) {
        request.processingStartedAt = new Date();
        request.logs.push({ action: 'Storekeeper started processing the request', performedBy: req.user._id, fromStatus: request.status, toStatus: request.status });
        await request.save();
      }
      return res.json({ success: true, data: requestView(request) });
    }
    requireTransition(request, REQUEST_STATUSES.READY_FOR_ISSUE, { actor: req.user });
    request.status = REQUEST_STATUSES.READY_FOR_ISSUE;
    request.logs.push({ action: 'Request marked ready for issue', performedBy: req.user._id });
    await request.save();
    notifyStatusChange(request._id, REQUEST_STATUSES.READY_FOR_ISSUE, request);
    res.json({ success: true, data: requestView(request) });
  } catch (error) { res.status(error.statusCode || 400).json({ success: false, message: error.message }); }
};

export const issueItemsAndDeductStock = async (req, res) => {
  const session = await mongoose.startSession();
  const supportsTransactions = mongoose.connection.getClient().topology?.description?.type !== 'Single';
  if (supportsTransactions) session.startTransaction();
  try {
    const workflowSettings = await getSystemSetting('workflow');
    const issuanceKey = req.get('Idempotency-Key')?.trim();
    if (!issuanceKey || issuanceKey.length < 8 || issuanceKey.length > 128) {
      throw Object.assign(new Error('A valid Idempotency-Key header is required for material issuance.'), { statusCode: 400 });
    }
    const issuedQuantities = req.body.issuedQuantities ?? {};
    const unavailableQuantities = req.body.unavailableQuantities ?? {};
    if (!issuedQuantities || typeof issuedQuantities !== 'object' || Array.isArray(issuedQuantities)) throw Object.assign(new Error('Issued quantities must be provided as a material quantity map.'), { statusCode: 400 });
    if (!unavailableQuantities || typeof unavailableQuantities !== 'object' || Array.isArray(unavailableQuantities)) throw Object.assign(new Error('Unavailable quantities must be provided as a material quantity map.'), { statusCode: 400 });
    if (req.body.remarks !== undefined && typeof req.body.remarks !== 'string') throw Object.assign(new Error('Issuance remarks must be text.'), { statusCode: 400 });
    const remarks = String(req.body.remarks || '').trim();
    if (remarks.length > 500) throw Object.assign(new Error('Issuance remarks cannot exceed 500 characters.'), { statusCode: 400 });
    const issueBody = {
      issuedQuantities: Object.fromEntries(Object.entries(issuedQuantities).sort(([left], [right]) => left.localeCompare(right))),
      unavailableQuantities: Object.fromEntries(Object.entries(unavailableQuantities).sort(([left], [right]) => left.localeCompare(right))),
      remarks,
      assetIds: [...(Array.isArray(req.body.assetIds) ? req.body.assetIds : req.body.assetId ? [req.body.assetId] : [])].sort(),
    };
    const issuancePayloadHash = createHash('sha256').update(JSON.stringify(issueBody)).digest('hex');
    const request = await MaterialRequest.findById(req.params.id).populate('items').session(session);
    if (!request) throw Object.assign(new Error('Request not found.'), { statusCode: 404 });
    if (!request.assignedStorekeeper || request.assignedStorekeeper.toString() !== req.user._id.toString()) throw Object.assign(new Error('Only the assigned storekeeper can issue this request.'), { statusCode: 403 });
    if (!request.authorizedBy || !request.clerkConfirmedAt) throw Object.assign(new Error('Only requests confirmed by the Clerk can be issued.'), { statusCode: 403 });
    const priorIssuance = (request.issuanceHistory || []).find((entry) => entry.issuanceKey === issuanceKey);
    if (priorIssuance) {
      if (priorIssuance.payloadHash !== issuancePayloadHash) throw Object.assign(new Error('This Idempotency-Key was already used with a different issuance payload.'), { statusCode: 409 });
      const replayedTransactions = await StockTransaction.find({ reference: request._id, referenceModel: 'MaterialRequest', issuanceKey }).session(session);
      if (supportsTransactions) await session.commitTransaction();
      return res.json({ success: true, replayed: true, data: requestView(request), issuance: priorIssuance, transactions: replayedTransactions });
    }
    const existingTransactions = await StockTransaction.find({
      reference: request._id,
      referenceModel: 'MaterialRequest',
      issuanceKey,
    }).session(session);
    if (existingTransactions.length) {
      const expectedLineCount = Object.values(issueBody.issuedQuantities).filter((quantity) => Number(quantity) > 0).length || (issueBody.assetIds.length ? 1 : 0);
      if (existingTransactions.some((transaction) => transaction.issuancePayloadHash !== issuancePayloadHash)) {
        throw Object.assign(new Error('This Idempotency-Key was already used with a different issuance payload.'), { statusCode: 409 });
      }
      if (existingTransactions.length !== expectedLineCount) {
        throw Object.assign(new Error('A previous issuance with this Idempotency-Key is incomplete and requires review.'), { statusCode: 409 });
      }
      if (supportsTransactions) await session.commitTransaction();
      return res.json({ success: true, replayed: true, data: requestView(request), transactions: existingTransactions });
    }
    const newWorkflow = [
      REQUEST_WORKFLOW_STATUSES.PENDING_STOREKEEPER_PROCESSING,
      REQUEST_WORKFLOW_STATUSES.PARTIALLY_ISSUED,
    ].includes(request.status);
    const issuableStatuses = newWorkflow
      ? [REQUEST_WORKFLOW_STATUSES.PENDING_STOREKEEPER_PROCESSING, REQUEST_WORKFLOW_STATUSES.PARTIALLY_ISSUED]
      : [REQUEST_STATUSES.READY_FOR_ISSUE, REQUEST_STATUSES.PARTIALLY_ISSUED];
    if (!issuableStatuses.includes(request.status)) throw Object.assign(new Error('Only a request pending Storekeeper processing can be issued.'), { statusCode: 409 });

    const itemIds = request.items.map((line) => line.item);
    const itemRecords = await Item.find({ _id: { $in: itemIds } }).session(session).select('_id name code materialType');
    const materialTypes = new Map(itemRecords.map((item) => [item._id.toString(), item.materialType]));
    const requestMaterialTypes = [...new Set(request.items.map((line) => materialTypes.get(line.item.toString())).filter(Boolean))];
    if (requestMaterialTypes.length > 1) throw Object.assign(new Error('A request cannot mix consumable and non-consumable issue types.'), { statusCode: 400 });
    const issueMode = requestMaterialTypes[0];
    if (!issueMode || !['consumable', 'non_consumable'].includes(issueMode)) throw Object.assign(new Error('This request contains an invalid material type for issuance.'), { statusCode: 400 });

    const createdTransactions = [];
    if (issueMode === 'non_consumable') {
      if (!req.body.assetId && !req.body.assetIds) throw Object.assign(new Error('Non-consumable requests require a real available asset before issue can proceed.'), { statusCode: 409 });
      const selectedAssetIds = Array.isArray(req.body.assetIds) ? req.body.assetIds : [req.body.assetId];
      if (!selectedAssetIds.length || selectedAssetIds.some((id) => !id)) throw Object.assign(new Error('Non-consumable requests require a real available asset before issue can proceed.'), { statusCode: 409 });
      const assetList = await Asset.find({ _id: { $in: selectedAssetIds }, item: { $in: itemIds }, status: 'available', assignedTo: null, request: null }).session(session).lean();
      if (assetList.length !== selectedAssetIds.length) throw Object.assign(new Error('A real available asset is required for this non-consumable request.'), { statusCode: 409 });
      if (request.items.length !== 1) throw Object.assign(new Error('Non-consumable issuance supports one asset-linked item at a time.'), { statusCode: 409 });
      const line = request.items[0];
      const approvedQuantity = line.approvedQuantity ?? line.requestedQuantity;
      if (!Number.isInteger(line.requestedQuantity) || line.requestedQuantity < 1 || !Number.isInteger(approvedQuantity) || approvedQuantity < 1 || approvedQuantity > line.requestedQuantity || !Number.isInteger(line.issuedQuantity) || line.issuedQuantity < 0 || line.issuedQuantity > approvedQuantity) throw Object.assign(new Error('The request contains an invalid requested, approved, or issued quantity.'), { statusCode: 409 });
      if (approvedQuantity !== 1) throw Object.assign(new Error('Non-consumable asset requests must be approved for exactly one unit.'), { statusCode: 409 });
      if (line.issuedQuantity > 0) throw Object.assign(new Error('This asset has already been issued.'), { statusCode: 409 });

      if (!supportsTransactions) throw Object.assign(new Error('Material issuance requires MongoDB replica-set transactions to keep stock, requests, and transaction records consistent.'), { statusCode: 503 });
      const assetId = selectedAssetIds[0];
      const asset = await Asset.findOneAndUpdate({ _id: assetId, status: 'available', assignedTo: null, request: null }, {
        $set: { status: 'assigned', assignedTo: request.requester, assignedBy: req.user._id, assignedAt: new Date(), department: request.department, request: request._id },
        $push: { history: { action: 'issued', previousStatus: 'available', newStatus: 'assigned', assignedTo: request.requester, department: request.department, performedBy: req.user._id, request: request._id } }
      }, { returnDocument: 'after', runValidators: true, session });
      if (!asset) throw Object.assign(new Error('The selected asset is no longer available.'), { statusCode: 409 });

      line.issuedQuantity = approvedQuantity;
      await line.save({ session });
      const previousStatus = request.status;
      const nextStatus = newWorkflow ? REQUEST_WORKFLOW_STATUSES.FULLY_ISSUED : REQUEST_STATUSES.COMPLETED;
      requireTransition(request, nextStatus, { actor: req.user });
      request.status = nextStatus;
      request.issuedBy = req.user._id;
      request.issuedAt = new Date();
      if (!newWorkflow) request.completedAt = new Date();
      const issuedAt = new Date();
      request.issuanceHistory.push({
        issuanceKey,
        payloadHash: issuancePayloadHash,
        recordedBy: req.user._id,
        recordedAt: issuedAt,
        remarks,
        lines: [{
          requestItem: line._id,
          item: line.item,
          requestedQuantity: line.requestedQuantity,
          approvedQuantity,
          previouslyIssuedQuantity: 0,
          issuedQuantity: approvedQuantity,
          unavailableQuantity: 0,
          availableQuantity: approvedQuantity,
        }],
      });
      request.logs.push({ action: 'Non-consumable asset issued and assigned to requester', performedBy: req.user._id, fromStatus: previousStatus, toStatus: nextStatus, comments: remarks });
      await request.save({ session });
      const [transaction] = await StockTransaction.create([{ item: line.item, requestItem: line._id, itemType: 'non_consumable', transactionType: 'ISSUE', quantity: 1, quantityDelta: -1, previousQuantity: 0, newQuantity: 0, unavailableQuantity: 0, remarks, department: request.department, issuedTo: request.requester, reference: request._id, referenceModel: 'MaterialRequest', issuanceKey, issuancePayloadHash, performedBy: req.user._id, notes: [`Asset ${asset.assetTag} issued for ${request.requestCode}`, remarks].filter(Boolean).join(' · ') }], { session });
      createdTransactions.push(transaction);
      await AuditLog.create([{ actor: req.user._id, actorRole: req.user.role, actorDepartment: req.user.department, action: 'non_consumable.issue', entity: 'MaterialRequest', entityId: request._id, newValue: { status: request.status, assetId: asset._id, assetTag: asset.assetTag, issuedBy: req.user._id } }], { session });
      if (supportsTransactions) await session.commitTransaction();
      notifyStatusChange(request._id, request.status, request);
      await notifyWorkflowNotification({
        type: 'request_fully_issued',
        title: 'Asset issued',
        message: `${request.requestCode} asset was issued. The requester can acknowledge receipt.`,
        userId: request.requester,
        senderId: req.user._id,
        requestId: request._id,
        dedupeKey: `material-request:${request._id}:issuance:${issuanceKey}:requester`,
      });
      return res.json({ success: true, message: 'Asset issued successfully and assigned to the requester.', data: requestView(request), transactions: createdTransactions });
    }

    const consumableItems = await Item.find({ _id: { $in: itemIds }, materialType: 'consumable' }).session(session).select('_id');
    if (consumableItems.length !== new Set(itemIds.map((itemId) => itemId.toString())).size) throw Object.assign(new Error('Only consumable materials can be issued through this workflow.'), { statusCode: 400 });
    const requestLineIds = new Set(request.items.map((line) => line._id.toString()));
    if ([...Object.keys(issueBody.issuedQuantities), ...Object.keys(issueBody.unavailableQuantities)].some((lineId) => !requestLineIds.has(lineId))) {
      throw Object.assign(new Error('Issuance quantities may only reference materials on this request.'), { statusCode: 400 });
    }
    const issuancePlan = request.items.map((line) => {
      const allowedQuantity = line.approvedQuantity ?? line.requestedQuantity;
      const remainingQuantity = Math.max(allowedQuantity - line.issuedQuantity, 0);
      const quantity = Number(issueBody.issuedQuantities[line._id.toString()] ?? 0);
      if (!Number.isInteger(line.requestedQuantity) || line.requestedQuantity < 1 || !Number.isInteger(allowedQuantity) || allowedQuantity < 1 || allowedQuantity > line.requestedQuantity || !Number.isInteger(line.issuedQuantity) || line.issuedQuantity < 0 || line.issuedQuantity > allowedQuantity) throw Object.assign(new Error('The request contains an invalid requested, approved, or issued quantity.'), { statusCode: 409 });
      if (!Number.isInteger(quantity) || quantity < 0 || quantity > remainingQuantity) throw Object.assign(new Error('Issued quantity must be a non-negative integer within the approved remaining quantity.'), { statusCode: 400 });
      return { line, quantity, allowedQuantity, remainingQuantity };
    });
    const stockRecords = await Inventory.find({ item: { $in: itemIds } }).session(session);
    const stockByItem = new Map(stockRecords.map((stock) => [stock.item.toString(), stock]));
    const plannedByItem = issuancePlan.reduce((totals, plan) => {
      const itemId = plan.line.item.toString();
      const totalsForItem = totals.get(itemId) || { remainingQuantity: 0, issuedQuantity: 0 };
      totalsForItem.remainingQuantity += plan.remainingQuantity;
      totalsForItem.issuedQuantity += plan.quantity;
      totals.set(itemId, totalsForItem);
      return totals;
    }, new Map());
    const availableAfterIssueByItem = new Map();
    for (const [itemId, totals] of plannedByItem) {
      const availableStock = Math.max(Number(stockByItem.get(itemId)?.quantityOnHand || 0), 0);
      if (totals.issuedQuantity > availableStock) throw Object.assign(new Error(`Issued quantity cannot exceed the available inventory for this material (${availableStock}).`), { statusCode: 409 });
      availableAfterIssueByItem.set(itemId, availableStock - totals.issuedQuantity);
    }
    for (const plan of issuancePlan) {
      const itemId = plan.line.item.toString();
      const remainingAfterIssue = plan.remainingQuantity - plan.quantity;
      const availableForOtherLines = availableAfterIssueByItem.get(itemId) || 0;
      const additionalAvailable = Math.min(remainingAfterIssue, availableForOtherLines);
      availableAfterIssueByItem.set(itemId, availableForOtherLines - additionalAvailable);
      const availableQuantity = plan.quantity + additionalAvailable;
      const unavailableQuantity = plan.remainingQuantity - availableQuantity;
      const suppliedUnavailable = issueBody.unavailableQuantities[plan.line._id.toString()];
      if (suppliedUnavailable !== undefined && (!Number.isInteger(Number(suppliedUnavailable)) || Number(suppliedUnavailable) !== unavailableQuantity)) {
        throw Object.assign(new Error(`Unavailable quantity for ${plan.line.item} changed. Refresh the request and retry.`), { statusCode: 409 });
      }
      plan.availableQuantity = availableQuantity;
      plan.unavailableQuantity = unavailableQuantity;
    }
    const issuedLineCount = issuancePlan.filter(({ quantity }) => quantity > 0).length;
    const unavailableTotal = issuancePlan.reduce((total, plan) => total + plan.unavailableQuantity, 0);
    if (!issuedLineCount && !unavailableTotal) throw Object.assign(new Error('Issue a positive quantity or record materials that are unavailable.'), { statusCode: 400 });
    const previousStatus = request.status;
    const issuanceRecord = {
      issuanceKey,
      payloadHash: issuancePayloadHash,
      recordedBy: req.user._id,
      recordedAt: new Date(),
      remarks,
      lines: issuancePlan.map(({ line, quantity, allowedQuantity, unavailableQuantity, availableQuantity }) => ({
        requestItem: line._id,
        item: line.item,
        requestedQuantity: line.requestedQuantity,
        approvedQuantity: allowedQuantity,
        previouslyIssuedQuantity: line.issuedQuantity,
        issuedQuantity: quantity,
        unavailableQuantity,
        availableQuantity,
      })),
    };
    if (!issuedLineCount) {
      request.issuanceHistory.push(issuanceRecord);
      request.logs.push({
        action: 'Storekeeper recorded unavailable material quantities',
        performedBy: req.user._id,
        fromStatus: previousStatus,
        toStatus: previousStatus,
        comments: remarks || issuancePlan.map(({ line, unavailableQuantity }) => `${line.item}: ${unavailableQuantity} unavailable`).join('; '),
      });
      await request.save({ session });
      await AuditLog.create([{
        actor: req.user._id,
        actorRole: req.user.role,
        actorDepartment: req.user.department,
        action: 'consumable.unavailable_recorded',
        entity: 'MaterialRequest',
        entityId: request._id,
        newValue: { status: request.status, unavailableQuantity: unavailableTotal, remarks },
      }], { session });
      if (supportsTransactions) await session.commitTransaction();
      return res.json({
        success: true,
        message: 'Unavailable quantities were recorded. No inventory was issued and the request remains open.',
        data: requestView(request),
        issuance: issuanceRecord,
        transactions: [],
      });
    }
    const fullyIssued = issuancePlan.every(({ line, quantity }) => line.issuedQuantity + quantity >= (line.approvedQuantity ?? line.requestedQuantity));
    if (!fullyIssued && !workflowSettings.allowPartialIssue) throw Object.assign(new Error('Partial issue is disabled by the current workflow settings.'), { statusCode: 409 });
    const nextStatus = fullyIssued
      ? newWorkflow ? REQUEST_WORKFLOW_STATUSES.FULLY_ISSUED : REQUEST_STATUSES.ISSUED
      : newWorkflow ? REQUEST_WORKFLOW_STATUSES.PARTIALLY_ISSUED : REQUEST_STATUSES.PARTIALLY_ISSUED;
    requireTransition(request, nextStatus, { actor: req.user });
    const requestedStock = issuancePlan.reduce((totals, { line, quantity }) => {
      if (quantity > 0) totals.set(line.item.toString(), (totals.get(line.item.toString()) || 0) + quantity);
      return totals;
    }, new Map());
    for (const [itemId, quantity] of requestedStock) {
      if (!stockByItem.get(itemId) || stockByItem.get(itemId).quantityOnHand < quantity) throw Object.assign(new Error('Insufficient stock for one or more requested items.'), { statusCode: 409 });
    }
    if (!supportsTransactions) throw Object.assign(new Error('Material issuance requires MongoDB replica-set transactions to keep stock, requests, and transaction records consistent.'), { statusCode: 503 });
    for (const { line, quantity, unavailableQuantity } of issuancePlan) {
      if (quantity === 0) continue;
      const stock = await Inventory.findOneAndUpdate({ item: line.item.toString(), quantityOnHand: { $gte: quantity } }, { $inc: { quantityOnHand: -quantity }, $set: { lastUpdated: new Date() } }, { returnDocument: 'after', session });
      if (!stock) throw Object.assign(new Error('Insufficient stock for requested item.'), { statusCode: 409 });
      const previousQuantity = stock.quantityOnHand + quantity;
      line.issuedQuantity += quantity;
      await line.save({ session });
      const [transaction] = await StockTransaction.create([{
        item: line.item,
        requestItem: line._id,
        itemType: 'consumable',
        transactionType: 'ISSUE',
        quantity,
        quantityDelta: -quantity,
        previousQuantity,
        newQuantity: stock.quantityOnHand,
        unavailableQuantity,
        remarks,
        department: request.department,
        issuedTo: request.requester,
        reference: request._id,
        referenceModel: 'MaterialRequest',
        issuanceKey,
        issuancePayloadHash,
        performedBy: req.user._id,
        notes: [`Issued for ${request.requestCode}`, remarks].filter(Boolean).join(' · '),
      }], { session });
      createdTransactions.push(transaction);
      if (stock.quantityOnHand <= stock.reorderLevel) notifyLowStock(stock);
      if (stock.quantityOnHand === 0) notifyLowStock(stock);
    }
    const itemNames = new Map(itemRecords.map((item) => [item._id.toString(), item.name || item.code || 'Material']));
    const issuedSummary = issuancePlan
      .filter(({ quantity }) => quantity > 0)
      .map(({ line, quantity }) => `${itemNames.get(line.item.toString()) || 'Material'}: ${quantity}`)
      .join(', ');
    request.status = nextStatus;
    request.issuedBy = req.user._id;
    request.issuedAt = new Date();
    if (fullyIssued && !newWorkflow) request.completedAt = new Date();
    request.issuanceHistory.push(issuanceRecord);
    request.logs.push({ action: 'Items issued and inventory updated', performedBy: req.user._id, fromStatus: previousStatus, toStatus: nextStatus, comments: remarks });
    await request.save({ session });
    await AuditLog.create([{ actor: req.user._id, actorRole: req.user.role, actorDepartment: req.user.department, action: fullyIssued ? 'consumable.issue' : 'consumable.partial_issue', entity: 'MaterialRequest', entityId: request._id, newValue: { status: request.status, issuedBy: req.user._id, unavailableQuantity: unavailableTotal, remarks } }], { session });
    if (supportsTransactions) await session.commitTransaction();
    notifyStatusChange(request._id, request.status, request);
    await notifyWorkflowNotification({
      type: fullyIssued ? 'request_fully_issued' : 'request_partially_issued',
      title: fullyIssued ? 'Materials fully issued' : 'Materials partially issued',
      message: `${request.requestCode}: ${issuedSummary || 'approved materials'} ${fullyIssued ? 'were issued and await requester receipt confirmation.' : 'were issued. The remaining approved quantity is still in the workflow.'}`,
      userId: request.requester,
      senderId: req.user._id,
      requestId: request._id,
      dedupeKey: `material-request:${request._id}:issuance:${issuanceKey}:requester`,
    });
    res.json({ success: true, message: 'Items issued successfully and inventory updated.', data: requestView(request), issuance: issuanceRecord, transactions: createdTransactions });
  } catch (error) {
    if (supportsTransactions) await session.abortTransaction();
    if (error.code === 11000) return res.status(409).json({ success: false, message: 'This issuance has already been recorded. Refresh the request before trying again.' });
    res.status(error.statusCode || 400).json({ success: false, message: error.message });
  } finally { await session.endSession(); }
};

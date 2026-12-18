import mongoose from 'mongoose';
import AuditLog from '../models/AuditLog.js';
import ConsumableLossReport from '../models/ConsumableLossReport.js';
import Item from '../models/Item.js';
import MaterialRequest from '../models/MaterialRequest.js';
import RequestItem from '../models/RequestItem.js';
import User from '../models/User.js';
import { ROLES } from '../config/roles.js';
import { REQUEST_STATUSES, REQUEST_WORKFLOW_STATUSES } from '../constants/statuses.js';
import { notifyWorkflowNotification } from '../../socket.js';

const paymentMethods = ['cash', 'bank_transfer', 'institutional_payment', 'payroll_deduction', 'other'];
const numberForLoss = () => `LOSS-${new Date().getFullYear()}-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
const populateLoss = (query) => query
  .populate('request', 'requestCode requestDate requiredDate')
  .populate('requester', 'name email employeeId department')
  .populate('assignedStorekeeper', 'name email')
  .populate('item', 'name code unit materialType unitCost category')
  .populate('assessedBy', 'name role')
  .populate('paymentVerifiedBy', 'name role')
  .populate('auditHistory.performedBy', 'name role');

const lossAudit = (report, req, action, nextStatus, comments = '') => ({
  actor: req.user._id,
  actorRole: req.user.role,
  actorDepartment: report.department,
  action: `consumable.loss_${action}`,
  entity: 'ConsumableLossReport',
  entityId: report._id,
  previousValue: { status: report.status },
  newValue: { status: nextStatus, comments },
  description: `${report.lossNumber}: ${comments || report.reason}`,
});

export const createConsumableLossReport = async (req, res, next) => {
  const quantity = Number(req.body.quantity);
  const reason = typeof req.body.reason === 'string' ? req.body.reason.trim() : '';
  if (!Number.isInteger(quantity) || quantity < 1 || !reason) return res.status(400).json({ success: false, message: 'Select the issued quantity and explain how the material was lost.' });
  let lineId;
  let reserved = false;
  let reportCreated = false;
  try {
    const request = await MaterialRequest.findOne({
      _id: req.body.requestId,
      requester: req.user._id,
      status: { $in: [REQUEST_STATUSES.ISSUED, REQUEST_STATUSES.TRANSACTION_RECORDED, REQUEST_STATUSES.COMPLETED, REQUEST_WORKFLOW_STATUSES.FULLY_ISSUED, REQUEST_WORKFLOW_STATUSES.COMPLETED] },
    }).select('_id requestCode requester department assignedStorekeeper status');
    if (!request) return res.status(404).json({ success: false, message: 'An issued request belonging to you was not found.' });
    if (!request.assignedStorekeeper) return res.status(409).json({ success: false, message: 'This issue has no assigned storekeeper for verification.' });
    const line = await RequestItem.findOne({ _id: req.body.requestItemId, request: request._id }).populate('item', 'name code unit materialType');
    if (!line?.item || line.item.materialType !== 'consumable' || line.issuedQuantity < 1) return res.status(400).json({ success: false, message: 'Only consumables actually issued on this request can be reported lost here.' });
    const reservedLine = await RequestItem.findOneAndUpdate({
      _id: line._id,
      $expr: { $lte: [{ $add: [{ $ifNull: ['$returnedQuantity', 0] }, { $ifNull: ['$returnReservedQuantity', 0] }, { $ifNull: ['$lostQuantity', 0] }, { $ifNull: ['$lossReservedQuantity', 0] }, quantity] }, '$issuedQuantity'] },
    }, { $inc: { lossReservedQuantity: quantity } }, { returnDocument: 'after' });
    if (!reservedLine) return res.status(409).json({ success: false, message: 'Loss quantity exceeds the unreturned and unreported issued quantity.' });
    lineId = line._id;
    reserved = true;

    const report = await ConsumableLossReport.create({
      lossNumber: numberForLoss(),
      request: request._id,
      requestItem: line._id,
      item: line.item._id,
      requester: req.user._id,
      assignedStorekeeper: request.assignedStorekeeper,
      department: request.department,
      quantity,
      issuedQuantity: line.issuedQuantity,
      reason: reason.slice(0, 1500),
      location: typeof req.body.location === 'string' ? req.body.location.trim().slice(0, 300) : '',
      evidenceReference: typeof req.body.evidenceReference === 'string' ? req.body.evidenceReference.trim().slice(0, 300) : '',
      auditHistory: [{ action: 'reported', newStatus: 'reported', performedBy: req.user._id, performedRole: req.user.role, comments: reason.slice(0, 1500), ipAddress: req.ip }],
    });
    reportCreated = true;
    await AuditLog.create(lossAudit(report, req, 'reported', report.status));
    await notifyWorkflowNotification({ type: 'consumable_loss_reported', title: 'Material loss needs review', message: `${report.lossNumber} was reported and needs store verification.`, userId: request.assignedStorekeeper, requestId: request._id });
    res.status(201).json({ success: true, data: await populateLoss(ConsumableLossReport.findById(report._id)) });
  } catch (error) {
    if (reserved && !reportCreated) await RequestItem.updateOne({ _id: lineId, lossReservedQuantity: { $gte: quantity } }, { $inc: { lossReservedQuantity: -quantity } }).catch(() => {});
    if (error.name === 'CastError') return res.status(400).json({ success: false, message: 'The selected request or issued line is invalid.' });
    next(error);
  }
};

export const listConsumableLossReports = async (req, res, next) => {
  try {
    const scope = req.user.role === ROLES.REQUESTER
      ? { requester: req.user._id }
      : req.user.role === ROLES.STOREKEEPER
        ? { assignedStorekeeper: req.user._id }
        : req.user.role === ROLES.HEAD
          ? { department: req.user.department }
          : {};
    const filter = { ...scope };
    const allowedStatuses = ['reported', 'store_verified', 'supervisor_verified', 'financial_assessment', 'payment_required', 'payment_verified', 'waived', 'resolved', 'closed'];
    if (req.query.status && req.query.status !== 'all') {
      if (!allowedStatuses.includes(req.query.status)) return res.status(400).json({ success: false, message: 'Unsupported loss-report status filter.' });
      filter.status = req.query.status;
    }

    const search = String(req.query.search || '').trim().slice(0, 100);
    if (search) {
      const escapedSearch = search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const pattern = new RegExp(escapedSearch, 'i');
      const [requesters, items, requests] = await Promise.all([
        User.find({ name: pattern }).select('_id').limit(500).lean(),
        Item.find({ $or: [{ name: pattern }, { code: pattern }] }).select('_id').limit(500).lean(),
        MaterialRequest.find({ requestCode: pattern }).select('_id').limit(500).lean(),
      ]);
      const searchConditions = [
        { lossNumber: pattern },
        { department: pattern },
        { reason: pattern },
        { location: pattern },
        { evidenceReference: pattern },
      ];
      if (requesters.length) searchConditions.push({ requester: { $in: requesters.map((entry) => entry._id) } });
      if (items.length) searchConditions.push({ item: { $in: items.map((entry) => entry._id) } });
      if (requests.length) searchConditions.push({ request: { $in: requests.map((entry) => entry._id) } });
      filter.$or = searchConditions;
    }

    const requestedPage = Math.max(Number.parseInt(req.query.page, 10) || 1, 1);
    const limit = Math.min(Math.max(Number.parseInt(req.query.limit, 10) || 10, 1), 100);
    const [total, statusCounts] = await Promise.all([
      ConsumableLossReport.countDocuments(filter),
      ConsumableLossReport.aggregate([
        { $match: scope },
        { $group: { _id: '$status', count: { $sum: 1 } } },
      ]),
    ]);
    const pages = Math.ceil(total / limit);
    const page = Math.min(requestedPage, Math.max(pages, 1));
    const reports = await populateLoss(ConsumableLossReport.find(filter).sort({ createdAt: -1, _id: -1 }).skip((page - 1) * limit).limit(limit));
    const counts = Object.fromEntries(statusCounts.map((entry) => [entry._id, entry.count]));
    const openCases = Object.entries(counts).reduce((sum, [status, count]) => sum + (['resolved', 'closed'].includes(status) ? 0 : count), 0);
    const awaitingVerification = (counts.reported || 0) + (counts.store_verified || 0);
    const awaitingFinance = (counts.supervisor_verified || 0) + (counts.payment_required || 0);
    res.json({
      success: true,
      data: reports,
      summary: { total: Object.values(counts).reduce((sum, count) => sum + count, 0), openCases, awaitingVerification, awaitingFinance, byStatus: counts },
      pagination: { page, limit, total, pages },
    });
  } catch (error) { next(error); }
};

const transitionLoss = async ({ req, res, next, currentStatus, nextStatus, role, action, comments, extraSet = {} }) => {
  try {
    if (req.user.role !== role) return res.status(403).json({ success: false, message: 'You are not authorized for this loss-report action.' });
    if (['store_verified', 'supervisor_verified'].includes(action) && String(comments || '').trim().length < 5) return res.status(400).json({ success: false, message: 'Provide verification notes of at least 5 characters.' });
    const scope = role === ROLES.STOREKEEPER ? { assignedStorekeeper: req.user._id } : role === ROLES.HEAD ? { department: req.user.department } : {};
    const report = await ConsumableLossReport.findOneAndUpdate(
      { _id: req.params.id, status: currentStatus, ...scope },
      { $set: { status: nextStatus, ...extraSet }, $push: { auditHistory: { action, previousStatus: currentStatus, newStatus: nextStatus, performedBy: req.user._id, performedRole: req.user.role, comments: String(comments || '').slice(0, 1500), ipAddress: req.ip } } },
      { returnDocument: 'after', runValidators: true },
    );
    if (!report) return res.status(404).json({ success: false, message: 'A loss report awaiting this workflow action was not found.' });
    await AuditLog.create(lossAudit(report, req, action, nextStatus, comments));
    if (action === 'store_verified') await notifyWorkflowNotification({ type: 'consumable_loss_supervisor_review', title: 'Material loss needs supervisor review', message: `${report.lossNumber} was verified by the Storekeeper.`, roles: [ROLES.HEAD], department: report.department });
    if (action === 'supervisor_verified') await notifyWorkflowNotification({ type: 'consumable_loss_assessment', title: 'Material loss needs financial assessment', message: `${report.lossNumber} is ready for authorized assessment.`, roles: [ROLES.ADMIN, ROLES.PROPERTY_ADMIN] });
    return res.json({ success: true, data: await populateLoss(ConsumableLossReport.findById(report._id)) });
  } catch (error) { return next(error); }
};

export const verifyLossAtStore = (req, res, next) => transitionLoss({ req, res, next, currentStatus: 'reported', nextStatus: 'store_verified', role: ROLES.STOREKEEPER, action: 'store_verified', comments: req.body.comments });
export const verifyLossAtDepartment = (req, res, next) => transitionLoss({ req, res, next, currentStatus: 'store_verified', nextStatus: 'supervisor_verified', role: ROLES.HEAD, action: 'supervisor_verified', comments: req.body.comments });

export const assessConsumableLoss = async (req, res, next) => {
  try {
    if (![ROLES.ADMIN, ROLES.PROPERTY_ADMIN].includes(req.user.role)) return res.status(403).json({ success: false, message: 'Only an authorized administrator can assess recovery.' });
    const decision = req.body.decision;
    const assessmentReason = typeof req.body.assessmentReason === 'string' ? req.body.assessmentReason.trim() : '';
    if (!['payment_required', 'waived'].includes(decision) || !assessmentReason) return res.status(400).json({ success: false, message: 'Choose payment required or waived and record the policy reason.' });
    const assessmentAmount = Number(req.body.assessmentAmount);
    if (decision === 'payment_required' && (!Number.isFinite(assessmentAmount) || assessmentAmount <= 0)) return res.status(400).json({ success: false, message: 'Enter the authorized assessed amount; the system does not calculate institutional liability.' });
    const report = await ConsumableLossReport.findOneAndUpdate(
      { _id: req.params.id, status: 'supervisor_verified' },
      { $set: { status: decision, assessmentAmount: decision === 'payment_required' ? assessmentAmount : undefined, assessmentReason, assessedBy: req.user._id, assessedAt: new Date() }, $push: { auditHistory: { action: 'financial_assessment', previousStatus: 'supervisor_verified', newStatus: decision, performedBy: req.user._id, performedRole: req.user.role, comments: assessmentReason, ipAddress: req.ip } } },
      { returnDocument: 'after', runValidators: true },
    );
    if (!report) return res.status(404).json({ success: false, message: 'A supervisor-verified loss report was not found.' });
    await AuditLog.create(lossAudit(report, req, 'financial_assessment', decision, assessmentReason));
    await notifyWorkflowNotification({ type: 'consumable_loss_assessed', title: decision === 'waived' ? 'Loss recovery waived' : 'Loss recovery assessment recorded', message: decision === 'waived' ? `${report.lossNumber} was waived by an authorized administrator.` : `${report.lossNumber} has an authorized recovery assessment.`, userId: report.requester, requestId: report.request });
    res.json({ success: true, data: await populateLoss(ConsumableLossReport.findById(report._id)) });
  } catch (error) { next(error); }
};

export const submitLossPaymentProof = async (req, res, next) => {
  try {
    const paymentMethod = req.body.paymentMethod;
    const paymentReference = typeof req.body.paymentReference === 'string' ? req.body.paymentReference.trim() : '';
    const paymentEvidenceReference = typeof req.body.paymentEvidenceReference === 'string' ? req.body.paymentEvidenceReference.trim() : '';
    if (!paymentMethods.includes(paymentMethod) || !paymentReference || !paymentEvidenceReference) return res.status(400).json({ success: false, message: 'Provide a valid payment method, payment reference, and receipt/evidence reference.' });
    const report = await ConsumableLossReport.findOneAndUpdate(
      { _id: req.params.id, requester: req.user._id, status: 'payment_required' },
      { $set: { paymentMethod, paymentReference: paymentReference.slice(0, 300), paymentEvidenceReference: paymentEvidenceReference.slice(0, 300), paymentSubmittedAt: new Date() }, $push: { auditHistory: { action: 'payment_proof_submitted', previousStatus: 'payment_required', newStatus: 'payment_required', performedBy: req.user._id, performedRole: req.user.role, comments: paymentReference, ipAddress: req.ip } } },
      { returnDocument: 'after' },
    );
    if (!report) return res.status(404).json({ success: false, message: 'A payment-required loss report belonging to you was not found.' });
    await AuditLog.create(lossAudit(report, req, 'payment_proof_submitted', report.status, paymentReference));
    await notifyWorkflowNotification({ type: 'consumable_loss_payment_submitted', title: 'Loss payment proof needs verification', message: `${report.lossNumber} has a payment reference awaiting authorized verification.`, roles: [ROLES.ADMIN, ROLES.PROPERTY_ADMIN] });
    res.json({ success: true, data: await populateLoss(ConsumableLossReport.findById(report._id)) });
  } catch (error) { next(error); }
};

export const verifyLossPayment = async (req, res, next) => {
  try {
    if (![ROLES.ADMIN, ROLES.PROPERTY_ADMIN].includes(req.user.role)) return res.status(403).json({ success: false, message: 'Only an authorized administrator can verify payment.' });
    const comments = typeof req.body.comments === 'string' ? req.body.comments.trim() : '';
    const report = await ConsumableLossReport.findOneAndUpdate(
      { _id: req.params.id, status: 'payment_required', paymentReference: { $exists: true, $ne: '' }, paymentEvidenceReference: { $exists: true, $ne: '' } },
      { $set: { status: 'payment_verified', paymentVerifiedBy: req.user._id, paymentVerifiedAt: new Date() }, $push: { auditHistory: { action: 'payment_verified', previousStatus: 'payment_required', newStatus: 'payment_verified', performedBy: req.user._id, performedRole: req.user.role, comments, ipAddress: req.ip } } },
      { returnDocument: 'after', runValidators: true },
    );
    if (!report) return res.status(404).json({ success: false, message: 'A loss report with submitted payment proof was not found.' });
    await AuditLog.create(lossAudit(report, req, 'payment_verified', report.status, comments));
    await notifyWorkflowNotification({ type: 'consumable_loss_payment_verified', title: 'Loss payment verified', message: `${report.lossNumber} payment evidence was verified.`, userId: report.requester, requestId: report.request });
    res.json({ success: true, data: await populateLoss(ConsumableLossReport.findById(report._id)) });
  } catch (error) { next(error); }
};

export const closeConsumableLossReport = async (req, res, next) => {
  const session = await mongoose.startSession();
  const supportsTransactions = mongoose.connection.getClient().topology?.description?.type !== 'Single';
  if (supportsTransactions) session.startTransaction();
  try {
    if (![ROLES.ADMIN, ROLES.PROPERTY_ADMIN].includes(req.user.role)) throw Object.assign(new Error('Only an authorized administrator can close a loss report.'), { statusCode: 403 });
    const report = await ConsumableLossReport.findOneAndUpdate(
      { _id: req.params.id, status: { $in: ['payment_verified', 'waived'] } },
      { $set: { status: 'resolved' } },
      { returnDocument: 'after', session },
    );
    if (!report) throw Object.assign(new Error('Only a payment-verified or formally waived loss report can be closed.'), { statusCode: 409 });
    const line = await RequestItem.findOneAndUpdate({
      _id: report.requestItem,
      lossReservedQuantity: { $gte: report.quantity },
      $expr: { $lte: [{ $add: [{ $ifNull: ['$lostQuantity', 0] }, report.quantity] }, '$issuedQuantity'] },
    }, { $inc: { lossReservedQuantity: -report.quantity, lostQuantity: report.quantity } }, { returnDocument: 'after', session });
    if (!line) throw Object.assign(new Error('The issued line no longer has this quantity reserved for the loss case.'), { statusCode: 409 });
    const previousStatus = report.status;
    report.status = 'closed';
    report.resolvedAt = new Date();
    report.resolvedBy = req.user._id;
    report.closedAt = new Date();
    report.auditHistory.push({ action: 'closed', previousStatus, newStatus: 'closed', performedBy: req.user._id, performedRole: req.user.role, comments: String(req.body.comments || '').trim().slice(0, 1000), ipAddress: req.ip });
    await report.save({ session });
    await AuditLog.create([lossAudit(report, req, 'closed', 'closed', req.body.comments)], { session });
    if (supportsTransactions) await session.commitTransaction();
    await notifyWorkflowNotification({ type: 'consumable_loss_closed', title: 'Loss report closed', message: `${report.lossNumber} was closed by an authorized administrator.`, userId: report.requester, requestId: report.request });
    res.json({ success: true, data: await populateLoss(ConsumableLossReport.findById(report._id)), message: 'Loss report closed and the issued quantity marked lost in its audit history.' });
  } catch (error) {
    if (supportsTransactions) await session.abortTransaction();
    if (error.statusCode) return res.status(error.statusCode).json({ success: false, message: error.message });
    return next(error);
  } finally { await session.endSession(); }
};
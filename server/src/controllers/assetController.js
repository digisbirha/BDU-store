import mongoose from 'mongoose';
import Asset from '../models/Asset.js';
import Item from '../models/Item.js';
import User from '../models/User.js';
import MaterialRequest from '../models/MaterialRequest.js';
import RequestItem from '../models/RequestItem.js';
import AuditLog from '../models/AuditLog.js';
import { ROLES } from '../config/roles.js';
import { notifyWorkflowNotification } from '../../socket.js';
import LostAssetCase from '../models/LostAssetCase.js';
import StockTransaction from '../models/StockTransaction.js';
import { DEPARTMENTS } from '../../../shared/departments.js';
import Location from '../models/Location.js';
import { LOST_ASSET_STATUSES, REQUEST_STATUSES } from '../constants/statuses.js';
import { requireTransition } from '../utils/workflow.js';

const conditions = ['new', 'good', 'fair', 'damaged', 'critical'];
const lostCaseTransitions = {
  [LOST_ASSET_STATUSES.REPORTED]: [LOST_ASSET_STATUSES.UNDER_REVIEW],
  [LOST_ASSET_STATUSES.UNDER_REVIEW]: [LOST_ASSET_STATUSES.INVESTIGATION],
  [LOST_ASSET_STATUSES.INVESTIGATION]: [LOST_ASSET_STATUSES.DECISION],
  [LOST_ASSET_STATUSES.DECISION]: [LOST_ASSET_STATUSES.LIABILITY_ASSESSMENT],
  [LOST_ASSET_STATUSES.LIABILITY_ASSESSMENT]: [LOST_ASSET_STATUSES.RECOVERY_PAYMENT],
  [LOST_ASSET_STATUSES.RECOVERY_PAYMENT]: [LOST_ASSET_STATUSES.RESOLVED],
  [LOST_ASSET_STATUSES.RESOLVED]: [LOST_ASSET_STATUSES.CLOSED],
};

const appendCaseAudit = (lossCase, actorId, action, notes, nextStatus) => {
  lossCase.auditHistory.push({ action, previousStatus: lossCase.status, newStatus: nextStatus || lossCase.status, performedBy: actorId, notes });
};

const scopeFor = (user) => {
  if (user.role === ROLES.REQUESTER) return { assignedTo: user._id };
  if (user.role === ROLES.HEAD) return { department: user.department };
  return {};
};

const cleanAsset = (asset) => {
  const result = asset.toObject ? asset.toObject() : asset;
  return { ...result, assetId: result._id };
};

export const listAssets = async (req, res, next) => {
  try {
    const page = Math.max(Number(req.query.page) || 1, 1);
    const limit = Math.min(Math.max(Number(req.query.limit) || 25, 1), 100);
    const scope = scopeFor(req.user);
    const filters = {};
    for (const field of ['status', 'condition', 'location', 'department']) {
      if (req.query[field] && req.user.role !== ROLES.HEAD) filters[field] = req.query[field];
    }
    if (req.user.role === ROLES.HEAD) filters.department = req.user.department;
    if (req.query.assetTag) filters.assetTag = { $regex: req.query.assetTag, $options: 'i' };
    if (req.query.serialNumber) filters.serialNumber = { $regex: req.query.serialNumber, $options: 'i' };
    if (req.query.itemId) filters.item = req.query.itemId;
    if (req.query.assignedTo && req.user.role !== ROLES.REQUESTER) filters.assignedTo = req.query.assignedTo;
    if (req.query.category) filters.category = req.query.category;
    const search = req.query.search?.trim();
    if (search) filters.$or = [{ assetTag: { $regex: search, $options: 'i' } }, { serialNumber: { $regex: search, $options: 'i' } }];
    const filter = { ...scope, ...filters };
    const [assets, total] = await Promise.all([
      Asset.find(filter).populate('item', 'name code materialType').populate('assignedTo', 'name email department').sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit),
      Asset.countDocuments(filter),
    ]);
    res.json({ success: true, count: assets.length, data: assets.map(cleanAsset), pagination: { page, limit, total, pages: Math.ceil(total / limit) } });
  } catch (error) { next(error); }
};

export const getAsset = async (req, res, next) => {
  try {
    const asset = await Asset.findOne({ _id: req.params.id, ...scopeFor(req.user) }).populate('item', 'name code materialType category').populate('assignedTo', 'name email department').populate('history.performedBy', 'name role').populate('history.assignedTo', 'name email');
    if (!asset) return res.status(403).json({ success: false, message: 'You do not have permission to access this asset.' });
    res.json({ success: true, data: cleanAsset(asset) });
  } catch (error) { next(error); }
};

export const createAsset = async (req, res, next) => {
  try {
    const { itemId, assetTag, serialNumber, location, locationId, condition = 'new', department = null } = req.body;
    if (!itemId || !assetTag || !conditions.includes(condition)) return res.status(400).json({ success: false, message: 'itemId, assetTag, and a valid condition are required.' });
    const item = await Item.findOne({ _id: itemId, materialType: 'non_consumable', isActive: true });
    if (!item) return res.status(400).json({ success: false, message: 'Assets can only be created for active non-consumable items.' });
    const locationRecord = locationId ? await Location.findOne({ _id: locationId, isActive: true }).lean() : null;
    if (locationId && !locationRecord) return res.status(400).json({ success: false, message: 'The selected location is not active or does not exist.' });
    const asset = await Asset.create({ assetTag, serialNumber: serialNumber || undefined, item: item._id, category: item.category, department: department || null, location: locationRecord?.name || location || 'Main Store', locationRef: locationRecord?._id || null, condition, history: [{ action: 'created', newStatus: 'available', newCondition: condition, department: department || null, performedBy: req.user._id }] });
    await AuditLog.create({ actor: req.user._id, actorRole: req.user.role, actorDepartment: req.user.department, action: 'asset.created', entity: 'Asset', entityId: asset._id, newValue: { assetTag, status: asset.status, condition: asset.condition } });
    res.status(201).json({ success: true, data: cleanAsset(asset) });
  } catch (error) { if (error.code === 11000) return res.status(409).json({ success: false, message: 'Asset tag or serial number already exists.' }); next(error); }
};

export const assignAsset = async (req, res, next) => {
  const session = await mongoose.startSession();
  const supportsTransactions = mongoose.connection.getClient().topology?.description?.type !== 'Single';
  if (supportsTransactions) session.startTransaction();

  try {
    const { assetId, requestId } = req.body;
    if (!assetId || !requestId) throw Object.assign(new Error('assetId and requestId are required.'), { statusCode: 400 });

    const request = await MaterialRequest.findById(requestId).session(session);
    if (!request) throw Object.assign(new Error('Request not found.'), { statusCode: 404 });
    if (!DEPARTMENTS.includes(request.department)) throw Object.assign(new Error('The request has an invalid department.'), { statusCode: 409 });
    if (![REQUEST_STATUSES.AUTHORIZED, REQUEST_STATUSES.ASSIGNED, REQUEST_STATUSES.READY_FOR_ISSUE, REQUEST_STATUSES.PARTIALLY_ISSUED].includes(request.status)) throw Object.assign(new Error('The request is not authorized for asset assignment.'), { statusCode: 409 });
    if (!request.requester) throw Object.assign(new Error('The request has no valid requester.'), { statusCode: 409 });
    const requester = await User.findOne({ _id: request.requester, isActive: true, department: request.department }).session(session).select('_id');
    if (!requester) throw Object.assign(new Error('The requester is not active in the requested department.'), { statusCode: 403 });
    if (req.user.role === ROLES.STOREKEEPER && request.assignedStorekeeper?.toString() !== req.user._id.toString()) throw Object.assign(new Error('Only the assigned storekeeper can assign this request.'), { statusCode: 403 });

    const asset = await Asset.findById(assetId).session(session);
    if (!asset) throw Object.assign(new Error('Asset not found.'), { statusCode: 404 });
    const item = await Item.findOne({ _id: asset.item, isActive: true }).session(session).select('materialType category');
    if (!item || item.materialType !== 'non_consumable') throw Object.assign(new Error('Only non-consumable assets can use asset assignment.'), { statusCode: 400 });
    if (asset.category && item.category && asset.category.toString() !== item.category.toString()) throw Object.assign(new Error('The asset category does not match its item category.'), { statusCode: 400 });
    if (asset.status !== 'available' || asset.assignedTo || asset.request || asset.returnPending) throw Object.assign(new Error('The asset is not available for assignment.'), { statusCode: 409 });
    if (asset.department && asset.department !== request.department) throw Object.assign(new Error('The asset belongs to another department.'), { statusCode: 403 });

    const line = await RequestItem.findOne({ request: request._id, item: asset.item }).session(session);
    if (!line) throw Object.assign(new Error('The requested item was not found on this request.'), { statusCode: 409 });
    const approvedQuantity = line.approvedQuantity ?? line.requestedQuantity;
    if (!Number.isInteger(line.requestedQuantity) || line.requestedQuantity < 1 || !Number.isInteger(approvedQuantity) || approvedQuantity < 1 || approvedQuantity > line.requestedQuantity || !Number.isInteger(line.issuedQuantity) || line.issuedQuantity < 0 || line.issuedQuantity > approvedQuantity) throw Object.assign(new Error('The request contains an invalid requested, approved, or issued quantity.'), { statusCode: 409 });

    const now = new Date();
    const assigned = await Asset.findOneAndUpdate(
      { _id: asset._id, item: item._id, status: 'available', assignedTo: null, request: null, returnPending: { $ne: true }, $or: [{ department: null }, { department: request.department }] },
      { $set: { status: 'assigned', assignedTo: request.requester, assignedBy: req.user._id, assignedAt: now, department: request.department, request: request._id }, $push: { history: { action: 'assigned', previousStatus: 'available', newStatus: 'assigned', assignedTo: request.requester, department: request.department, performedBy: req.user._id, request: request._id } } },
      { returnDocument: 'after', session },
    );
    if (!assigned) throw Object.assign(new Error('Asset is no longer available for assignment.'), { statusCode: 409 });

    const updatedLine = await RequestItem.findOneAndUpdate({ _id: line._id, issuedQuantity: { $lt: approvedQuantity } }, { $inc: { issuedQuantity: 1 } }, { returnDocument: 'after', runValidators: true, session });
    if (!updatedLine) throw Object.assign(new Error('The approved quantity for this item has already been assigned.'), { statusCode: 409 });
    const allLines = await RequestItem.find({ request: request._id }).session(session).select('requestedQuantity approvedQuantity issuedQuantity');
    const allLinesComplete = allLines.length > 0 && allLines.every((entry) => entry.issuedQuantity >= (entry.approvedQuantity ?? entry.requestedQuantity));
    const nextStatus = allLinesComplete ? REQUEST_STATUSES.ISSUED : REQUEST_STATUSES.PARTIALLY_ISSUED;
    requireTransition(request, nextStatus, { actor: req.user });
    request.status = nextStatus;
    request.issuedBy = req.user._id;
    request.issuedAt = now;
    request.logs.push({ action: 'Non-consumable asset assigned', performedBy: req.user._id });
    await request.save({ session });
    await StockTransaction.create([{ item: assigned.item, itemType: 'non_consumable', transactionType: 'ISSUE', quantity: 1, quantityDelta: -1, previousQuantity: 0, newQuantity: 0, department: request.department, issuedTo: request.requester, reference: request._id, referenceModel: 'MaterialRequest', performedBy: req.user._id, notes: `Asset ${assigned.assetTag} assigned for ${request.requestCode}` }], { session });
    await AuditLog.create([{ actor: req.user._id, actorRole: req.user.role, actorDepartment: req.user.department, action: 'asset.assigned', entity: 'Asset', entityId: assigned._id, newValue: { status: assigned.status, assignedTo: assigned.assignedTo, request: request._id }, description: assigned.assetTag }], { session });
    if (supportsTransactions) await session.commitTransaction();
    notifyWorkflowNotification({ type: 'asset_assigned', message: `${assigned.assetTag} has been assigned.`, userId: request.requester, requestId: request._id });
    res.json({ success: true, data: cleanAsset(assigned) });
  } catch (error) {
    if (supportsTransactions) await session.abortTransaction();
    if (error.statusCode) return res.status(error.statusCode).json({ success: false, message: error.message });
    if (error.name === 'CastError') return res.status(400).json({ success: false, message: 'assetId and requestId must be valid identifiers.' });
    next(error);
  } finally { await session.endSession(); }
};

export const acknowledgeAssetReceipt = async (req, res, next) => {
  try {
    const signature = req.body.signature?.trim();
    const amount = Number(req.body.amount);
    if (!signature) return res.status(400).json({ success: false, message: 'Requester signature is required.' });
    if (!Number.isFinite(amount) || amount < 0) return res.status(400).json({ success: false, message: 'Enter a valid non-negative amount.' });
    const asset = await Asset.findOne({ _id: req.params.id, assignedTo: req.user._id, status: 'assigned' }).populate('item', 'name code materialType');
    if (!asset) return res.status(404).json({ success: false, message: 'Assigned non-consumable asset not found.' });
    if (asset.item?.materialType !== 'non_consumable') return res.status(400).json({ success: false, message: 'Receipt acknowledgment is only available for non-consumable assets.' });
    asset.receivedSignature = signature;
    asset.receivedAmount = amount;
    asset.receivedAt = new Date();
    asset.history.push({ action: 'receipt_acknowledged', previousStatus: asset.status, newStatus: asset.status, assignedTo: req.user._id, department: asset.department, performedBy: req.user._id, request: asset.request, notes: `Requester acknowledged receipt with declared amount ${amount}.` });
    await asset.save();
    await AuditLog.create({ actor: req.user._id, actorRole: req.user.role, actorDepartment: req.user.department, action: 'asset.receipt_acknowledged', entity: 'Asset', entityId: asset._id, newValue: { receivedSignature: signature, receivedAmount: amount, receivedAt: asset.receivedAt } });
    res.json({ success: true, message: 'Receipt acknowledged successfully.', data: cleanAsset(asset) });
  } catch (error) {
    next(error);
  }
};

export const returnAsset = async (req, res, next) => {
  try {
    const { condition = 'good', reason } = req.body;
    if (!conditions.includes(condition)) return res.status(400).json({ success: false, message: 'Invalid return condition.' });
    const asset = await Asset.findOne({ _id: req.params.id, status: 'assigned' });
    if (!asset) return res.status(409).json({ success: false, message: 'Only assigned assets can be returned.' });
    const canReturn = [ROLES.ADMIN, ROLES.PROPERTY_ADMIN, ROLES.STOREKEEPER].includes(req.user.role) || asset.assignedTo?.toString() === req.user._id.toString();
    if (!canReturn) return res.status(403).json({ success: false, message: 'Only the assigned employee or an authorized asset operator can return this asset.' });
    const nextStatus = ['damaged', 'critical'].includes(condition) ? 'under_maintenance' : 'available';
    const previousStatus = asset.status;
    const previousCondition = asset.condition;
    const returnedHolder = asset.assignedTo;
    const returnedRequest = asset.request;
    const updatedAsset = await Asset.findOneAndUpdate(
      { _id: asset._id, status: 'assigned', assignedTo: returnedHolder, request: returnedRequest },
      { $set: { status: nextStatus, condition, returnedBy: returnedHolder, returnedByActor: req.user._id, returnedAt: new Date(), conditionAtReturn: condition, returnReason: reason, assignedTo: null, assignedBy: null, assignedAt: null, request: null }, $push: { history: { action: 'returned', previousStatus, newStatus: nextStatus, previousCondition, newCondition: condition, performedBy: req.user._id, request: returnedRequest, notes: reason } } },
      { returnDocument: 'after', runValidators: true },
    );
    if (!updatedAsset) return res.status(409).json({ success: false, message: 'The asset assignment changed before it could be returned.' });
    await AuditLog.create({ actor: req.user._id, actorRole: req.user.role, actorDepartment: req.user.department, action: 'asset.returned', entity: 'Asset', entityId: updatedAsset._id, previousValue: { status: previousStatus, assignedTo: returnedHolder }, newValue: { status: nextStatus, condition, assignedTo: null } });
    notifyWorkflowNotification({ type: 'asset_returned', title: 'Asset returned', message: `${updatedAsset.assetTag} has been returned.`, userId: returnedHolder, assetId: updatedAsset._id, requestId: returnedRequest });
    res.json({ success: true, data: cleanAsset(updatedAsset) });
  } catch (error) { next(error); }
};

export const updateAssetCondition = async (req, res, next) => {
  try {
    const { condition, reason } = req.body;
    if (!conditions.includes(condition)) return res.status(400).json({ success: false, message: 'Invalid asset condition.' });
    const asset = await Asset.findById(req.params.id);
    if (!asset) return res.status(404).json({ success: false, message: 'Asset not found.' });
    if (['lost', 'retired', 'disposed'].includes(asset.status)) return res.status(409).json({ success: false, message: 'This asset requires recovery or cannot be modified in its current state.' });
    if (asset.returnPending) return res.status(409).json({ success: false, message: 'This asset is in a return verification workflow and cannot be changed.' });
    if (asset.status === 'assigned' && ['damaged', 'critical'].includes(condition)) return res.status(409).json({ success: false, message: 'Return the assigned asset before placing it into maintenance.' });
    const previousCondition = asset.condition;
    const previousStatus = asset.status;
    asset.condition = condition;
    asset.status = ['damaged', 'critical'].includes(condition) ? 'under_maintenance' : asset.status === 'under_maintenance' ? 'available' : asset.status;
    asset.history.push({ action: 'condition_changed', previousStatus, newStatus: asset.status, previousCondition, newCondition: condition, performedBy: req.user._id, notes: reason });
    await asset.save();
    await AuditLog.create({ actor: req.user._id, actorRole: req.user.role, actorDepartment: req.user.department, action: 'asset.condition_changed', entity: 'Asset', entityId: asset._id, previousValue: { condition: previousCondition, status: previousStatus }, newValue: { condition, status: asset.status } });
    res.json({ success: true, data: cleanAsset(asset) });
  } catch (error) { next(error); }
};

export const retireAsset = async (req, res, next) => {
  try {
    const asset = await Asset.findById(req.params.id);
    if (!asset) return res.status(404).json({ success: false, message: 'Asset not found.' });
    if (asset.returnPending) return res.status(409).json({ success: false, message: 'This asset is in a return verification workflow and cannot be retired.' });
    if (asset.status === 'assigned') return res.status(409).json({ success: false, message: 'Assigned assets must be returned before retirement.' });
    const previousStatus = asset.status;
    asset.status = req.body.status === 'disposed' ? 'disposed' : 'retired';
    asset.history.push({ action: asset.status, previousStatus, newStatus: asset.status, performedBy: req.user._id, notes: req.body.reason });
    await asset.save();
    await AuditLog.create({ actor: req.user._id, actorRole: req.user.role, actorDepartment: req.user.department, action: `asset.${asset.status}`, entity: 'Asset', entityId: asset._id, previousValue: { status: previousStatus }, newValue: { status: asset.status } });
    res.json({ success: true, data: cleanAsset(asset) });
  } catch (error) { next(error); }
};

export const transferAsset = async (req, res, next) => {
  try {
    const { toDepartment, toUser, reason } = req.body;
    const destinationDepartment = toDepartment?.trim();
    if (!destinationDepartment) return res.status(400).json({ success: false, message: 'toDepartment is required.' });
    const asset = await Asset.findById(req.params.id);
    if (!asset) return res.status(404).json({ success: false, message: 'Asset not found.' });
    if (asset.returnPending) return res.status(409).json({ success: false, message: 'This asset is in a return verification workflow and cannot be transferred.' });
    if (['retired', 'disposed', 'lost'].includes(asset.status)) return res.status(409).json({ success: false, message: 'This asset cannot be transferred.' });
    if (asset.assignedTo && !toUser) return res.status(400).json({ success: false, message: 'An assigned asset must be transferred to an active recipient.' });
    if (toUser) {
      const recipient = await User.findOne({ _id: toUser, isActive: true, department: destinationDepartment });
      if (!recipient) return res.status(400).json({ success: false, message: 'Transfer recipient must be active and belong to the destination department.' });
    }
    const previousValue = { department: asset.department, assignedTo: asset.assignedTo, status: asset.status };
    const nextStatus = toUser ? 'assigned' : 'available';
    const updatedAsset = await Asset.findOneAndUpdate(
      { _id: asset._id, status: asset.status, assignedTo: asset.assignedTo, request: asset.request },
      { $set: { department: destinationDepartment, assignedTo: toUser || null, assignedBy: toUser ? req.user._id : null, assignedAt: toUser ? new Date() : null, request: null, status: nextStatus }, $push: { history: { action: 'transferred', previousStatus: previousValue.status, newStatus: nextStatus, assignedTo: toUser || null, department: destinationDepartment, performedBy: req.user._id, notes: reason } } },
      { returnDocument: 'after', runValidators: true },
    );
    if (!updatedAsset) return res.status(409).json({ success: false, message: 'The asset changed before the transfer could be completed.' });
    await AuditLog.create({ actor: req.user._id, actorRole: req.user.role, actorDepartment: req.user.department, action: 'asset.transferred', entity: 'Asset', entityId: updatedAsset._id, previousValue, newValue: { department: updatedAsset.department, assignedTo: updatedAsset.assignedTo, status: updatedAsset.status }, description: reason });
    notifyWorkflowNotification({ type: 'asset_transferred', message: `${updatedAsset.assetTag} was transferred to ${destinationDepartment}.`, userId: updatedAsset.assignedTo });
    res.json({ success: true, data: cleanAsset(updatedAsset) });
  } catch (error) { next(error); }
};

export const reportLostAsset = async (req, res, next) => {
  const session = await mongoose.startSession();
  const supportsTransactions = mongoose.connection.getClient().topology?.description?.type !== 'Single';
  if (supportsTransactions) session.startTransaction();
  try {
    const reason = req.body.reason?.trim();
    const evidence = req.body.evidence?.trim() || '';
    if (!reason) throw Object.assign(new Error('A loss reason is required.'), { statusCode: 400 });
    const asset = await Asset.findById(req.params.id).session(session);
    if (!asset) throw Object.assign(new Error('Asset not found.'), { statusCode: 404 });
    if (asset.returnPending) throw Object.assign(new Error('This asset is in a return verification workflow and cannot be reported lost.'), { statusCode: 409 });
    if (asset.status !== 'assigned') throw Object.assign(new Error('Only an assigned asset can be reported lost.'), { statusCode: 409 });
    if (req.user.role === ROLES.REQUESTER && asset.assignedTo?.toString() !== req.user._id.toString()) throw Object.assign(new Error('You can only report an asset assigned to you.'), { statusCode: 403 });
    if (!asset.department || !DEPARTMENTS.includes(asset.department)) throw Object.assign(new Error('The assigned asset has an invalid department.'), { statusCode: 409 });
    const previousStatus = asset.status;
    const lossCase = (await LostAssetCase.create([{ asset: asset._id, assetTag: asset.assetTag, assignedEmployee: asset.assignedTo, department: asset.department, reportedBy: req.user._id, reason, evidence, outcome: 'lost', status: LOST_ASSET_STATUSES.REPORTED, auditHistory: [{ action: 'reported', newStatus: LOST_ASSET_STATUSES.REPORTED, performedBy: req.user._id, notes: reason }] }], { session }))[0];
    asset.status = 'lost';
    asset.history.push({ action: 'lost_reported', previousStatus, newStatus: 'lost', assignedTo: asset.assignedTo, department: asset.department, performedBy: req.user._id, notes: reason });
    await asset.save({ session });
    await AuditLog.create([{ actor: req.user._id, actorRole: req.user.role, actorDepartment: req.user.department, action: 'asset.lost_reported', entity: 'Asset', entityId: asset._id, previousValue: { status: previousStatus }, newValue: { status: 'lost', lostAssetCase: lossCase._id }, description: reason }], { session });
    if (supportsTransactions) await session.commitTransaction();
    notifyWorkflowNotification({ type: 'asset_lost', title: 'Asset reported lost', message: `${asset.assetTag} has been reported lost.`, userId: asset.assignedTo, roles: [ROLES.ADMIN, ROLES.PROPERTY_ADMIN], assetId: asset._id, requestId: asset.request });
    res.status(201).json({ success: true, data: { asset: cleanAsset(asset), case: lossCase } });
  } catch (error) {
    if (supportsTransactions) await session.abortTransaction();
    if (error.statusCode) return res.status(error.statusCode).json({ success: false, message: error.message });
    if (error.name === 'CastError') return res.status(400).json({ success: false, message: 'Asset id must be a valid identifier.' });
    next(error);
  } finally { await session.endSession(); }
};

export const listLostAssetCases = async (req, res, next) => {
  try {
    const scope = req.user.role === ROLES.HEAD ? { department: req.user.department } : {};
    const cases = await LostAssetCase.find(scope).populate('asset', 'assetTag status condition').populate('assignedEmployee', 'name email department').populate('reportedBy', 'name role').sort({ reportedAt: -1 });
    res.json({ success: true, data: cases });
  } catch (error) { next(error); }
};

export const recoverLostAsset = async (req, res, next) => {
  const session = await mongoose.startSession();
  const supportsTransactions = mongoose.connection.getClient().topology?.description?.type !== 'Single';
  if (supportsTransactions) session.startTransaction();
  try {
    const asset = await Asset.findOne({ _id: req.params.id, status: 'lost' }).session(session);
    if (!asset) throw Object.assign(new Error('Lost asset not found.'), { statusCode: 404 });
    const lossCase = await LostAssetCase.findOne({ asset: asset._id, status: LOST_ASSET_STATUSES.RECOVERY_PAYMENT }).session(session);
    if (!lossCase) throw Object.assign(new Error('No open loss case exists for this asset.'), { statusCode: 409 });
    if (lossCase.outcome !== 'lost' && lossCase.outcome !== 'pending') throw Object.assign(new Error('Only a pending or unresolved lost-asset case can be recovered.'), { statusCode: 409 });
    const condition = conditions.includes(req.body.condition) ? req.body.condition : 'fair';
    const recoveryStatus = ['damaged', 'critical'].includes(condition) ? 'under_maintenance' : 'available';
    const recoveredAsset = await Asset.findOneAndUpdate(
      { _id: asset._id, status: 'lost' },
      { $set: { status: recoveryStatus, condition }, $push: { history: { action: 'lost_recovered', previousStatus: 'lost', newStatus: recoveryStatus, newCondition: condition, department: asset.department, performedBy: req.user._id, notes: req.body.reason } } },
      { returnDocument: 'after', runValidators: true, session },
    );
    if (!recoveredAsset) throw Object.assign(new Error('Asset is no longer lost or status changed.'), { statusCode: 409 });
    const previousCaseStatus = lossCase.status;
    lossCase.recoveryPayment = req.body.reason || 'Asset recovered';
    lossCase.outcome = 'recovered';
    appendCaseAudit(lossCase, req.user._id, 'asset_recovered', req.body.reason, lossCase.status);
    await lossCase.save({ session });
    await AuditLog.create([{ actor: req.user._id, actorRole: req.user.role, actorDepartment: req.user.department, action: 'asset.lost_recovered', entity: 'LostAssetCase', entityId: lossCase._id, previousValue: { status: previousCaseStatus }, newValue: { status: lossCase.status, assetStatus: recoveredAsset.status, condition }, description: lossCase.recoveryPayment }], { session });
    if (supportsTransactions) await session.commitTransaction();
    res.json({ success: true, data: cleanAsset(recoveredAsset) });
  } catch (error) {
    if (supportsTransactions) await session.abortTransaction();
    if (error.statusCode) return res.status(error.statusCode).json({ success: false, message: error.message });
    if (error.name === 'CastError') return res.status(400).json({ success: false, message: 'Asset id must be a valid identifier.' });
    next(error);
  } finally { await session.endSession(); }
};

export const updateLostAssetCase = async (req, res, next) => {
  const session = await mongoose.startSession();
  const supportsTransactions = mongoose.connection.getClient().topology?.description?.type !== 'Single';
  if (supportsTransactions) session.startTransaction();
  try {
    const lossCase = await LostAssetCase.findById(req.params.caseId).session(session);
    if (!lossCase) throw Object.assign(new Error('Lost asset case not found.'), { statusCode: 404 });
    const nextStatus = req.body.status || lossCase.status;
    if (!Object.values(LOST_ASSET_STATUSES).includes(nextStatus)) throw Object.assign(new Error(`Invalid lost asset status: ${nextStatus}.`), { statusCode: 400 });
    if (nextStatus !== lossCase.status && !lostCaseTransitions[lossCase.status]?.includes(nextStatus)) throw Object.assign(new Error(`Invalid lost asset case transition from ${lossCase.status} to ${nextStatus}.`), { statusCode: 409 });
    if (nextStatus === LOST_ASSET_STATUSES.CLOSED && ![ROLES.ADMIN, ROLES.PROPERTY_ADMIN].includes(req.user.role)) throw Object.assign(new Error('Only an Administrator or Property Administrator can close a lost asset case.'), { statusCode: 403 });
    if (req.body.financialLiability !== undefined && (!Number.isFinite(Number(req.body.financialLiability)) || Number(req.body.financialLiability) < 0)) throw Object.assign(new Error('Financial liability must be a non-negative amount.'), { statusCode: 400 });
    const previousStatus = lossCase.status;
    for (const field of ['investigation', 'investigationNotes', 'decision', 'recoveryPayment', 'resolution', 'outcome']) {
      if (req.body[field] !== undefined) lossCase[field] = typeof req.body[field] === 'string' ? req.body[field].trim() : req.body[field];
    }
    if (req.body.financialLiability !== undefined) lossCase.financialLiability = Number(req.body.financialLiability);
    if (req.body.responsibleParty !== undefined) {
      const responsibleParty = await User.findOne({ _id: req.body.responsibleParty, isActive: true, department: lossCase.department }).session(session);
      if (!responsibleParty) throw Object.assign(new Error('Responsible party must be an active user in the case department.'), { statusCode: 400 });
      lossCase.responsibleParty = responsibleParty._id;
    }
    lossCase.status = nextStatus;
    if (req.body.decision || [LOST_ASSET_STATUSES.DECISION, LOST_ASSET_STATUSES.LIABILITY_ASSESSMENT].includes(nextStatus)) {
      if (!lossCase.decision?.trim()) throw Object.assign(new Error('A case decision is required before decision or liability assessment.'), { statusCode: 400 });
      lossCase.decisionBy = req.user._id;
      lossCase.decisionAt = new Date();
    }
    if (nextStatus === LOST_ASSET_STATUSES.RECOVERY_PAYMENT && !lossCase.recoveryPayment?.trim()) throw Object.assign(new Error('Recovery payment details are required before entering recovery payment.'), { statusCode: 400 });
    if (nextStatus === LOST_ASSET_STATUSES.RESOLVED) {
      if (!lossCase.resolution?.trim()) throw Object.assign(new Error('A resolution is required before resolving a case.'), { statusCode: 400 });
      if (lossCase.outcome !== 'recovered' && lossCase.outcome !== 'lost') throw Object.assign(new Error('Case outcome must be set before resolution.'), { statusCode: 400 });
      lossCase.resolvedBy = req.user._id;
      lossCase.resolvedAt = new Date();
    }
    if (nextStatus === LOST_ASSET_STATUSES.CLOSED) {
      if (previousStatus !== LOST_ASSET_STATUSES.RESOLVED && previousStatus !== LOST_ASSET_STATUSES.CLOSED) throw Object.assign(new Error('A case must be resolved before it can be closed.'), { statusCode: 409 });
      if (!lossCase.resolution?.trim()) throw Object.assign(new Error('A resolution is required before closing a case.'), { statusCode: 400 });
      lossCase.closedBy = req.user._id;
      lossCase.closedAt = new Date();
    }
    appendCaseAudit(lossCase, req.user._id, 'case_updated', req.body.notes || req.body.resolution, nextStatus);
    await lossCase.save({ session });
    await AuditLog.create([{ actor: req.user._id, actorRole: req.user.role, actorDepartment: req.user.department, action: `asset.loss_case_${nextStatus}`, entity: 'LostAssetCase', entityId: lossCase._id, previousValue: { status: previousStatus }, newValue: { status: lossCase.status, decision: lossCase.decision, financialLiability: lossCase.financialLiability, outcome: lossCase.outcome }, description: req.body.notes || req.body.resolution }], { session });
    if (supportsTransactions) await session.commitTransaction();
    const populated = await lossCase.populate([{ path: 'asset', select: 'assetTag status condition' }, { path: 'reportedBy', select: 'name email role' }, { path: 'assignedEmployee', select: 'name email department' }, { path: 'responsibleParty', select: 'name email department' }, { path: 'auditHistory.performedBy', select: 'name role' }]);
    res.json({ success: true, data: populated });
  } catch (error) {
    if (supportsTransactions) await session.abortTransaction();
    if (error.statusCode) return res.status(error.statusCode).json({ success: false, message: error.message });
    if (error.name === 'CastError') return res.status(400).json({ success: false, message: 'caseId must be a valid identifier.' });
    next(error);
  } finally { await session.endSession(); }
};

export default { listAssets, getAsset, createAsset, assignAsset, returnAsset, updateAssetCondition, retireAsset, transferAsset, reportLostAsset, listLostAssetCases, recoverLostAsset, updateLostAssetCase };

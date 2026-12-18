import mongoose from 'mongoose';
import AuditLog from '../models/AuditLog.js';
import Inventory from '../models/Inventory.js';
import Item from '../models/Item.js';
import MaterialRequest from '../models/MaterialRequest.js';
import MaterialReturn from '../models/MaterialReturn.js';
import RequestItem from '../models/RequestItem.js';
import StockTransaction from '../models/StockTransaction.js';
import User from '../models/User.js';
import { ROLES } from '../config/roles.js';
import { REQUEST_STATUSES, REQUEST_WORKFLOW_STATUSES } from '../constants/statuses.js';
import { notifyLowStock, notifyWorkflowNotification } from '../../socket.js';

const conditions = ['good', 'damaged', 'partially_damaged', 'defective', 'needs_repair', 'missing_parts', 'expired', 'obsolete'];
const dispositionFor = {
  good: { field: 'quantityOnHand', label: 'available' },
  damaged: { field: 'damagedQuantity', label: 'damaged' },
  partially_damaged: { field: 'damagedQuantity', label: 'damaged' },
  defective: { field: 'damagedQuantity', label: 'damaged' },
  needs_repair: { field: 'underRepairQuantity', label: 'under repair' },
  missing_parts: { field: 'quarantinedQuantity', label: 'quarantined' },
  expired: { field: 'quarantinedQuantity', label: 'quarantined' },
  obsolete: { field: 'quarantinedQuantity', label: 'quarantined' },
};
const nextReturnNumber = () => `RET-${new Date().getFullYear()}-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
const populateReturn = (query) => query
  .populate('request', 'requestCode requestDate requiredDate')
  .populate('requester', 'name email employeeId department')
  .populate('assignedStorekeeper', 'name email')
  .populate('item', 'name code unit materialType unitCost category')
  .populate('verificationTrail.actor', 'name role');

export const createMaterialReturn = async (req, res, next) => {
  const requestId = req.body.requestId;
  const requestItemId = req.body.requestItemId;
  const quantity = Number(req.body.quantity);
  const condition = req.body.condition;
  const reason = typeof req.body.reason === 'string' ? req.body.reason.trim() : '';
  if (!Number.isInteger(quantity) || quantity < 1 || !conditions.includes(condition) || !reason) {
    return res.status(400).json({ success: false, message: 'Select an issued material, valid quantity and condition, and provide a reason.' });
  }

  let lineId;
  let reserved = false;
  let returnCreated = false;
  try {
    const request = await MaterialRequest.findOne({
      _id: requestId,
      requester: req.user._id,
      status: { $in: [REQUEST_STATUSES.ISSUED, REQUEST_STATUSES.TRANSACTION_RECORDED, REQUEST_STATUSES.COMPLETED, REQUEST_WORKFLOW_STATUSES.FULLY_ISSUED, REQUEST_WORKFLOW_STATUSES.COMPLETED] },
    }).select('_id requestCode requester department assignedStorekeeper status requestDate requiredDate');
    if (!request) return res.status(404).json({ success: false, message: 'An issued request belonging to you was not found.' });
    if (!request.assignedStorekeeper) return res.status(409).json({ success: false, message: 'This issued request has no assigned storekeeper to receive the return.' });

    const line = await RequestItem.findOne({ _id: requestItemId, request: request._id })
      .populate('item', 'name code unit materialType unitCost category');
    if (!line?.item || line.item.materialType !== 'consumable' || line.issuedQuantity < 1) {
      return res.status(400).json({ success: false, message: 'Only consumable items actually issued on this request can be returned here.' });
    }

    const reservedLine = await RequestItem.findOneAndUpdate({
      _id: line._id,
      $expr: {
        $lte: [
          { $add: [{ $ifNull: ['$returnedQuantity', 0] }, { $ifNull: ['$returnReservedQuantity', 0] }, quantity] },
          '$issuedQuantity',
        ],
      },
    }, { $inc: { returnReservedQuantity: quantity } }, { returnDocument: 'after' });
    if (!reservedLine) return res.status(409).json({ success: false, message: 'Return quantity exceeds the amount issued and not already returned.' });
    lineId = line._id;
    reserved = true;

    const record = await MaterialReturn.create({
      returnNumber: nextReturnNumber(),
      request: request._id,
      requestItem: line._id,
      requester: req.user._id,
      assignedStorekeeper: request.assignedStorekeeper,
      department: request.department,
      item: line.item._id,
      issuedQuantity: line.issuedQuantity,
      quantity,
      reportedCondition: condition,
      reason: reason.slice(0, 1000),
      remarks: typeof req.body.remarks === 'string' ? req.body.remarks.trim().slice(0, 1000) : '',
      verificationTrail: [{ actor: req.user._id, role: req.user.role, action: 'submitted', condition, comments: reason.slice(0, 1000), ipAddress: req.ip }],
    });
    returnCreated = true;
    await notifyWorkflowNotification({ type: 'material_return_submitted', title: 'Material return needs store inspection', message: `${record.returnNumber} is ready for receiving inspection.`, userId: request.assignedStorekeeper, requestId: request._id });
    return res.status(201).json({ success: true, data: await populateReturn(MaterialReturn.findById(record._id)) });
  } catch (error) {
    if (reserved && !returnCreated) await RequestItem.updateOne({ _id: lineId, returnReservedQuantity: { $gte: quantity } }, { $inc: { returnReservedQuantity: -quantity } }).catch(() => {});
    if (error.name === 'CastError') return res.status(400).json({ success: false, message: 'The selected request or material is invalid.' });
    return next(error);
  }
};

export const listMaterialReturns = async (req, res, next) => {
  try {
    const scope = req.user.role === ROLES.REQUESTER
      ? { requester: req.user._id }
      : req.user.role === ROLES.STOREKEEPER
        ? { assignedStorekeeper: req.user._id }
        : { status: { $in: ['pending_clerk_verification', 'processing'] } };
    const filter = { ...scope };
    const allowedStatuses = ['pending_storekeeper_verification', 'pending_clerk_verification', 'processing', 'completed', 'rejected'];
    if (req.query.status && req.query.status !== 'all') {
      if (!allowedStatuses.includes(req.query.status)) return res.status(400).json({ success: false, message: 'Unsupported material-return status filter.' });
      if (req.user.role === ROLES.CLERK && !['pending_clerk_verification', 'processing'].includes(req.query.status)) return res.status(403).json({ success: false, message: 'Clerks may only filter returns in their verification queue.' });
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
      const searchConditions = [{ returnNumber: pattern }, { department: pattern }, { reason: pattern }];
      if (requesters.length) searchConditions.push({ requester: { $in: requesters.map((entry) => entry._id) } });
      if (items.length) searchConditions.push({ item: { $in: items.map((entry) => entry._id) } });
      if (requests.length) searchConditions.push({ request: { $in: requests.map((entry) => entry._id) } });
      filter.$or = searchConditions;
    }

    const page = Math.max(Number.parseInt(req.query.page, 10) || 1, 1);
    const limit = Math.min(Math.max(Number.parseInt(req.query.limit, 10) || 10, 1), 100);
    const [total, records, statusCounts] = await Promise.all([
      MaterialReturn.countDocuments(filter),
      populateReturn(MaterialReturn.find(filter).sort({ createdAt: -1, _id: -1 }).skip((page - 1) * limit).limit(limit)),
      MaterialReturn.aggregate([{ $match: scope }, { $group: { _id: '$status', count: { $sum: 1 } } }]),
    ]);
    const counts = Object.fromEntries(statusCounts.map((entry) => [entry._id, entry.count]));
    res.json({
      success: true,
      data: records,
      summary: {
        total: Object.values(counts).reduce((sum, count) => sum + count, 0),
        awaitingStore: counts.pending_storekeeper_verification || 0,
        awaitingClerk: counts.pending_clerk_verification || 0,
        completed: counts.completed || 0,
        rejected: counts.rejected || 0,
        byStatus: counts,
      },
      pagination: { page, limit, total, pages: Math.ceil(total / limit) },
    });
  } catch (error) { next(error); }
};

export const receiveMaterialReturn = async (req, res, next) => {
  try {
    const { approved = true, condition, comments = '' } = req.body;
    if (approved && !conditions.includes(condition)) return res.status(400).json({ success: false, message: 'Select a valid inspected material condition.' });
    if (!approved && !String(comments).trim()) return res.status(400).json({ success: false, message: 'Provide a reason before rejecting this return.' });
    const record = await MaterialReturn.findOneAndUpdate(
      { _id: req.params.id, assignedStorekeeper: req.user._id, status: 'pending_storekeeper_verification' },
      { $set: { status: approved ? 'pending_clerk_verification' : 'rejected', ...(approved ? { verifiedCondition: condition } : {}) }, $push: { verificationTrail: { actor: req.user._id, role: req.user.role, action: approved ? 'received' : 'rejected', ...(approved ? { condition } : {}), comments: String(comments).slice(0, 1000), ipAddress: req.ip } } },
      { returnDocument: 'after', runValidators: true },
    );
    if (!record) return res.status(404).json({ success: false, message: 'A return awaiting your inspection was not found.' });
    if (!approved) await RequestItem.updateOne({ _id: record.requestItem, returnReservedQuantity: { $gte: record.quantity } }, { $inc: { returnReservedQuantity: -record.quantity } });
    if (approved) await notifyWorkflowNotification({ type: 'material_return_received', title: 'Material return needs clerk verification', message: `${record.returnNumber} is inspected and awaiting final verification.`, roles: [ROLES.CLERK], requestId: record.request });
    res.json({ success: true, data: await populateReturn(MaterialReturn.findById(record._id)) });
  } catch (error) { next(error); }
};

export const verifyMaterialReturn = async (req, res, next) => {
  if (req.body.approved === false && !String(req.body.comments || '').trim()) return res.status(400).json({ success: false, message: 'Provide a reason before rejecting this return.' });
  const session = await mongoose.startSession();
  const supportsTransactions = mongoose.connection.getClient().topology?.description?.type !== 'Single';
  if (supportsTransactions) session.startTransaction();
  let record;
  let inventoryChange;
  let lineFinalizedId;
  let stockTransactionId;
  let auditId;
  let returnQuantity;
  try {
    record = await MaterialReturn.findOneAndUpdate(
      { _id: req.params.id, status: 'pending_clerk_verification' },
      { $set: { status: 'processing' } },
      { returnDocument: 'after', session },
    );
    if (!record) {
      if (supportsTransactions) await session.abortTransaction();
      return res.status(404).json({ success: false, message: 'A return awaiting clerk verification was not found.' });
    }
    returnQuantity = record.quantity;
    if (req.body.approved === false) {
      const released = await RequestItem.updateOne({ _id: record.requestItem, returnReservedQuantity: { $gte: record.quantity } }, { $inc: { returnReservedQuantity: -record.quantity } }, { session });
      if (!released.modifiedCount) throw Object.assign(new Error('The return reservation could not be released.'), { statusCode: 409 });
      record.status = 'rejected';
      record.verificationTrail.push({ actor: req.user._id, role: req.user.role, action: 'rejected', comments: String(req.body.comments || '').slice(0, 1000), ipAddress: req.ip });
      await record.save({ session });
      if (supportsTransactions) await session.commitTransaction();
      return res.json({ success: true, data: await populateReturn(MaterialReturn.findById(record._id)), message: 'Return rejected; inventory was not changed.' });
    }

    const condition = record.verifiedCondition;
    const disposition = dispositionFor[condition];
    if (!disposition) throw Object.assign(new Error('The return has no valid inspected condition.'), { statusCode: 409 });
    const inventory = await Inventory.findOneAndUpdate(
      { item: record.item },
      { $inc: { [disposition.field]: record.quantity }, $set: { lastUpdated: new Date() } },
      { returnDocument: 'after', session },
    );
    if (!inventory) throw Object.assign(new Error('Inventory record not found for this returned material.'), { statusCode: 404 });
    inventoryChange = { inventoryId: inventory._id, field: disposition.field, quantity: record.quantity };

    const finalizedLine = await RequestItem.findOneAndUpdate({
      _id: record.requestItem,
      returnReservedQuantity: { $gte: record.quantity },
      $expr: { $lte: [{ $add: [{ $ifNull: ['$returnedQuantity', 0] }, record.quantity] }, '$issuedQuantity'] },
    }, { $inc: { returnedQuantity: record.quantity, returnReservedQuantity: -record.quantity } }, { returnDocument: 'after', session });
    if (!finalizedLine) throw Object.assign(new Error('The issued quantity no longer has this return reserved.'), { statusCode: 409 });
    lineFinalizedId = finalizedLine._id;

    const previousAvailable = condition === 'good' ? inventory.quantityOnHand - record.quantity : inventory.quantityOnHand;
    const stockTransaction = (await StockTransaction.create([{
      item: record.item,
      itemType: 'consumable',
      transactionType: 'RETURN',
      quantity: record.quantity,
      ...(condition === 'good' ? { quantityDelta: record.quantity } : {}),
      previousQuantity: previousAvailable,
      newQuantity: inventory.quantityOnHand,
      reference: record._id,
      referenceModel: 'MaterialReturn',
      performedBy: req.user._id,
      notes: `${record.returnNumber}: ${record.reason}; disposition: ${disposition.label}`,
    }], { session }))[0];
    stockTransactionId = stockTransaction._id;
    const audit = (await AuditLog.create([{
      actor: req.user._id,
      actorRole: req.user.role,
      actorDepartment: record.department,
      action: 'material.return_verified',
      entity: 'MaterialReturn',
      entityId: record._id,
      previousValue: { status: 'pending_clerk_verification', [disposition.field]: inventory[disposition.field] - record.quantity },
      newValue: { status: 'completed', [disposition.field]: inventory[disposition.field], quantity: record.quantity, condition },
      description: `${record.returnNumber}: ${record.reason}`,
    }], { session }))[0];
    auditId = audit._id;

    record.status = 'completed';
    record.completedAt = new Date();
    record.verificationTrail.push({ actor: req.user._id, role: req.user.role, action: 'verified', condition, comments: String(req.body.comments || '').slice(0, 1000), ipAddress: req.ip });
    await record.save({ session });
    if (supportsTransactions) await session.commitTransaction();

    if (condition === 'good' && inventory.quantityOnHand <= inventory.reorderLevel) await notifyLowStock(inventory);
    await notifyWorkflowNotification({ type: 'material_return_verified', title: 'Material return completed', message: `${record.returnNumber} was recorded as ${disposition.label}.`, userId: record.requester, requestId: record.request });
    res.json({ success: true, data: await populateReturn(MaterialReturn.findById(record._id)), inventory });
  } catch (error) {
    if (supportsTransactions) await session.abortTransaction();
    else {
      if (auditId) await AuditLog.deleteOne({ _id: auditId });
      if (stockTransactionId) await StockTransaction.deleteOne({ _id: stockTransactionId });
      if (lineFinalizedId) await RequestItem.updateOne({ _id: lineFinalizedId, returnedQuantity: { $gte: returnQuantity } }, { $inc: { returnedQuantity: -returnQuantity, returnReservedQuantity: returnQuantity } }).catch(() => {});
      if (inventoryChange) await Inventory.updateOne({ _id: inventoryChange.inventoryId, [inventoryChange.field]: { $gte: inventoryChange.quantity } }, { $inc: { [inventoryChange.field]: -inventoryChange.quantity } }).catch(() => {});
      if (record) await MaterialReturn.updateOne({ _id: record._id, status: 'processing' }, { $set: { status: 'pending_clerk_verification' } }).catch(() => {});
    }
    if (error.statusCode) return res.status(error.statusCode).json({ success: false, message: error.message });
    next(error);
  } finally { await session.endSession(); }
};
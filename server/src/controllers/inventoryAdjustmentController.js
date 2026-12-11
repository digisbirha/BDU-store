import mongoose from 'mongoose';
import AuditLog from '../models/AuditLog.js';
import Inventory from '../models/Inventory.js';
import InventoryAdjustmentRequest from '../models/InventoryAdjustmentRequest.js';
import Item from '../models/Item.js';
import StockTransaction from '../models/StockTransaction.js';
import { ROLES } from '../config/roles.js';
import { notifyLowStock, notifyWorkflowNotification } from '../../socket.js';

const nextAdjustmentCode = () => `ADJ-${new Date().getFullYear()}-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
const populateAdjustment = (query) => query
  .populate('item', 'name code unit category')
  .populate('requestedBy', 'name email role department')
  .populate('approvals.actor', 'name role');

export const createInventoryAdjustmentRequest = async (req, res, next) => {
  try {
    const { itemId, adjustmentQuantity, reason } = req.body;
    const delta = Number(adjustmentQuantity);
    if (!Number.isInteger(delta) || delta === 0 || typeof reason !== 'string' || !reason.trim()) {
      return res.status(400).json({ success: false, message: 'Provide a non-zero whole-number adjustment and a reason.' });
    }
    const item = await Item.findOne({ _id: itemId, materialType: 'consumable', isActive: true }).select('_id');
    if (!item) return res.status(404).json({ success: false, message: 'Active consumable catalog item not found.' });
    const inventory = await Inventory.findOne({ item: item._id }).select('quantityOnHand');
    if (!inventory) return res.status(404).json({ success: false, message: 'Inventory record not found.' });
    const requestedQuantity = inventory.quantityOnHand + delta;
    if (requestedQuantity < 0) return res.status(400).json({ success: false, message: 'Stock adjustment cannot make inventory negative.' });
    const adjustment = await InventoryAdjustmentRequest.create({
      adjustmentCode: nextAdjustmentCode(),
      item: item._id,
      department: req.user.department || 'Store',
      requestedBy: req.user._id,
      baseQuantity: inventory.quantityOnHand,
      requestedQuantity,
      reason: reason.trim(),
    });
    await notifyWorkflowNotification({ type: 'inventory_adjustment_requested', title: 'Stock edit needs head review', message: `${adjustment.adjustmentCode} is waiting for head approval.`, roles: [ROLES.HEAD], adjustmentId: adjustment._id });
    res.status(201).json({ success: true, data: await populateAdjustment(InventoryAdjustmentRequest.findById(adjustment._id)) });
  } catch (error) {
    next(error);
  }
};

export const listInventoryAdjustmentRequests = async (req, res, next) => {
  try {
    const filters = {
      [ROLES.STOREKEEPER]: { requestedBy: req.user._id },
      [ROLES.HEAD]: { status: 'pending_head_approval' },
      [ROLES.PROPERTY_ADMIN]: { status: 'pending_property_admin_authorization' },
      [ROLES.CLERK]: { status: 'pending_clerk_verification' },
    };
    const filter = filters[req.user.role] || {};
    const requestedPage = Math.max(Number(req.query.page) || 1, 1);
    const limit = Math.min(Math.max(Number(req.query.limit) || 8, 1), 50);
    const total = await InventoryAdjustmentRequest.countDocuments(filter);
    const pages = Math.ceil(total / limit);
    const page = Math.min(requestedPage, Math.max(pages, 1));
    const records = await populateAdjustment(InventoryAdjustmentRequest.find(filter).sort({ createdAt: -1, _id: -1 }).skip((page - 1) * limit).limit(limit));
    res.json({ success: true, data: records, pagination: { page, limit, total, pages } });
  } catch (error) {
    next(error);
  }
};

const rejectRequest = async (request, req, nextStatus, session) => {
  request.status = 'rejected';
  request.approvals.push({ actor: req.user._id, role: req.user.role, action: 'rejected', comments: req.body.comments || '' });
  await request.save(session ? { session } : undefined);
  return { request, message: `Stock edit ${nextStatus} rejected; inventory was not changed.` };
};

export const approveInventoryAdjustment = async (req, res, next) => {
  try {
    const request = await InventoryAdjustmentRequest.findOne({ _id: req.params.id, status: 'pending_head_approval' });
    if (!request) return res.status(404).json({ success: false, message: 'A pending stock edit was not found.' });
    if (req.body.approved === false) {
      const result = await rejectRequest(request, req, 'head');
      return res.json({ success: true, data: result.request, message: result.message });
    }
    request.status = 'pending_property_admin_authorization';
    request.approvals.push({ actor: req.user._id, role: req.user.role, action: 'approved', comments: req.body.comments || '' });
    await request.save();
    await notifyWorkflowNotification({ type: 'inventory_adjustment_head_approved', title: 'Stock edit needs property authorization', message: `${request.adjustmentCode} was approved by the head.`, roles: [ROLES.PROPERTY_ADMIN], adjustmentId: request._id });
    res.json({ success: true, data: await populateAdjustment(InventoryAdjustmentRequest.findById(request._id)) });
  } catch (error) {
    next(error);
  }
};

export const authorizeInventoryAdjustment = async (req, res, next) => {
  try {
    const request = await InventoryAdjustmentRequest.findOne({ _id: req.params.id, status: 'pending_property_admin_authorization' });
    if (!request) return res.status(404).json({ success: false, message: 'A stock edit awaiting property authorization was not found.' });
    if (req.body.approved === false) {
      const result = await rejectRequest(request, req, 'property authorization');
      return res.json({ success: true, data: result.request, message: result.message });
    }
    request.status = 'pending_clerk_verification';
    request.approvals.push({ actor: req.user._id, role: req.user.role, action: 'authorized', comments: req.body.comments || '' });
    await request.save();
    await notifyWorkflowNotification({ type: 'inventory_adjustment_authorized', title: 'Stock edit needs clerk verification', message: `${request.adjustmentCode} is ready for clerk verification.`, roles: [ROLES.CLERK], adjustmentId: request._id });
    res.json({ success: true, data: await populateAdjustment(InventoryAdjustmentRequest.findById(request._id)) });
  } catch (error) {
    next(error);
  }
};

export const verifyInventoryAdjustment = async (req, res, next) => {
  const session = await mongoose.startSession();
  const supportsTransactions = mongoose.connection.getClient().topology?.description?.type !== 'Single';
  if (supportsTransactions) session.startTransaction();
  try {
    const request = await InventoryAdjustmentRequest.findOne({ _id: req.params.id, status: 'pending_clerk_verification' }).session(session);
    if (!request) {
      if (supportsTransactions) await session.abortTransaction();
      return res.status(404).json({ success: false, message: 'A stock edit awaiting clerk verification was not found.' });
    }
    if (req.body.approved === false) {
      const result = await rejectRequest(request, req, 'clerk verification', session);
      if (supportsTransactions) await session.commitTransaction();
      return res.json({ success: true, data: result.request, message: result.message });
    }
    const item = await Item.findOne({ _id: request.item, materialType: 'consumable', isActive: true }).session(session).select('_id');
    const inventory = item && await Inventory.findOneAndUpdate(
      { item: request.item, quantityOnHand: request.baseQuantity },
      { $set: { quantityOnHand: request.requestedQuantity, lastUpdated: new Date() } },
      { returnDocument: 'after', session },
    );
    if (!inventory) {
      request.status = 'stale';
      request.approvals.push({ actor: req.user._id, role: req.user.role, action: 'stale', comments: 'Inventory changed after this request was created; submit a fresh stock edit.' });
      await request.save({ session });
      if (supportsTransactions) await session.commitTransaction();
      return res.status(409).json({ success: false, data: request, message: 'Inventory changed since this edit was requested. The edit was not applied; submit a new request.' });
    }
    const delta = request.requestedQuantity - request.baseQuantity;
    const transaction = (await StockTransaction.create([{
      item: request.item,
      itemType: 'consumable',
      transactionType: 'ADJUSTMENT',
      quantity: Math.abs(delta),
      quantityDelta: delta,
      previousQuantity: request.baseQuantity,
      newQuantity: request.requestedQuantity,
      reference: request._id,
      referenceModel: 'InventoryAdjustment',
      performedBy: req.user._id,
      notes: request.reason,
    }], { session }))[0];
    await AuditLog.create([{
      actor: req.user._id,
      actorRole: req.user.role,
      actorDepartment: request.department,
      action: 'consumable.adjust',
      entity: 'Inventory',
      entityId: inventory._id,
      previousValue: { quantityOnHand: request.baseQuantity },
      newValue: { quantityOnHand: request.requestedQuantity },
      description: `${request.adjustmentCode}: ${request.reason}`,
    }], { session });
    request.status = 'applied';
    request.appliedAt = new Date();
    request.approvals.push({ actor: req.user._id, role: req.user.role, action: 'verified', comments: req.body.comments || '' });
    await request.save({ session });
    if (supportsTransactions) await session.commitTransaction();
    if (inventory.quantityOnHand <= inventory.reorderLevel) await notifyLowStock(inventory);
    await notifyWorkflowNotification({ type: 'inventory_adjustment_applied', title: 'Catalog stock updated', message: `${request.adjustmentCode} was verified and applied.`, roles: [ROLES.STOREKEEPER, ROLES.PROPERTY_ADMIN], adjustmentId: request._id, transactionId: transaction._id });
    res.json({ success: true, data: await populateAdjustment(InventoryAdjustmentRequest.findById(request._id)), inventory });
  } catch (error) {
    if (supportsTransactions) await session.abortTransaction();
    next(error);
  } finally {
    await session.endSession();
  }
};
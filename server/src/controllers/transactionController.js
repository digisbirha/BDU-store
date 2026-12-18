import mongoose from 'mongoose';
import StockTransaction from '../models/StockTransaction.js';
import MaterialRequest from '../models/MaterialRequest.js';
import Inventory from '../models/Inventory.js';
import RequestItem from '../models/RequestItem.js';
import Item from '../models/Item.js';
import AuditLog from '../models/AuditLog.js';
import { ROLES } from '../config/roles.js';
import { REQUEST_STATUSES, REQUEST_WORKFLOW_STATUSES, requireTransition } from '../utils/workflow.js';
import { notifyWorkflowNotification, notifyLowStock } from '../../socket.js';
import logger from '../utils/logger.js';
import Document from '../models/Document.js';
import { getSystemSetting } from '../services/systemSettingsService.js';

const normalizeTransactionType = (value) => {
  if (typeof value !== 'string') return value;
  const upper = value.trim().toUpperCase();
  const aliases = { IN: 'RETURN', OUT: 'ISSUE', ISSUE: 'ISSUE', RETURN: 'RETURN', ADJUSTMENT: 'ADJUSTMENT' };
  return aliases[upper] || upper;
};

const nextNumber = (prefix) => `${prefix}-${new Date().getFullYear()}-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;

export const listTransactions = async (req, res, next) => {
  try {
    const page = Math.max(Number.parseInt(req.query.page, 10) || 1, 1);
    const limit = Math.min(Math.max(Number.parseInt(req.query.limit, 10) || 10, 1), 100);
    const match = {};
    if (req.user.role === ROLES.CLERK) match.referenceModel = 'MaterialRequest';
    if (req.user.role === ROLES.HEAD) {
      const requestedDepartment = req.query.department?.trim();
      if (requestedDepartment && requestedDepartment !== req.user.department) {
        return res.status(403).json({ success: false, message: 'You can only view transactions for your authorized department.' });
      }
      match.department = req.user.department;
    }
    if (req.query.transactionType) {
      const normalized = normalizeTransactionType(req.query.transactionType);
      if (['ISSUE', 'RETURN', 'ADJUSTMENT'].includes(normalized)) match.transactionType = normalized;
    }
    if (req.query.itemId) match.item = new mongoose.Types.ObjectId(req.query.itemId);
    if (req.query.requestId) match.reference = new mongoose.Types.ObjectId(req.query.requestId);
    if (req.query.department && req.user.role !== ROLES.HEAD) match.department = req.query.department;
    if (req.query.from || req.query.to) {
      match.transactionDate = {};
      if (req.query.from) match.transactionDate.$gte = new Date(req.query.from);
      if (req.query.to) match.transactionDate.$lte = new Date(`${req.query.to}T23:59:59.999Z`);
    }
    const search = req.query.search?.trim();
    const postMatch = [];
    if (req.query.status) postMatch.push({ 'request.status': req.query.status });
    if (req.query.requestSearch?.trim()) postMatch.push({ 'request.requestCode': { $regex: req.query.requestSearch.trim(), $options: 'i' } });
    if (req.query.itemSearch?.trim()) postMatch.push({ $or: [{ 'item.name': { $regex: req.query.itemSearch.trim(), $options: 'i' } }, { 'item.code': { $regex: req.query.itemSearch.trim(), $options: 'i' } }] });
    if (search) postMatch.push({ $or: [{ transactionNumber: { $regex: search, $options: 'i' } }, { documentNumber: { $regex: search, $options: 'i' } }, { notes: { $regex: search, $options: 'i' } }, { 'request.requestCode': { $regex: search, $options: 'i' } }, { 'request.department': { $regex: search, $options: 'i' } }, { 'item.name': { $regex: search, $options: 'i' } }, { 'item.code': { $regex: search, $options: 'i' } }, { 'performedBy.name': { $regex: search, $options: 'i' } }] });
    const pipeline = [
      { $match: match },
      { $lookup: { from: MaterialRequest.collection.name, localField: 'reference', foreignField: '_id', as: 'request' } },
      { $unwind: { path: '$request', preserveNullAndEmptyArrays: true } },
      { $lookup: { from: Item.collection.name, localField: 'item', foreignField: '_id', as: 'item' } },
      { $unwind: { path: '$item', preserveNullAndEmptyArrays: true } },
      { $lookup: { from: 'users', localField: 'performedBy', foreignField: '_id', as: 'performedBy' } },
      { $unwind: { path: '$performedBy', preserveNullAndEmptyArrays: true } },
      { $lookup: { from: Document.collection.name, localField: '_id', foreignField: 'reference', as: 'relatedDocuments' } },
      { $match: postMatch.length ? { $and: postMatch } : {} },
      { $sort: { transactionDate: -1, _id: -1 } },
      { $facet: { metadata: [{ $count: 'total' }], data: [{ $skip: (page - 1) * limit }, { $limit: limit }] } },
    ];
    const [result] = await StockTransaction.aggregate(pipeline);
    const data = (result?.data || []).map((transaction) => ({
      ...transaction,
      transactionNumber: transaction.transactionNumber || transaction.documentNumber || `TX-${transaction._id.toString().slice(-8).toUpperCase()}`,
      requestNumber: transaction.request?.requestCode || (transaction.referenceModel === 'MaterialRequest' ? 'Request record' : 'Unlinked transaction'),
      department: transaction.department || transaction.request?.department || 'Not assigned',
      performedBy: transaction.performedBy || { name: 'System record' },
      item: transaction.item || { name: transaction.itemType === 'non_consumable' ? 'Fixed asset transaction' : 'Inventory item', code: 'Catalog item unavailable', materialType: transaction.itemType },
      status: transaction.request?.status || 'recorded',
      asset: transaction.item?.materialType === 'non_consumable' ? { item: transaction.item } : null,
      relatedDocument: transaction.relatedDocuments?.[0] ? { _id: transaction.relatedDocuments[0]._id, documentNumber: transaction.relatedDocuments[0].documentNumber, originalName: transaction.relatedDocuments[0].originalName, fileType: transaction.relatedDocuments[0].fileType, downloadUrl: `/api/documents/${transaction.relatedDocuments[0]._id}/download` } : null,
    }));
    const total = result?.metadata?.[0]?.total || 0;
    res.json({ success: true, data, pagination: { page, limit, total, pages: Math.ceil(total / limit) } });
  } catch (error) {
    if (error.name === 'CastError' || error.name === 'BSONError') return res.status(400).json({ success: false, message: 'A supplied transaction filter is invalid.' });
    next(error);
  }
};

export const recordTransaction = async (req, res, next) => {
  const session = await mongoose.startSession();
  const supportsTransactions = mongoose.connection.getClient().topology?.description?.type !== 'Single';
  if (supportsTransactions) session.startTransaction();
  try {
    const { itemId, requestItemId, transactionType, quantity, notes, requestId } = req.body;
    const normalizedType = normalizeTransactionType(transactionType);
    if (!['ISSUE', 'RETURN', 'ADJUSTMENT'].includes(normalizedType) || !Number.isInteger(Number(quantity)) || Number(quantity) <= 0) throw Object.assign(new Error('Use a positive integer quantity and a supported ISSUE, RETURN, or ADJUSTMENT transaction type.'), { statusCode: 400 });
    if (normalizedType === 'ADJUSTMENT' && !requestId) throw Object.assign(new Error('Unlinked stock adjustments must use the inventory approval workflow.'), { statusCode: 403 });
    if (req.user.role === ROLES.CLERK && !requestId) throw Object.assign(new Error('Clerks may only record transactions linked to an issued request.'), { statusCode: 403 });
    let request;
    let requestItem;
    const item = await Item.findOne({ _id: itemId, isActive: true }).session(session).select('_id materialType');
    if (!item) throw Object.assign(new Error('The item is not active or does not exist.'), { statusCode: 400 });

    if (requestId) {
      if (normalizedType !== 'ISSUE') throw Object.assign(new Error('Request-linked clerk transactions must be outbound ISSUE records.'), { statusCode: 400 });
      request = await MaterialRequest.findById(requestId).session(session);
      if (!request) throw Object.assign(new Error('Related request not found.'), { statusCode: 404 });
      if (![REQUEST_WORKFLOW_STATUSES.PARTIALLY_ISSUED, REQUEST_WORKFLOW_STATUSES.FULLY_ISSUED, REQUEST_STATUSES.ISSUED].includes(request.status)) throw Object.assign(new Error('Only a physically issued request can be verified by a Clerk.'), { statusCode: 409 });
      if (requestItemId && !mongoose.isValidObjectId(requestItemId)) throw Object.assign(new Error('requestItemId must be a valid request item identifier.'), { statusCode: 400 });
      const requestItems = await RequestItem.find({ request: request._id, item: itemId }).session(session);
      if (requestItemId) requestItem = requestItems.find((line) => line._id.toString() === requestItemId);
      const requestTransactions = await StockTransaction.find({
        reference: request._id,
        referenceModel: 'MaterialRequest',
        item: itemId,
        transactionType: 'ISSUE',
      }).sort({ transactionDate: -1 }).session(session);
      if (!requestItemId) {
        const linkedTransaction = requestTransactions.find((entry) => entry.requestItem && !entry.clerkVerifiedAt) || requestTransactions.find((entry) => entry.requestItem);
        if (linkedTransaction?.requestItem) {
          requestItem = requestItems.find((line) => line._id.toString() === linkedTransaction.requestItem.toString());
        } else if (requestItems.length === 1) {
          requestItem = requestItems[0];
        } else if (requestItems.length > 1) {
          throw Object.assign(new Error('Specify requestItemId when the request contains multiple lines for this item.'), { statusCode: 400 });
        }
      }
      if (!requestItem || !['consumable', 'non_consumable'].includes(item.materialType) || Number(quantity) > requestItem.issuedQuantity) throw Object.assign(new Error('The transaction item and quantity do not match the issued request items.'), { statusCode: 400 });
      const eligibleTransactions = requestTransactions.filter((entry) => (
        (!entry.requestItem || entry.requestItem.toString() === requestItem._id.toString()) &&
        entry.quantity === Number(quantity)
      ));
      const requestTransactionCandidate = eligibleTransactions.find((entry) => !entry.clerkVerifiedAt) || eligibleTransactions[0];
      if (!requestTransactionCandidate) throw Object.assign(new Error('No Storekeeper stock transaction exists for this issued request item.'), { statusCode: 409 });
      const requestTransaction = await StockTransaction.findOneAndUpdate(
        { _id: requestTransactionCandidate._id, clerkVerifiedAt: null },
        { $set: { clerkVerifiedBy: req.user._id, clerkVerifiedAt: new Date(), clerkNotes: String(notes || '').trim().slice(0, 500) } },
        { new: true, session },
      );
      if (requestTransaction) {
        const previousStatus = request.status;
        if (request.status === REQUEST_STATUSES.ISSUED) {
          const issuedLines = await RequestItem.find({ request: request._id }).session(session).select('requestedQuantity approvedQuantity issuedQuantity');
          const fullyIssued = issuedLines.every((line) => line.issuedQuantity >= (line.approvedQuantity ?? line.requestedQuantity));
          const nextStatus = fullyIssued ? REQUEST_STATUSES.COMPLETED : REQUEST_STATUSES.TRANSACTION_RECORDED;
          if (fullyIssued) {
            requireTransition(request, REQUEST_STATUSES.TRANSACTION_RECORDED, { actor: req.user });
            requireTransition({ status: REQUEST_STATUSES.TRANSACTION_RECORDED }, REQUEST_STATUSES.COMPLETED, { actor: req.user });
          } else {
            requireTransition(request, nextStatus, { actor: req.user });
          }
          request.status = nextStatus;
          if (fullyIssued) request.completedAt = new Date();
        }
        request.logs.push({ action: 'Clerk verified existing Storekeeper stock transaction', performedBy: req.user._id, fromStatus: previousStatus, toStatus: request.status, comments: requestTransaction.clerkNotes });
        await request.save({ session });
        await AuditLog.create([{ actor: req.user._id, actorRole: req.user.role, actorDepartment: req.user.department, action: 'transaction.clerk_verified', entity: 'StockTransaction', entityId: requestTransaction._id, newValue: { clerkVerifiedBy: req.user._id, clerkVerifiedAt: requestTransaction.clerkVerifiedAt }, description: requestTransaction.clerkNotes }], { session });
      }
      if (supportsTransactions) await session.commitTransaction();
      const verifiedTransaction = requestTransaction || requestTransactionCandidate;
      logger.info('Existing request stock transaction verified by Clerk', { requestId, transactionId: verifiedTransaction._id.toString() });
      return res.json({ success: true, data: verifiedTransaction, existing: true });
    } else if (req.user.role === ROLES.CLERK) {
      throw Object.assign(new Error('Clerks cannot record unlinked stock movements.'), { statusCode: 403 });
    } else if (item.materialType !== 'consumable') {
      throw Object.assign(new Error('Unlinked stock movements are only valid for consumable items.'), { statusCode: 400 });
    }

    const inventory = await Inventory.findOne({ item: itemId }).session(session);
    if (!inventory) throw Object.assign(new Error('Inventory record not found for this item.'), { statusCode: 404 });
    const mutatesStock = true;
    let previousQuantity = inventory?.quantityOnHand || 0;
    let newQuantity = previousQuantity;

    if (mutatesStock) {
      const delta = normalizedType === 'ISSUE' ? -Number(quantity) : normalizedType === 'RETURN' ? Number(quantity) : 0;
      const stockFilter = { _id: inventory._id };
      if (delta < 0) stockFilter.quantityOnHand = { $gte: Math.abs(delta) };
      const updatedInventory = await Inventory.findOneAndUpdate(
        stockFilter,
        { $inc: { quantityOnHand: delta }, $set: { lastUpdated: new Date() } },
        { returnDocument: 'after', session },
      );
      if (!updatedInventory) throw Object.assign(new Error('Insufficient stock for this transaction.'), { statusCode: 400 });
      previousQuantity = updatedInventory.quantityOnHand - delta;
      newQuantity = updatedInventory.quantityOnHand;
    }

    const transactionNumber = nextNumber('TRX');
    const documentNumber = nextNumber('ISS');
    const transaction = new StockTransaction({
      transactionNumber,
      documentNumber,
      item: itemId,
      transactionType: normalizedType,
      quantity: Number(quantity),
      quantityDelta: normalizedType === 'ISSUE' ? -Number(quantity) : Number(quantity),
      previousQuantity,
      newQuantity,
      performedBy: req.user.id,
      notes,
    });

    await transaction.save({ session });
    if (mutatesStock) {
      await AuditLog.create([{ actor: req.user._id, actorRole: req.user.role, actorDepartment: req.user.department, action: `inventory.${transactionType}`, entity: 'Inventory', entityId: inventory._id, previousValue: { quantityOnHand: previousQuantity }, newValue: { quantityOnHand: newQuantity }, description: notes }], { session });
      if (newQuantity <= inventory.reorderLevel) await notifyLowStock({ ...inventory.toObject(), quantityOnHand: newQuantity });
    }

    if (supportsTransactions) await session.commitTransaction();
    logger.info('Transaction recorded', { itemId, transactionType, quantity });
    res.status(201).json({ success: true, data: transaction });
  } catch (err) {
    if (supportsTransactions) await session.abortTransaction();
    if (err.statusCode) return res.status(err.statusCode).json({ success: false, message: err.message });
    next(err);
  } finally { await session.endSession(); }
};

export const getTransactionHistory = async (req, res, next) => {
  try {
    const { itemId } = req.params;
    if (!mongoose.isValidObjectId(itemId)) return res.status(400).json({ success: false, message: 'itemId must be a valid identifier.' });

    const filter = { item: itemId };
    if (req.user.role === ROLES.CLERK) {
      filter.referenceModel = 'MaterialRequest';
    } else if (req.user.role === ROLES.STOREKEEPER) {
      const assignedRequestIds = await MaterialRequest.find({ assignedStorekeeper: req.user._id }).distinct('_id');
      filter.$or = [
        { performedBy: req.user._id },
        { referenceModel: 'MaterialRequest', reference: { $in: assignedRequestIds } },
      ];
    } else if (![ROLES.ADMIN, ROLES.PROPERTY_ADMIN].includes(req.user.role)) {
      return res.status(403).json({ success: false, message: 'You do not have permission to access transaction history.' });
    }

    const transactions = await StockTransaction.find(filter)
      .populate('item')
      .populate('performedBy', 'name email')
      .populate('reference', 'requestCode department status assignedStorekeeper')
      .sort({ transactionDate: -1 });

    res.json({ success: true, data: transactions });
  } catch (err) {
    next(err);
  }
};

export const recordStockMovement = async (req, res, next) => {
  const session = await mongoose.startSession();
  const supportsTransactions = mongoose.connection.getClient().topology?.description?.type !== 'Single';
  if (supportsTransactions) session.startTransaction();
  try {
    const inventorySettings = await getSystemSetting('inventory');
    const { itemId, quantity, adjustmentQuantity, reason, notes } = req.body;
    const transactionType = req.path.endsWith('/adjust') ? 'ADJUSTMENT' : 'RETURN';
    if (transactionType === 'ADJUSTMENT' && inventorySettings.adjustmentApproval && req.user.role !== ROLES.ADMIN) throw Object.assign(new Error('Stock adjustments require administrator approval.'), { statusCode: 403 });
    const item = await Item.findOne({ _id: itemId, materialType: 'consumable', isActive: true }).session(session).select('_id');
    if (!item) throw Object.assign(new Error('Only active consumable items can receive stock movements.'), { statusCode: 400 });
    const delta = transactionType === 'ADJUSTMENT' ? Number(adjustmentQuantity) : Number(quantity);
    if (!Number.isInteger(delta) || delta === 0 || (transactionType === 'RETURN' && delta < 1)) return res.status(400).json({ success: false, message: 'Provide a valid non-zero stock movement quantity.' });
    const filter = { item: item._id };
    if (delta < 0) filter.quantityOnHand = { $gte: Math.abs(delta) };
    const inventory = await Inventory.findOneAndUpdate(filter, { $inc: { quantityOnHand: delta }, $set: { lastUpdated: new Date() } }, { returnDocument: 'after', session });
    if (!inventory) throw Object.assign(new Error(delta < 0 ? 'Stock adjustment cannot make inventory negative.' : 'Inventory record not found.'), { statusCode: delta < 0 ? 400 : 404 });
    const previousQuantity = inventory.quantityOnHand - delta;
    const transaction = (await StockTransaction.create([{ item: item._id, itemType: 'consumable', transactionType, quantity: Math.abs(delta), quantityDelta: delta, previousQuantity, newQuantity: inventory.quantityOnHand, performedBy: req.user._id, notes: reason || notes }], { session }))[0];
    await AuditLog.create([{ actor: req.user._id, actorRole: req.user.role, actorDepartment: req.user.department, action: transactionType === 'RETURN' ? 'consumable.receive' : 'consumable.adjust', entity: 'Inventory', entityId: inventory._id, previousValue: { quantityOnHand: previousQuantity }, newValue: { quantityOnHand: inventory.quantityOnHand }, description: reason || notes }], { session });
    if (supportsTransactions) await session.commitTransaction();
    if (inventory.quantityOnHand <= inventory.reorderLevel) await notifyLowStock(inventory);
    if (transactionType === 'RETURN') await notifyWorkflowNotification({ type: 'return_recorded', title: 'Stock returned', message: `${quantity} units were returned to stock.`, roles: [ROLES.STOREKEEPER, ROLES.PROPERTY_ADMIN, ROLES.ADMIN], transactionId: transaction._id });
    res.status(201).json({ success: true, data: transaction });
  } catch (err) {
    if (supportsTransactions) await session.abortTransaction();
    next(err);
  } finally { await session.endSession(); }
};

export default { recordTransaction, listTransactions, getTransactionHistory, recordStockMovement };

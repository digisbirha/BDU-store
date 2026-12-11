import mongoose from 'mongoose';
import StockTransaction from '../models/StockTransaction.js';
import MaterialRequest from '../models/MaterialRequest.js';
import Inventory from '../models/Inventory.js';
import RequestItem from '../models/RequestItem.js';
import Item from '../models/Item.js';
import User from '../models/User.js';
import AuditLog from '../models/AuditLog.js';
import { ROLES } from '../config/roles.js';
import { REQUEST_STATUSES, requireTransition } from '../utils/workflow.js';
import { notifyWorkflowNotification, notifyLowStock } from '../../socket.js';
import logger from '../utils/logger.js';
import Document from '../models/Document.js';
import { generateIssueSlapPDF } from '../services/pdfService.js';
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
    const { itemId, transactionType, quantity, notes, requestId } = req.body;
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
      if (request.status !== REQUEST_STATUSES.ISSUED) throw Object.assign(new Error('Only an issued, non-rejected request can be recorded by a Clerk.'), { statusCode: 409 });
      requestItem = await RequestItem.findOne({ request: request._id, item: itemId }).session(session);
      if (!requestItem || item.materialType !== 'consumable' && item.materialType !== 'non_consumable' || Number(quantity) > requestItem.issuedQuantity) throw Object.assign(new Error('The transaction item and quantity do not match the issued request items.'), { statusCode: 400 });
    } else if (req.user.role === ROLES.CLERK) {
      throw Object.assign(new Error('Clerks cannot record unlinked stock movements.'), { statusCode: 403 });
    } else if (item.materialType !== 'consumable') {
      throw Object.assign(new Error('Unlinked stock movements are only valid for consumable items.'), { statusCode: 400 });
    }

    const inventory = request ? null : await Inventory.findOne({ item: itemId }).session(session);
    if (!request && !inventory) throw Object.assign(new Error('Inventory record not found for this item.'), { statusCode: 404 });
    const mutatesStock = !requestId;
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
      quantityDelta: request ? undefined : normalizedType === 'ISSUE' ? -Number(quantity) : Number(quantity),
      previousQuantity,
      newQuantity,
      performedBy: req.user.id,
      notes,
      reference: request?._id,
      referenceModel: request ? 'MaterialRequest' : undefined,
    });

    await transaction.save({ session });

    const issueDocument = request ? await (async () => {
      const populatedRequest = await MaterialRequest.findById(request._id)
        .populate('requester', 'name email employeeId department')
        .populate('assignedStorekeeper', 'name email')
        .populate({ path: 'items', select: 'item requestedQuantity approvedQuantity issuedQuantity', populate: { path: 'item', select: 'name code materialType' } })
        .session(session);
      const pdfResult = await generateIssueSlapPDF({
        transaction,
        request: populatedRequest,
        requester: populatedRequest.requester,
        storekeeper: populatedRequest.assignedStorekeeper,
        clerk: await User.findById(req.user._id).select('name email').lean(),
      });

      return (await Document.create([{
        documentNumber,
        fileName: pdfResult.fileName,
        originalName: pdfResult.fileName,
        filePath: pdfResult.filePath,
        fileType: pdfResult.fileType,
        fileSize: pdfResult.fileSize,
        reference: transaction._id,
        referenceModel: 'StockTransaction',
        uploadedBy: req.user._id,
        metadata: { ...pdfResult.metadata, type: 'issue_slip', requestId: request._id, transactionNumber },
      }], { session }))[0];
    })() : null;

    if (request) {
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
      request.logs.push({ action: 'Clerk recorded transaction', performedBy: req.user._id });
      await request.save({ session });
      await AuditLog.create([{ actor: req.user._id, actorRole: req.user.role, actorDepartment: req.user.department, action: 'transaction.recorded', entity: 'MaterialRequest', entityId: request._id, previousValue: { status: REQUEST_STATUSES.ISSUED }, newValue: { status: request.status, transactionNumber, documentNumber, documentId: issueDocument._id }, description: notes }], { session });
    }

    if (mutatesStock) {
      await AuditLog.create([{ actor: req.user._id, actorRole: req.user.role, actorDepartment: req.user.department, action: `inventory.${transactionType}`, entity: 'Inventory', entityId: inventory._id, previousValue: { quantityOnHand: previousQuantity }, newValue: { quantityOnHand: newQuantity }, description: notes }], { session });
      if (newQuantity <= inventory.reorderLevel) await notifyLowStock({ ...inventory.toObject(), quantityOnHand: newQuantity });
    }

    if (supportsTransactions) await session.commitTransaction();
    if (request) {
      notifyWorkflowNotification({ type: 'transaction_recorded', title: 'Transaction recorded', message: `Transaction ${transactionNumber} for ${request.requestCode} was recorded successfully.`, userId: request.requester, roles: [ROLES.ADMIN], requestId: request._id, transactionId: transaction._id });
      notifyWorkflowNotification({ type: 'document_generated', title: 'Issue document generated', message: `Issue document ${documentNumber} is available for ${request.requestCode}.`, userId: request.requester, requestId: request._id, transactionId: transaction._id });
    }
    logger.info('Transaction recorded', { itemId, transactionType, quantity });
    res.status(201).json({ success: true, data: transaction, document: issueDocument });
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

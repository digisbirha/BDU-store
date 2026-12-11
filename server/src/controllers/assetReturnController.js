import mongoose from 'mongoose';
import Asset from '../models/Asset.js';
import AssetReturn from '../models/AssetReturn.js';
import AuditLog from '../models/AuditLog.js';
import MaterialRequest from '../models/MaterialRequest.js';
import { ROLES } from '../config/roles.js';
import { notifyWorkflowNotification } from '../../socket.js';

const conditions = ['new', 'good', 'fair', 'damaged', 'critical'];
const populatedReturn = (query) => query
  .populate({ path: 'asset', select: 'assetTag serialNumber condition status location' })
  .populate('item', 'name code unit')
  .populate('request', 'requestCode')
  .populate('requester', 'name email department')
  .populate('assignedStorekeeper', 'name email')
  .populate('verificationTrail.actor', 'name role');

export const listAssetReturns = async (req, res, next) => {
  try {
    const filter = req.user.role === ROLES.REQUESTER
      ? { requester: req.user._id }
      : req.user.role === ROLES.STOREKEEPER
        ? { assignedStorekeeper: req.user._id }
        : { status: { $in: ['pending_clerk_verification', 'processing', 'completed', 'rejected'] } };
    if (req.query.status && req.query.status !== 'all') {
      const allowed = ['pending_storekeeper_verification', 'pending_clerk_verification', 'processing', 'completed', 'rejected'];
      if (!allowed.includes(req.query.status)) return res.status(400).json({ success: false, message: 'Unsupported asset-return status.' });
      if (req.user.role === ROLES.CLERK && !['pending_clerk_verification', 'processing', 'completed', 'rejected'].includes(req.query.status)) return res.status(403).json({ success: false, message: 'Clerks may only view their asset-return verification queue.' });
      filter.status = req.query.status;
    }
    const records = await populatedReturn(AssetReturn.find(filter).sort({ createdAt: -1, _id: -1 }).limit(100));
    const counts = await AssetReturn.aggregate([{ $match: req.user.role === ROLES.REQUESTER ? { requester: req.user._id } : req.user.role === ROLES.STOREKEEPER ? { assignedStorekeeper: req.user._id } : {} }, { $group: { _id: '$status', count: { $sum: 1 } } }]);
    res.json({ success: true, data: records, summary: Object.fromEntries(counts.map(({ _id, count }) => [_id, count])) });
  } catch (error) { next(error); }
};

export const createAssetReturnRequest = async (req, res, next) => {
  const reason = typeof req.body.reason === 'string' ? req.body.reason.trim() : '';
  if (reason.length < 5 || reason.length > 1000) return res.status(400).json({ success: false, message: 'Provide a return reason of 5 to 1000 characters.' });
  let lockedAssetId;
  let createdReturnId;
  let auditId;
  try {
    const asset = await Asset.findOne({ _id: req.params.id, assignedTo: req.user._id, status: 'assigned', returnPending: { $ne: true } }).populate('item', 'name code materialType');
    if (!asset) return res.status(404).json({ success: false, message: 'An assigned asset belonging to you was not found, or its return is already under review.' });
    if (asset.item?.materialType !== 'non_consumable') return res.status(400).json({ success: false, message: 'Only assigned fixed assets can use this return workflow.' });
    const request = asset.request ? await MaterialRequest.findById(asset.request).select('_id requestCode assignedStorekeeper department').lean() : null;
    if (!request?.assignedStorekeeper) return res.status(409).json({ success: false, message: 'This asset has no assigned Storekeeper to receive it. Contact Property Administration.' });
    const lockedAsset = await Asset.findOneAndUpdate(
      { _id: asset._id, assignedTo: req.user._id, status: 'assigned', returnPending: { $ne: true } },
      { $set: { returnPending: true } },
      { returnDocument: 'after' },
    );
    if (!lockedAsset) return res.status(409).json({ success: false, message: 'The asset changed while the return was being submitted. Refresh and try again.' });
    lockedAssetId = asset._id;
    const record = await AssetReturn.create({
      asset: asset._id,
      assetTag: asset.assetTag,
      item: asset.item._id,
      request: request._id,
      requester: req.user._id,
      assignedStorekeeper: request.assignedStorekeeper,
      department: request.department || asset.department,
      reason,
      verificationTrail: [{ actor: req.user._id, role: req.user.role, action: 'submitted', comments: reason, ipAddress: req.ip }],
    });
    createdReturnId = record._id;
    const audit = await AuditLog.create({ actor: req.user._id, actorRole: req.user.role, actorDepartment: req.user.department, action: 'asset.return_requested', entity: 'Asset', entityId: asset._id, newValue: { returnId: record._id, status: record.status, assetTag: asset.assetTag }, description: reason });
    auditId = audit._id;
    await notifyWorkflowNotification({ type: 'asset_return_submitted', title: 'Fixed asset return needs inspection', message: `${asset.assetTag} return is awaiting Storekeeper receipt.`, userId: request.assignedStorekeeper, requestId: request._id, assetId: asset._id });
    res.status(201).json({ success: true, data: await populatedReturn(AssetReturn.findById(record._id)) });
  } catch (error) {
    if (auditId) await AuditLog.deleteOne({ _id: auditId }).catch(() => {});
    if (createdReturnId) await AssetReturn.deleteOne({ _id: createdReturnId }).catch(() => {});
    if (lockedAssetId) await Asset.updateOne({ _id: lockedAssetId, returnPending: true }, { $set: { returnPending: false } }).catch(() => {});
    next(error);
  }
};

export const receiveAssetReturn = async (req, res, next) => {
  const { approved = true, condition, comments = '' } = req.body;
  const inspectionNote = typeof comments === 'string' ? comments.trim() : '';
  if (approved && !conditions.includes(condition)) return res.status(400).json({ success: false, message: 'Select the inspected asset condition.' });
  if (inspectionNote.length < 5 || inspectionNote.length > 1000) return res.status(400).json({ success: false, message: 'Provide Storekeeper handover notes of 5 to 1000 characters.' });
  let record;
  let assetReleased = false;
  try {
    record = await AssetReturn.findOneAndUpdate(
      { _id: req.params.returnId, assignedStorekeeper: req.user._id, status: 'pending_storekeeper_verification' },
      { $set: { status: 'processing' } },
      { returnDocument: 'after', runValidators: true },
    );
    if (!record) return res.status(404).json({ success: false, message: 'A fixed-asset return awaiting your receipt was not found.' });
    if (!approved) {
      const released = await Asset.updateOne({ _id: record.asset, returnPending: true, assignedTo: record.requester }, { $set: { returnPending: false } });
      if (!released.modifiedCount) {
        await AssetReturn.updateOne({ _id: record._id, status: 'processing' }, { $set: { status: 'pending_storekeeper_verification' } });
        return res.status(409).json({ success: false, message: 'The pending asset-return lock could not be released; no rejection was recorded.' });
      }
      assetReleased = true;
      record.status = 'rejected';
      record.verificationTrail.push({ actor: req.user._id, role: req.user.role, action: 'rejected', comments: inspectionNote, ipAddress: req.ip });
      await record.save();
      await AuditLog.create({ actor: req.user._id, actorRole: req.user.role, actorDepartment: req.user.department, action: 'asset.return_rejected', entity: 'Asset', entityId: record.asset, newValue: { returnId: record._id, status: 'rejected' }, description: inspectionNote });
      await notifyWorkflowNotification({ type: 'asset_return_rejected', title: 'Asset return needs follow-up', message: `${record.assetTag} return was not accepted by the Storekeeper.`, userId: record.requester, requestId: record.request, assetId: record.asset });
    } else {
      record.status = 'pending_clerk_verification';
      record.inspectedCondition = condition;
      record.storekeeperComments = inspectionNote;
      record.verificationTrail.push({ actor: req.user._id, role: req.user.role, action: 'received', condition, comments: inspectionNote, ipAddress: req.ip });
      await record.save();
      await notifyWorkflowNotification({ type: 'asset_return_received', title: 'Fixed asset return needs Clerk verification', message: `${record.assetTag} was received and awaits final verification.`, roles: [ROLES.CLERK], requestId: record.request, assetId: record.asset });
    }
    res.json({ success: true, data: await populatedReturn(AssetReturn.findById(record._id)) });
  } catch (error) {
    if (record) {
      if (assetReleased) await Asset.updateOne({ _id: record.asset, returnPending: false, assignedTo: record.requester }, { $set: { returnPending: true } }).catch(() => {});
      await AssetReturn.updateOne({ _id: record._id, status: 'processing' }, { $set: { status: 'pending_storekeeper_verification' } }).catch(() => {});
    }
    next(error);
  }
};

export const verifyAssetReturn = async (req, res, next) => {
  const comments = typeof req.body.comments === 'string' ? req.body.comments.trim() : '';
  const approved = req.body.approved !== false;
  if (!approved && comments.length < 5) return res.status(400).json({ success: false, message: 'Provide a reason of at least 5 characters before rejecting this return.' });
  const session = await mongoose.startSession();
  const supportsTransactions = mongoose.connection.getClient().topology?.description?.type !== 'Single';
  if (supportsTransactions) session.startTransaction();
  let record;
  let previousAsset;
  let updatedAsset;
  let auditId;
  try {
    record = await AssetReturn.findOneAndUpdate({ _id: req.params.returnId, status: 'pending_clerk_verification' }, { $set: { status: 'processing' } }, { returnDocument: 'after', session });
    if (!record) {
      if (supportsTransactions) await session.abortTransaction();
      return res.status(404).json({ success: false, message: 'A fixed-asset return awaiting Clerk verification was not found.' });
    }
    if (!approved) {
      const release = await Asset.updateOne({ _id: record.asset, returnPending: true, assignedTo: record.requester }, { $set: { returnPending: false } }, { session });
      if (!release.modifiedCount) throw Object.assign(new Error('The pending asset return lock could not be released.'), { statusCode: 409 });
      record.status = 'rejected';
      record.verificationTrail.push({ actor: req.user._id, role: req.user.role, action: 'rejected', comments, ipAddress: req.ip });
      await record.save({ session });
      const audit = (await AuditLog.create([{ actor: req.user._id, actorRole: req.user.role, actorDepartment: req.user.department, action: 'asset.return_rejected', entity: 'Asset', entityId: record.asset, newValue: { returnId: record._id, status: 'rejected' }, description: comments }], { session }))[0];
      auditId = audit._id;
      if (supportsTransactions) await session.commitTransaction();
      await notifyWorkflowNotification({ type: 'asset_return_rejected', title: 'Asset return needs follow-up', message: `${record.assetTag} return was rejected during Clerk verification.`, userId: record.requester, requestId: record.request, assetId: record.asset });
      return res.json({ success: true, data: await populatedReturn(AssetReturn.findById(record._id)), message: 'Return rejected; the asset remains assigned and unchanged.' });
    }

    const asset = await Asset.findOne({ _id: record.asset, status: 'assigned', assignedTo: record.requester, returnPending: true }).session(session);
    if (!asset) throw Object.assign(new Error('The assigned asset or its pending return lock could not be found.'), { statusCode: 409 });
    previousAsset = { status: asset.status, condition: asset.condition, assignedTo: asset.assignedTo, assignedBy: asset.assignedBy, assignedAt: asset.assignedAt, request: asset.request, returnPending: asset.returnPending, returnedBy: asset.returnedBy, returnedByActor: asset.returnedByActor, returnedAt: asset.returnedAt, conditionAtReturn: asset.conditionAtReturn, returnReason: asset.returnReason };
    const nextStatus = ['damaged', 'critical'].includes(record.inspectedCondition) ? 'under_maintenance' : 'available';
    updatedAsset = await Asset.findOneAndUpdate(
      { _id: asset._id, status: 'assigned', assignedTo: record.requester, returnPending: true, request: record.request },
      { $set: { status: nextStatus, condition: record.inspectedCondition, returnedBy: record.requester, returnedByActor: req.user._id, returnedAt: new Date(), conditionAtReturn: record.inspectedCondition, returnReason: record.reason, assignedTo: null, assignedBy: null, assignedAt: null, request: null, returnPending: false }, $push: { history: { action: 'returned', previousStatus: asset.status, newStatus: nextStatus, previousCondition: asset.condition, newCondition: record.inspectedCondition, assignedTo: record.requester, department: record.department, performedBy: req.user._id, request: record.request, notes: `Requester: ${record.reason}; Storekeeper: ${record.storekeeperComments}; Clerk: ${comments || 'Verified'}` } } },
      { returnDocument: 'after', runValidators: true, session },
    );
    if (!updatedAsset) throw Object.assign(new Error('The asset changed before Clerk verification completed.'), { statusCode: 409 });
    record.status = 'completed';
    record.completedAt = new Date();
    record.verificationTrail.push({ actor: req.user._id, role: req.user.role, action: 'verified', condition: record.inspectedCondition, comments, ipAddress: req.ip });
    await record.save({ session });
    const audit = (await AuditLog.create([{ actor: req.user._id, actorRole: req.user.role, actorDepartment: record.department, action: 'asset.return_verified', entity: 'Asset', entityId: updatedAsset._id, previousValue: { status: 'assigned', assignedTo: record.requester }, newValue: { returnId: record._id, status: nextStatus, condition: record.inspectedCondition }, description: `${record.assetTag}: ${record.reason}; ${record.storekeeperComments}` }], { session }))[0];
    auditId = audit._id;
    if (supportsTransactions) await session.commitTransaction();
    await notifyWorkflowNotification({ type: 'asset_return_verified', title: 'Fixed asset return completed', message: `${record.assetTag} was verified and is ${nextStatus === 'available' ? 'available' : 'under maintenance'}.`, userId: record.requester, requestId: record.request, assetId: updatedAsset._id });
    res.json({ success: true, data: await populatedReturn(AssetReturn.findById(record._id)), asset: updatedAsset });
  } catch (error) {
    if (supportsTransactions) await session.abortTransaction();
    else {
      if (auditId) await AuditLog.deleteOne({ _id: auditId });
      if (updatedAsset && previousAsset) await Asset.updateOne({ _id: updatedAsset._id, returnPending: false, status: updatedAsset.status }, { $set: previousAsset }).catch(() => {});
      if (record) await AssetReturn.updateOne({ _id: record._id, status: 'processing' }, { $set: { status: 'pending_clerk_verification' }, $pop: { verificationTrail: 1 } }).catch(() => {});
    }
    if (error.statusCode) return res.status(error.statusCode).json({ success: false, message: error.message });
    next(error);
  } finally { await session.endSession(); }
};

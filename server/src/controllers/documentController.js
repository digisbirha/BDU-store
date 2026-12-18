import Document from '../models/Document.js';
import MaterialRequest from '../models/MaterialRequest.js';
import Inventory from '../models/Inventory.js';
import StockTransaction from '../models/StockTransaction.js';
import Asset from '../models/Asset.js';
import { ROLES } from '../config/roles.js';
import logger from '../utils/logger.js';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { generateIssueSlapPDF } from '../services/pdfService.js';

const uploadDir = fileURLToPath(new URL('../../uploads/', import.meta.url));
const safeDocument = (document) => { const result = document.toObject ? document.toObject() : document; delete result.filePath; return { ...result, downloadUrl: `/api/documents/${result._id}/download` }; };
const resolveStoredDocumentPath = (storedPath) => {
  if (!storedPath || typeof storedPath !== 'string') return null;
  const uploadRoot = path.resolve(uploadDir);
  const candidates = path.isAbsolute(storedPath)
    ? [path.normalize(storedPath)]
    : [path.resolve(process.cwd(), storedPath), path.resolve(uploadRoot, storedPath), path.resolve(uploadRoot, path.basename(storedPath))];
  return candidates.find((candidate) => {
    const relativePath = path.relative(uploadRoot, candidate);
    return !relativePath.startsWith('..') && !path.isAbsolute(relativePath) && fs.existsSync(candidate);
  }) || null;
};
const canAccessReference = async (req, referenceModel, referenceId) => {
  if (referenceModel === 'MaterialRequest') {
    const request = await MaterialRequest.findById(referenceId).select('requester department status authorizedBy assignedStorekeeper clerkConfirmedAt');
    if (!request) return false;
    if (req.user.role === ROLES.CLERK) return Boolean(request.authorizedBy);
    if (req.user.role === ROLES.STOREKEEPER) {
      return Boolean(request.authorizedBy && request.clerkConfirmedAt)
        && request.assignedStorekeeper?.toString() === req.user._id.toString();
    }
    return request.requester.toString() === req.user._id.toString()
      || (req.user.role === ROLES.HEAD && request.department === req.user.department)
      || [ROLES.ADMIN, ROLES.PROPERTY_ADMIN].includes(req.user.role);
  }
  if (referenceModel === 'StockTransaction') {
    const transaction = await StockTransaction.findById(referenceId).select('reference referenceModel');
    if (!transaction || transaction.referenceModel !== 'MaterialRequest') return false;
    const request = await MaterialRequest.findById(transaction.reference).select('requester department authorizedBy assignedStorekeeper clerkConfirmedAt');
    if (!request) return false;
    if (req.user.role === ROLES.CLERK) return Boolean(request.authorizedBy);
    if (req.user.role === ROLES.STOREKEEPER) {
      return Boolean(request.authorizedBy && request.clerkConfirmedAt)
        && request.assignedStorekeeper?.toString() === req.user._id.toString();
    }
    return request.requester.toString() === req.user._id.toString()
      || (req.user.role === ROLES.HEAD && request.department === req.user.department)
      || [ROLES.ADMIN, ROLES.PROPERTY_ADMIN].includes(req.user.role);
  }
  return [ROLES.ADMIN, ROLES.PROPERTY_ADMIN, ROLES.CLERK, ROLES.STOREKEEPER].includes(req.user.role);
};

export const generateIssueDocument = async (req, res, next) => {
  try {
    const transaction = await StockTransaction.findById(req.body.transactionId)
      .populate('performedBy', 'name email')
      .populate('reference', 'requestCode department status');
    if (!transaction || transaction.referenceModel !== 'MaterialRequest' || !transaction.reference) return res.status(404).json({ success: false, message: 'A request-linked transaction is required.' });

    const request = await MaterialRequest.findById(transaction.reference)
      .populate('requester', 'name email employeeId department')
      .populate('assignedStorekeeper', 'name email')
      .populate({ path: 'items', select: 'item requestedQuantity approvedQuantity issuedQuantity', populate: { path: 'item', select: 'name code materialType' } });

    if (!request || ![ROLES.CLERK, ROLES.ADMIN, ROLES.PROPERTY_ADMIN, ROLES.STOREKEEPER].includes(req.user.role)) return res.status(403).json({ success: false, message: 'You do not have permission to generate this storekeeper receipt.' });
    if (['cancelled', 'rejected_head'].includes(request.status)) return res.status(409).json({ success: false, message: 'Rejected or cancelled requests cannot have issue documents.' });
    if (req.user.role === ROLES.STOREKEEPER && !(await canAccessReference(req, 'MaterialRequest', request._id))) {
      return res.status(403).json({ success: false, message: 'Only the assigned Storekeeper can generate documents after Clerk confirmation.' });
    }

    const existing = await Document.findOne({ reference: transaction._id, referenceModel: 'StockTransaction', 'metadata.type': 'issue_slip' });
    if (existing && ['bdu_storekeeper_receipt_v2', 'bdu_fixed_asset_transfer_v1'].includes(existing.metadata?.format) && existing.fileType === 'application/pdf' && existing.filePath && fs.existsSync(path.resolve(existing.filePath))) {
      return res.json({ success: true, data: safeDocument(existing), existing: true });
    }
    if (existing) await Document.deleteOne({ _id: existing._id });

    const assetRecords = await Asset.find({ request: request._id, status: { $in: ['assigned', 'available', 'returned'] } }).select('assetTag serialNumber status item').lean();
    const pdfResult = await generateIssueSlapPDF({
      transaction,
      request,
      requester: request.requester,
      storekeeper: request.assignedStorekeeper,
      clerk: transaction.performedBy,
      assetRecords,
    });

    const documentNumber = transaction.documentNumber || transaction.transactionNumber || `${request.requestCode}-ISSUE`;
    const document = (await Document.create([{
      documentNumber,
      fileName: pdfResult.fileName,
      originalName: pdfResult.fileName,
      filePath: pdfResult.filePath,
      fileType: pdfResult.fileType,
      fileSize: pdfResult.fileSize,
      reference: transaction._id,
      referenceModel: 'StockTransaction',
      uploadedBy: req.user._id,
      metadata: {
        ...pdfResult.metadata,
        type: 'issue_slip',
        requestId: request._id,
        requestCode: request.requestCode,
        transactionId: transaction._id,
        transactionNumber: transaction.transactionNumber,
        generatedAt: new Date().toISOString(),
      },
    }]))[0];

    res.status(201).json({ success: true, data: safeDocument(document), existing: false });
  } catch (error) { next(error); }
};

export const uploadDocument = async (req, res, next) => {
  try {
    const { referenceType, referenceId, referenceModel } = req.body;

    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }
    if (!['MaterialRequest', 'Inventory', 'StockTransaction'].includes(referenceModel) || !referenceId) return res.status(400).json({ error: 'A valid document reference is required.' });
    const reference = referenceModel === 'MaterialRequest'
      ? await MaterialRequest.findById(referenceId).select('requester department status authorizedBy')
      : referenceModel === 'Inventory'
        ? await Inventory.findById(referenceId).select('_id')
        : await StockTransaction.findById(referenceId).select('_id');
    if (!reference) return res.status(404).json({ error: 'Referenced resource not found.' });
    if (!(await canAccessReference(req, referenceModel, referenceId))) return res.status(403).json({ success: false, message: 'You do not have permission to attach a document to this resource.' });
    if (referenceModel === 'MaterialRequest' && req.user.role === ROLES.CLERK && ![
      'authorized',
      'assigned',
      'ready',
      'partially_issued',
      'issued',
      'transaction_recorded',
      'completed',
      'Pending Clerk Printing',
      'Pending Storekeeper Processing',
      'Partially Issued',
      'Fully Issued',
      'Completed',
    ].includes(reference.status)) return res.status(403).json({ error: 'Documents cannot be attached before property authorization.' });

    const document = new Document({
      fileName: path.basename(req.file.filename),
      filePath: req.file.path,
      fileType: req.file.mimetype,
      fileSize: req.file.size,
      originalName: req.file.originalname,
      reference: referenceId,
      referenceModel,
      uploadedBy: req.user.id
    });

    await document.save();

    logger.info('Document uploaded', { fileName: req.file.originalname });
    res.status(201).json({ success: true, data: safeDocument(document) });
  } catch (err) {
    next(err);
  }
};

export const getDocuments = async (req, res, next) => {
  try {
    const { referenceId, referenceModel } = req.query;
    if (!referenceId || !['MaterialRequest', 'Inventory', 'StockTransaction'].includes(referenceModel)) return res.status(400).json({ success: false, message: 'A valid document reference is required.' });
    if (referenceModel === 'MaterialRequest') {
      const request = await MaterialRequest.findById(referenceId).select('requester department authorizedBy');
      if (!request) return res.status(404).json({ success: false, message: 'Referenced request not found.' });
      if (!(await canAccessReference(req, referenceModel, referenceId))) return res.status(403).json({ success: false, message: 'You do not have permission to access these documents.' });
    } else if (referenceModel === 'StockTransaction') {
      if (![ROLES.ADMIN, ROLES.PROPERTY_ADMIN, ROLES.CLERK, ROLES.STOREKEEPER].includes(req.user.role)
        || !(await canAccessReference(req, referenceModel, referenceId))) {
        return res.status(403).json({ success: false, message: 'You do not have permission to access these documents.' });
      }
    } else if (![ROLES.ADMIN, ROLES.PROPERTY_ADMIN, ROLES.CLERK, ROLES.STOREKEEPER].includes(req.user.role)) {
      return res.status(403).json({ success: false, message: 'You do not have permission to access these documents.' });
    }

    const documents = await Document.find({ reference: referenceId, referenceModel })
      .populate('uploadedBy', 'name email');

    res.json({ success: true, data: documents.map(safeDocument) });
  } catch (err) {
    next(err);
  }
};

export const getMyDocuments = async (req, res, next) => {
  try {
    const documents = await Document.find({ uploadedBy: req.user._id }).populate('uploadedBy', 'name email').sort({ createdAt: -1 }).lean();
    res.json({ success: true, data: documents.map(safeDocument) });
  } catch (error) { next(error); }
};

export const downloadDocument = async (req, res, next) => {
  try {
    const document = await Document.findById(req.params.id);
    if (!document) return res.status(404).json({ success: false, message: 'Document not found.' });
    const referenceAllowed = await canAccessReference(req, document.referenceModel, document.reference);
    if (!referenceAllowed) return res.status(403).json({ success: false, message: 'You do not have permission to access this document.' });
    const resolvedPath = resolveStoredDocumentPath(document.filePath);
    if (!resolvedPath) return res.status(404).json({ success: false, message: 'Document file is unavailable.' });
    return res.download(resolvedPath, document.originalName || document.fileName);
  } catch (error) { next(error); }
};

export default { uploadDocument, getDocuments, getMyDocuments, downloadDocument, generateIssueDocument };

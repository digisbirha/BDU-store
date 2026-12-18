import mongoose from 'mongoose';
import dotenv from 'dotenv';
import MaterialRequest from '../models/MaterialRequest.js';
import RequestItem from '../models/RequestItem.js';
import Approval from '../models/Approval.js';
import StockTransaction from '../models/StockTransaction.js';
import Document from '../models/Document.js';

dotenv.config();

const isCheckOnly = process.argv.includes('--check');

const duplicateGroups = async (collection, field) => collection.aggregate([
  { $match: { [field]: { $type: 'string', $ne: '' } } },
  { $group: { _id: `$${field}`, count: { $sum: 1 } } },
  { $match: { count: { $gt: 1 } } },
  { $limit: 10 },
]).toArray();

const ensureIndex = async (collection, keys, options = {}) => {
  const indexes = await collection.indexes();
  const existing = indexes.find((index) => JSON.stringify(index.key) === JSON.stringify(keys));
  if (existing) {
    const sameUnique = Boolean(existing.unique) === Boolean(options.unique);
    const samePartial = JSON.stringify(existing.partialFilterExpression || null) === JSON.stringify(options.partialFilterExpression || null);
    if (!sameUnique || !samePartial) throw new Error(`Index on ${collection.collectionName} ${JSON.stringify(keys)} exists with incompatible options.`);
    return 'already present';
  }
  if (isCheckOnly) return 'would create';
  await collection.createIndex(keys, options);
  return 'created';
};

const run = async () => {
  const mongoUri = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/bdu_store';
  await mongoose.connect(mongoUri, { serverSelectionTimeoutMS: 5000, family: 4 });

  const duplicateRequestCodes = await duplicateGroups(MaterialRequest.collection, 'requestCode');
  if (duplicateRequestCodes.length) throw new Error(`Duplicate requestCode values prevent the unique request number index: ${JSON.stringify(duplicateRequestCodes)}`);

  const duplicatePickLists = await Document.collection.aggregate([
    { $match: { referenceModel: 'MaterialRequest', 'metadata.type': 'request_pick_list' } },
    { $group: { _id: '$reference', count: { $sum: 1 } } },
    { $match: { count: { $gt: 1 } } },
    { $limit: 10 },
  ]).toArray();
  if (duplicatePickLists.length) throw new Error(`Duplicate request pick-list documents must be reviewed before migration: ${JSON.stringify(duplicatePickLists)}`);

  const duplicateIssuanceKeys = await StockTransaction.collection.aggregate([
    { $match: { referenceModel: 'MaterialRequest', issuanceKey: { $type: 'string' }, requestItem: { $type: 'objectId' } } },
    { $group: { _id: { reference: '$reference', issuanceKey: '$issuanceKey', requestItem: '$requestItem' }, count: { $sum: 1 } } },
    { $match: { count: { $gt: 1 } } },
    { $limit: 10 },
  ]).toArray();
  if (duplicateIssuanceKeys.length) throw new Error(`Duplicate issuance keys must be reviewed before migration: ${JSON.stringify(duplicateIssuanceKeys)}`);

  const requestCodeIndex = await ensureIndex(MaterialRequest.collection, { requestCode: 1 }, { unique: true });
  const requestStatusIndex = await ensureIndex(MaterialRequest.collection, { status: 1, department: 1, requestDate: -1 });
  const headQueueIndex = await ensureIndex(MaterialRequest.collection, { responsibleHead: 1, status: 1, requestDate: -1 });
  const approvalHistoryIndex = await ensureIndex(Approval.collection, { request: 1, approvalDate: -1 });
  const requestItemIndex = await ensureIndex(RequestItem.collection, { request: 1, item: 1 });
  const transactionHistoryIndex = await ensureIndex(StockTransaction.collection, { reference: 1, referenceModel: 1, requestItem: 1, transactionDate: -1 });
  const issuanceIdempotencyIndex = await ensureIndex(
    StockTransaction.collection,
    { reference: 1, issuanceKey: 1, requestItem: 1 },
    {
      unique: true,
      partialFilterExpression: {
        referenceModel: 'MaterialRequest',
        issuanceKey: { $type: 'string' },
        requestItem: { $type: 'objectId' },
      },
    },
  );
  const pickListIndex = await ensureIndex(
    Document.collection,
    { reference: 1, 'metadata.type': 1 },
    {
      unique: true,
      partialFilterExpression: {
        referenceModel: 'MaterialRequest',
        'metadata.type': 'request_pick_list',
      },
    },
  );

  const legacyTransactions = await StockTransaction.find({
    referenceModel: 'MaterialRequest',
    $or: [{ requestItem: { $exists: false } }, { requestItem: null }],
    reference: { $type: 'objectId' },
    item: { $type: 'objectId' },
  }).select('_id reference item').lean();
  let backfilled = 0;
  let ambiguous = 0;
  for (const transaction of legacyTransactions) {
    const candidates = await RequestItem.find({ request: transaction.reference, item: transaction.item }).select('_id').limit(2).lean();
    if (candidates.length !== 1) {
      if (candidates.length > 1) ambiguous += 1;
      continue;
    }
    if (!isCheckOnly) {
      const result = await StockTransaction.updateOne(
        { _id: transaction._id, $or: [{ requestItem: { $exists: false } }, { requestItem: null }] },
        { $set: { requestItem: candidates[0]._id } },
      );
      backfilled += result.modifiedCount;
    } else {
      backfilled += 1;
    }
  }

  console.log(`${isCheckOnly ? 'Request workflow migration check' : 'Request workflow migration'} completed.`);
  console.log(JSON.stringify({
    checkOnly: isCheckOnly,
    indexes: { requestCodeIndex, requestStatusIndex, headQueueIndex, approvalHistoryIndex, requestItemIndex, transactionHistoryIndex, issuanceIdempotencyIndex, pickListIndex },
    legacyTransactions: legacyTransactions.length,
    requestItemLinksBackfilled: backfilled,
    ambiguousRequestItemLinksSkipped: ambiguous,
    statusesChanged: 0,
  }, null, 2));
};

run()
  .catch((error) => {
    console.error(`Request workflow migration failed: ${error.message}`);
    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.disconnect();
  });

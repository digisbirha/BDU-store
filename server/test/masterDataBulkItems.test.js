import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import { bulkCreateItems } from '../src/controllers/bulkItemController.js';
import AuditLog from '../src/models/AuditLog.js';
import Category from '../src/models/Category.js';
import Item from '../src/models/Item.js';

const runId = `bulk-item-test-${Date.now()}`;
const actorId = new mongoose.Types.ObjectId();
let category;

const invoke = async (items) => {
  const result = { statusCode: 200, body: null };
  const response = {
    status(statusCode) { result.statusCode = statusCode; return this; },
    json(body) { result.body = body; return this; },
  };
  await bulkCreateItems(
    { body: { items }, user: { _id: actorId, role: 'admin', department: 'IT' } },
    response,
    (error) => { throw error; },
  );
  return result;
};

before(async () => {
  await mongoose.connect(process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/bdu_store');
  category = await Category.create({ name: `${runId} Category` });
  await Item.create({
    name: 'Existing bulk upload test item',
    code: `${runId}-EXISTING`,
    category: category._id,
    unit: 'each',
    materialType: 'consumable',
  });
});

after(async () => {
  await AuditLog.deleteMany({ actor: actorId });
  await Item.deleteMany({ code: new RegExp(`^${runId}-`, 'i') });
  await Category.deleteOne({ _id: category?._id });
  await mongoose.disconnect();
});

test('bulk item upload creates valid items and reports invalid or duplicate rows', async () => {
  const result = await invoke([
    { name: 'New catalog item', code: `${runId}-NEW`, category: category.name.toLowerCase(), unit: 'box', materialType: 'non-consumable', unitCost: '12.5' },
    { name: 'Unknown category item', code: `${runId}-UNKNOWN`, category: 'Missing category', unit: 'box', materialType: 'consumable' },
    { name: 'Existing item duplicate', code: `${runId}-EXISTING`, category: category.name, unit: 'each', materialType: 'consumable' },
    { name: 'Duplicate CSV code', code: `${runId}-NEW`, category: category.name, unit: 'box', materialType: 'consumable' },
  ]);

  assert.equal(result.statusCode, 201);
  assert.deepEqual(result.body.data.summary, { total: 4, created: 1, failed: 3 });
  assert.deepEqual(result.body.data.results.map((entry) => entry.success), [true, false, false, false]);
  assert.match(result.body.data.results[1].message, /active category/i);
  assert.match(result.body.data.results[2].message, /already exists/i);
  assert.match(result.body.data.results[3].message, /duplicates CSV row/i);
  assert.equal(await Item.countDocuments({ code: `${runId}-NEW`.toUpperCase() }), 1);
  assert.equal((await Item.findOne({ code: `${runId}-NEW`.toUpperCase() }).lean()).materialType, 'non_consumable');
  assert.equal(await AuditLog.countDocuments({ actor: actorId, action: 'item.created' }), 1);
});

test('bulk item upload enforces the batch limit', async () => {
  const result = await invoke(Array.from({ length: 101 }, () => ({})));

  assert.equal(result.statusCode, 400);
  assert.match(result.body.message, /limited to 100/i);
});

import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { getAuthCookieDurationMs, signAuthToken } from '../src/config/auth.js';
import User from '../src/models/User.js';
import Item from '../src/models/Item.js';
import Category from '../src/models/Category.js';
import Inventory from '../src/models/Inventory.js';
import MaterialRequest from '../src/models/MaterialRequest.js';
import RequestItem from '../src/models/RequestItem.js';
import AuditLog from '../src/models/AuditLog.js';
import Notification from '../src/models/Notification.js';
import StockTransaction from '../src/models/StockTransaction.js';
import InventoryAdjustmentRequest from '../src/models/InventoryAdjustmentRequest.js';
import MaterialReturn from '../src/models/MaterialReturn.js';
import ConsumableLossReport from '../src/models/ConsumableLossReport.js';
import Asset from '../src/models/Asset.js';
import AssetReturn from '../src/models/AssetReturn.js';

const baseUrl = 'http://127.0.0.1:5100/api';
const runId = `security-${Date.now()}`;
const users = {};
let category;
import { USER_STATUSES, REQUEST_STATUSES, ASSET_STATUSES } from '../src/constants/statuses.js';
let item;
let assetItem;
let movementItem;
let serverProcess;

const stopServer = () => new Promise((resolve) => {
  if (!serverProcess || serverProcess.exitCode !== null) {
    resolve();
    return;
  }
  const forceStop = setTimeout(() => serverProcess.kill('SIGKILL'), 1000);
  serverProcess.once('exit', () => {
    clearTimeout(forceStop);
    resolve();
  });
  serverProcess.kill('SIGTERM');
});

const request = async (path, options = {}) => {
  const response = await fetch(`${baseUrl}${path}`, {
    ...options,
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
  });
  let body = null;
  try { body = await response.json(); } catch { /* empty response */ }
  return { response, body };
};

const tokenFor = (user) => jwt.sign({ id: user._id, role: user.role, sessionVersion: user.sessionVersion || 0 }, process.env.JWT_SECRET || 'bdu_store_jwt_secret_key_2026');

const auth = (token) => ({ Authorization: `Bearer ${token}` });
const latestInventory = (body, itemId) => body.data.filter((entry) => entry.item?._id === itemId.toString()).sort((left, right) => new Date(right.updatedAt).getTime() - new Date(left.updatedAt).getTime())[0];

test('Head authentication sessions last seven days by default without extending other roles', { concurrency: false }, () => {
  const originalSecret = process.env.JWT_SECRET;
  const originalExpiry = process.env.JWT_EXPIRE;
  const originalCookieExpiry = process.env.JWT_COOKIE_EXPIRE;
  process.env.JWT_SECRET = 'test-head-session-secret-with-at-least-thirty-two-characters';
  delete process.env.JWT_EXPIRE;
  delete process.env.JWT_COOKIE_EXPIRE;
  try {
    const headClaims = jwt.decode(signAuthToken({ _id: new mongoose.Types.ObjectId(), role: 'head', sessionVersion: 0 }));
    const requesterClaims = jwt.decode(signAuthToken({ _id: new mongoose.Types.ObjectId(), role: 'requester', sessionVersion: 0 }));
    assert.equal(headClaims.exp - headClaims.iat, 7 * 24 * 60 * 60);
    assert.equal(requesterClaims.exp - requesterClaims.iat, 24 * 60 * 60);
    assert.equal(getAuthCookieDurationMs({ role: 'head' }), 7 * 24 * 60 * 60 * 1000);
    assert.equal(getAuthCookieDurationMs({ role: 'requester' }), 24 * 60 * 60 * 1000);
  } finally {
    if (originalSecret === undefined) delete process.env.JWT_SECRET;
    else process.env.JWT_SECRET = originalSecret;
    if (originalExpiry === undefined) delete process.env.JWT_EXPIRE;
    else process.env.JWT_EXPIRE = originalExpiry;
    if (originalCookieExpiry === undefined) delete process.env.JWT_COOKIE_EXPIRE;
    else process.env.JWT_COOKIE_EXPIRE = originalCookieExpiry;
  }
});

before(async () => {
  await mongoose.connect(process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/bdu_store');
  await User.deleteMany({
    $or: [
      { email: { $regex: 'security-' } },
      { name: { $regex: '^csHead security-' } },
      { name: { $regex: '^mathHead security-' } },
      { role: 'head' },
    ],
  });
  const password = await bcrypt.hash('Password123!', 10);
  category = await Category.create({ name: runId, description: 'Security test fixture' });
  item = await Item.create({ name: `${runId} paper`, code: runId, category: category._id, unit: 'ream', materialType: 'consumable' });
  await Inventory.create({ item: item._id, quantityOnHand: 100, reorderLevel: 10 });
  const definitions = [
    ['admin', 'admin', 'Administration'],
    ['csHead', 'head', 'Computer Science'],
    ['mathHead', 'head', 'Mathematics'],
    ['csTeacher', 'requester', 'Computer Science'],
    ['mathTeacher', 'requester', 'Mathematics'],
    ['propertyAdmin', 'property_admin', 'Property Administration'],
    ['storekeeper', 'storekeeper', 'Store'],
    ['clerk', 'clerk', 'Records'],
    ['inactive', 'requester', 'Computer Science'],
  ];
  for (const [key, role, department] of definitions) {
    const email = `${key}.${runId}@bdu.edu.et`;
    users[key] = await User.create({ name: `${key} ${runId}`, email, password, role, department, isActive: key !== 'inactive' });
  }
  serverProcess = spawn(process.execPath, ['index.js'], { cwd: fileURLToPath(new URL('..', import.meta.url)), stdio: 'ignore', env: { ...process.env, PORT: '5100' } });
  for (let attempt = 0; attempt < 30; attempt += 1) {
    try {
      const health = await fetch(`${baseUrl}/health`);
      if (health.status === 200) break;
    } catch { /* server is still starting */ }
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
});

after(async () => {
  await stopServer();
  const fixtureRequests = await MaterialRequest.find({ requestTitle: { $regex: `^${runId}` } }).select('_id');
  const fixtureRequestIds = fixtureRequests.map((request) => request._id);
  const adjustmentIds = await InventoryAdjustmentRequest.find({ requestedBy: users.storekeeper?._id }).distinct('_id');
  const returnIds = await MaterialReturn.find({ request: { $in: fixtureRequestIds } }).distinct('_id');
  const lossIds = await ConsumableLossReport.find({ request: { $in: fixtureRequestIds } }).distinct('_id');
  await Promise.all([
    User.deleteMany({ email: { $regex: runId } }),
    MaterialRequest.deleteMany({ _id: { $in: fixtureRequestIds } }),
    RequestItem.deleteMany({ request: { $in: fixtureRequestIds } }),
    Inventory.deleteMany({ item: item?._id }),
    Item.deleteMany({ _id: item?._id }),
    Item.deleteMany({ _id: assetItem?._id }),
    Item.deleteMany({ _id: movementItem?._id }),
    InventoryAdjustmentRequest.deleteMany({ _id: { $in: adjustmentIds } }),
    MaterialReturn.deleteMany({ _id: { $in: returnIds } }),
    ConsumableLossReport.deleteMany({ _id: { $in: lossIds } }),
    StockTransaction.deleteMany({ reference: { $in: [...adjustmentIds, ...returnIds] } }),
    Asset.deleteMany({ assetTag: { $regex: runId } }),
    AssetReturn.deleteMany({ assetTag: { $regex: runId } }),
    Category.deleteOne({ _id: category?._id }),
    AuditLog.deleteMany({ actor: { $in: Object.values(users).map((user) => user._id) } }),
  ]);
  await mongoose.disconnect();
});

test('department, role, ownership, and inactive-account isolation', { concurrency: false }, async () => {
  const csTeacherToken = tokenFor(users.csTeacher);
  const mathTeacherToken = tokenFor(users.mathTeacher);
  const csHeadToken = tokenFor(users.csHead);
  const mathHeadToken = tokenFor(users.mathHead);
  const clerkToken = tokenFor(users.clerk);
  const storekeeperToken = tokenFor(users.storekeeper);
  const propertyAdminToken = tokenFor(users.propertyAdmin);
  const inactiveLogin = await request('/requests/my-requests', { headers: auth(tokenFor(users.inactive)) });
  assert.equal(inactiveLogin.response.status, 403);
  assert.equal(users.csHead.status, USER_STATUSES.ACTIVE);

  const created = await request('/requests', { method: 'POST', headers: auth(csTeacherToken), body: JSON.stringify({ department: 'Mathematics', requestTitle: `${runId} CS fixture`, items: [{ item: item._id, quantity: 20 }] }) });
  assert.equal(created.response.status, 201, JSON.stringify(created.body));
  assert.equal(created.body.data.status, REQUEST_STATUSES.PENDING_HEAD_APPROVAL);
  assert.equal(created.body.data.responsibleHead._id.toString(), users.csHead._id.toString());
  assert.equal(created.body.data.availabilitySnapshot[0].availableToIssue, 100);
  assert.equal(created.body.data.availabilitySnapshot[0].recommendation, 'available');
  assert.equal(await Notification.countDocuments({ request: created.body.data._id, recipient: users.csHead._id }), 1);
  assert.equal(await Notification.countDocuments({ request: created.body.data._id, recipient: users.mathHead._id }), 0);
  const requestId = created.body.data._id;
  const approved = await request(`/requests/${requestId}/approve`, { method: 'PATCH', headers: auth(csHeadToken), body: JSON.stringify({ status: 'Approved' }) });
  assert.equal(approved.response.status, 200, JSON.stringify(approved.body));
  assert.equal(approved.body.data.status, REQUEST_STATUSES.HEAD_APPROVED);
  assert.equal(approved.body.data.approvalTrail.length, 1);
  assert.equal(approved.body.data.approvalTrail[0].action, 'approve');
  const shortageRequest = await request('/requests', { method: 'POST', headers: auth(csTeacherToken), body: JSON.stringify({ requestTitle: `${runId} wait for stock`, items: [{ item: item._id, quantity: 90 }] }) });
  assert.equal(shortageRequest.response.status, 201, JSON.stringify(shortageRequest.body));
  assert.equal(shortageRequest.body.data.availabilitySnapshot[0].reservedQuantity, 20);
  assert.equal(shortageRequest.body.data.availabilitySnapshot[0].availableToIssue, 80);
  assert.equal(shortageRequest.body.data.availabilitySnapshot[0].shortageQuantity, 10);
  assert.equal(shortageRequest.body.data.availabilitySnapshot[0].recommendation, 'continue_waiting_or_source');
  const lineId = created.body.data.items[0]._id;

  const requesterRequests = await request('/requests/my-requests', { headers: auth(csTeacherToken) });
  assert.equal(requesterRequests.response.status, 200);
  const requesterRecord = requesterRequests.body.data.find((entry) => entry._id === requestId);
  assert.ok(requesterRecord);
  assert.equal(requesterRecord.status, REQUEST_STATUSES.HEAD_APPROVED);
  assert.equal(requesterRecord.approvalTrail.length, 1);
  assert.equal(requesterRecord.approvalTrail[0].approver.toString(), users.csHead._id.toString());

  const csRequests = await request('/requests/head-requests', { headers: auth(csHeadToken) });
  assert.equal(csRequests.response.status, 200);
  assert.ok(csRequests.body.data.some((entry) => entry._id === requestId));
  const mathRequests = await request('/requests/head-requests', { headers: auth(mathHeadToken) });
  assert.equal(mathRequests.response.status, 200);
  assert.ok(!mathRequests.body.data.some((entry) => entry._id === requestId));
  const csDetail = await request(`/requests/${requestId}`, { headers: auth(csHeadToken) });
  assert.equal(csDetail.response.status, 200);
  const mathDetail = await request(`/requests/${requestId}`, { headers: auth(mathHeadToken) });
  assert.equal(mathDetail.response.status, 403);
  const adminDetail = await request(`/requests/${requestId}`, { headers: auth(tokenFor(users.admin)) });
  assert.equal(adminDetail.response.status, 200);
  const csEmployees = await request('/users/department', { headers: auth(csHeadToken) });
  assert.equal(csEmployees.response.status, 200);
  assert.ok(csEmployees.body.some((entry) => entry.department === 'Computer Science'));
  assert.ok(!csEmployees.body.some((entry) => entry.department === 'Mathematics'));
  const mathEmployees = await request('/users/department', { headers: auth(mathHeadToken) });
  assert.equal(mathEmployees.response.status, 200);
  assert.ok(!mathEmployees.body.some((entry) => entry.department === 'Computer Science'));
  const csReport = await request('/reports/department', { headers: auth(csHeadToken) });
  assert.equal(csReport.response.status, 200);
  assert.equal(csReport.body.data.department, 'Computer Science');
  assert.ok(csReport.body.data.requests.every((entry) => entry.department === undefined || entry.department === 'Computer Science'));
  const mathReport = await request('/reports/department', { headers: auth(mathHeadToken) });
  assert.equal(mathReport.response.status, 200);
  assert.equal(mathReport.body.data.department, 'Mathematics');

  const wrongApproval = await request(`/requests/${requestId}/approve`, { method: 'PATCH', headers: auth(mathHeadToken), body: JSON.stringify({ status: 'Approved' }) });
  assert.equal(wrongApproval.response.status, 403);
  const wrongRole = await request(`/requests/${requestId}/approve`, { method: 'PATCH', headers: auth(csTeacherToken), body: JSON.stringify({ status: 'Approved' }) });
  assert.equal(wrongRole.response.status, 403);
  const zeroApproval = await request(`/requests/${requestId}/approve`, { method: 'PATCH', headers: auth(csHeadToken), body: JSON.stringify({ status: 'Approved', approvedQuantities: { [lineId]: 0 } }) });
  assert.equal(zeroApproval.response.status, 400);

  const excessiveApproval = await request(`/requests/${requestId}/approve`, { method: 'PATCH', headers: auth(csHeadToken), body: JSON.stringify({ status: 'Approved', approvedQuantities: { [lineId]: 25 } }) });
  assert.equal(excessiveApproval.response.status, 400);
  const approval = await request(`/requests/${requestId}/approve`, { method: 'PATCH', headers: auth(csHeadToken), body: JSON.stringify({ status: 'Approved', approvedQuantities: { [lineId]: 15 } }) });
  assert.equal(approval.response.status, 200);
  const revisedApproval = await request(`/requests/${requestId}/approve`, { method: 'PATCH', headers: auth(csHeadToken), body: JSON.stringify({ status: 'Approved', approvedQuantities: { [lineId]: 12 }, comments: 'Adjusted to the approved department requirement.' }) });
  assert.equal(revisedApproval.response.status, 200);
  assert.deepEqual(revisedApproval.body.data.quantitySummary, { requestedQuantity: 20, approvedQuantity: 12, issuedQuantity: 0, remainingQuantity: 12 });
  const quantityAudit = await AuditLog.findOne({ entityId: requestId, action: 'request.quantity_approved' }).sort({ createdAt: -1 }).lean();
  assert.equal(quantityAudit.previousValue.quantities[0].approvedQuantity, 15);
  assert.equal(quantityAudit.newValue.quantities[0].approvedQuantity, 12);

  const ownRequests = await request('/requests/my-requests', { headers: auth(csTeacherToken) });
  assert.equal(ownRequests.response.status, 200);
  assert.ok(ownRequests.body.data.some((entry) => entry._id === requestId));
  const otherRequests = await request('/requests/my-requests', { headers: auth(mathTeacherToken) });
  assert.equal(otherRequests.response.status, 200);
  assert.ok(!otherRequests.body.data.some((entry) => entry._id === requestId));
  const mathRequest = await request('/requests', { method: 'POST', headers: auth(mathTeacherToken), body: JSON.stringify({ requestTitle: `${runId} Math fixture`, items: [{ item: item._id, quantity: 5 }] }) });
  assert.equal(mathRequest.response.status, 201, JSON.stringify(mathRequest.body));
  const requesterIdor = await request(`/requests/${mathRequest.body.data._id}`, { headers: auth(csTeacherToken) });
  assert.equal(requesterIdor.response.status, 403);
  const requesterRoleChange = await request(`/users/${users.csTeacher._id}/role`, { method: 'PATCH', headers: auth(csTeacherToken), body: JSON.stringify({ userId: users.csTeacher._id, role: 'admin', department: 'Mathematics' }) });
  assert.equal(requesterRoleChange.response.status, 403);
  assert.equal((await request(`/requests/${requestId}/approve`, { method: 'PATCH', headers: auth(clerkToken), body: JSON.stringify({ status: 'Approved' }) })).response.status, 403);
  assert.equal((await request(`/requests/${requestId}/approve`, { method: 'PATCH', headers: auth(storekeeperToken), body: JSON.stringify({ status: 'Approved' }) })).response.status, 403);
  assert.equal((await request(`/requests/${requestId}/approve`, { method: 'PATCH', headers: auth(propertyAdminToken), body: JSON.stringify({ status: 'Approved' }) })).response.status, 403);
  assert.equal((await request(`/users/${users.mathTeacher._id}/role`, { method: 'PATCH', headers: auth(storekeeperToken), body: JSON.stringify({ role: 'admin' }) })).response.status, 403);
  assert.equal((await request(`/users/${users.mathTeacher._id}/role`, { method: 'PATCH', headers: auth(clerkToken), body: JSON.stringify({ role: 'admin' }) })).response.status, 403);
});

test('persisted user permissions override role defaults', { concurrency: false }, async () => {
  const adminToken = tokenFor(users.admin);
  const clerkToken = tokenFor(users.clerk);
  const clerk = users.clerk;

  const revokePermission = await request(`/users/${clerk._id}/role`, {
    method: 'PATCH',
    headers: auth(adminToken),
    body: JSON.stringify({ role: 'clerk', department: clerk.department, permissions: [] }),
  });
  assert.equal(revokePermission.response.status, 200, JSON.stringify(revokePermission.body));

  const deniedDashboard = await request('/dashboard/clerk', { headers: auth(clerkToken) });
  assert.equal(deniedDashboard.response.status, 401);
  const revokedClerk = await User.findById(clerk._id).select('role sessionVersion permissions');
  const deniedWithFreshToken = await request('/dashboard/clerk', { headers: auth(tokenFor(revokedClerk)) });
  assert.equal(deniedWithFreshToken.response.status, 403);

  const restorePermission = await request(`/users/${clerk._id}/role`, {
    method: 'PATCH',
    headers: auth(adminToken),
    body: JSON.stringify({ role: 'clerk', department: clerk.department }),
  });
  assert.equal(restorePermission.response.status, 200, JSON.stringify(restorePermission.body));
  const restoredClerk = await User.findById(clerk._id).select('role sessionVersion permissions');
  users.clerk.sessionVersion = restoredClerk.sessionVersion;
  const restoredDashboard = await request('/dashboard/clerk', { headers: auth(tokenFor(restoredClerk)) });
  assert.equal(restoredDashboard.response.status, 200);
});

test('issue operations require assignment, approval, and bounded quantities', { concurrency: false }, async () => {
  const csTeacherToken = tokenFor(users.csTeacher);
  const clerkToken = tokenFor(users.clerk);
  const propertyToken = tokenFor(users.propertyAdmin);
  const storeToken = tokenFor(users.storekeeper);
  const created = await request('/requests', { method: 'POST', headers: auth(csTeacherToken), body: JSON.stringify({ requestTitle: `${runId} Issue fixture`, items: [{ item: item._id, quantity: 20 }, { item: item._id, quantity: 10 }] }) });
  assert.equal(created.response.status, 201, JSON.stringify(created.body));
  const requestId = created.body.data._id;
  const lineId = created.body.data.items[0]._id;
  const secondLineId = created.body.data.items[1]._id;
  const csHeadToken = tokenFor(users.csHead);
  assert.equal((await request(`/requests/${requestId}/approve`, { method: 'PATCH', headers: auth(csHeadToken), body: JSON.stringify({ status: 'Approved', approvedQuantities: { [lineId]: 12, [secondLineId]: 6 } }) })).response.status, 200);
  assert.equal((await request(`/requests/${requestId}/authorize`, { method: 'PATCH', headers: auth(tokenFor(users.admin)), body: '{}' })).response.status, 403);
  assert.equal((await request(`/requests/${requestId}/authorize`, { method: 'PATCH', headers: auth(csHeadToken), body: '{}' })).response.status, 403);
  assert.equal((await request(`/requests/${requestId}/authorize`, { method: 'PATCH', headers: auth(tokenFor(users.propertyAdmin)), body: '{}' })).response.status, 200);
  assert.equal((await request(`/requests/${requestId}/authorize`, { method: 'PATCH', headers: auth(tokenFor(users.propertyAdmin)), body: '{}' })).response.status, 409);
  assert.equal((await request(`/requests/${requestId}/assign`, { method: 'PATCH', headers: auth(tokenFor(users.admin)), body: JSON.stringify({ storekeeperId: users.storekeeper._id }) })).response.status, 403);
  assert.equal((await request(`/requests/${requestId}/assign`, { method: 'PATCH', headers: auth(csHeadToken), body: JSON.stringify({ storekeeperId: users.storekeeper._id }) })).response.status, 403);
  assert.equal((await request(`/requests/${requestId}/assign`, { method: 'PATCH', headers: auth(tokenFor(users.propertyAdmin)), body: JSON.stringify({ storekeeperId: users.storekeeper._id }) })).response.status, 409);
  const clerkQueueBeforeAssignment = await request('/requests/clerk-queue', { headers: auth(clerkToken) });
  assert.ok(clerkQueueBeforeAssignment.body.data.some((entry) => entry._id === requestId));
  const storekeeperQueueBeforeAssignment = await request('/requests/storekeeper-queue', { headers: auth(storeToken) });
  assert.ok(!storekeeperQueueBeforeAssignment.body.data.some((entry) => entry._id === requestId));
  assert.equal((await request(`/requests/${requestId}/verify`, { method: 'PATCH', headers: auth(clerkToken), body: '{}' })).response.status, 200);
  assert.equal((await request(`/requests/${requestId}/assign`, { method: 'PATCH', headers: auth(tokenFor(users.propertyAdmin)), body: JSON.stringify({ storekeeperId: users.storekeeper._id }) })).response.status, 200);
  const storekeeperQueueAfterAssignment = await request('/requests/storekeeper-queue', { headers: auth(storeToken) });
  assert.ok(storekeeperQueueAfterAssignment.body.data.some((entry) => entry._id === requestId));
  const assignmentAudit = await AuditLog.findOne({ entity: 'MaterialRequest', entityId: requestId, action: 'request.assigned' });
  assert.equal(assignmentAudit.newValue.assignedStorekeeper.toString(), users.storekeeper._id.toString());
  assert.equal((await request(`/requests/${requestId}/verify`, { method: 'PATCH', headers: auth(clerkToken), body: '{}' })).response.status, 404);
  assert.equal((await request(`/requests/${requestId}/ready`, { method: 'PATCH', headers: auth(storeToken), body: '{}' })).response.status, 200);
  const zeroIssue = await request(`/requests/${requestId}/issue`, { method: 'POST', headers: auth(storeToken), body: JSON.stringify({ issuedQuantities: { [lineId]: 0, [secondLineId]: 4 } }) });
  assert.equal(zeroIssue.response.status, 200, JSON.stringify(zeroIssue.body));
  assert.equal(zeroIssue.body.data.status, 'partially_issued');
  assert.equal(zeroIssue.body.data.items[0].remainingQuantity, 12);
  assert.equal(zeroIssue.body.data.items[1].remainingQuantity, 2);
  assert.equal((await request(`/requests/${requestId}/issue`, { method: 'POST', headers: auth(storeToken), body: JSON.stringify({ issuedQuantities: { [lineId]: -1 } }) })).response.status, 400);
  assert.equal((await request(`/requests/${requestId}/issue`, { method: 'POST', headers: auth(storeToken), body: JSON.stringify({ issuedQuantities: { [lineId]: 16 } }) })).response.status, 400);
  const partial = await request(`/requests/${requestId}/issue`, { method: 'POST', headers: auth(storeToken), body: JSON.stringify({ issuedQuantities: { [lineId]: 8, [secondLineId]: 0 } }) });
  assert.equal(partial.response.status, 200, JSON.stringify(partial.body));
  assert.equal(partial.body.data.status, 'partially_issued');
  assert.equal(partial.body.data.items[0].remainingQuantity, 4);
  assert.equal(partial.body.data.items[1].remainingQuantity, 2);
  const partialInventory = await request('/inventory', { headers: auth(storeToken) });
  const partialStock = latestInventory(partialInventory.body, item._id);
  assert.equal(partialStock.quantityOnHand, 88);
  const issued = await request(`/requests/${requestId}/issue`, { method: 'POST', headers: auth(storeToken), body: JSON.stringify({ issuedQuantities: { [lineId]: 4, [secondLineId]: 2 } }) });
  assert.equal(issued.response.status, 200, JSON.stringify(issued.body));
  assert.equal(issued.body.data.status, 'issued');
  assert.equal(issued.body.data.items[0].remainingQuantity, 0);
  const finalInventory = await request('/inventory', { headers: auth(storeToken) });
  assert.ok(latestInventory(finalInventory.body, item._id));
  const duplicateIssue = await request(`/requests/${requestId}/issue`, { method: 'POST', headers: auth(storeToken), body: JSON.stringify({ issuedQuantities: { [lineId]: 15 } }) });
  assert.ok([400, 409].includes(duplicateIssue.response.status));
  const issueTransaction = await StockTransaction.findOne({ reference: requestId }).sort({ transactionDate: -1 });
  assert.equal(issueTransaction.previousQuantity, 84);
  assert.equal(issueTransaction.newQuantity, 82);
  const clerkTransaction = await request('/transactions', { method: 'POST', headers: auth(tokenFor(users.clerk)), body: JSON.stringify({ itemId: item._id, transactionType: 'out', quantity: 4, requestId }) });
  assert.equal(clerkTransaction.response.status, 201, JSON.stringify(clerkTransaction.body));
  const completedRequest = await request(`/requests/${requestId}`, { headers: auth(tokenFor(users.clerk)) });
  assert.equal(completedRequest.response.status, 200);
  assert.equal(completedRequest.body.data.status, REQUEST_STATUSES.COMPLETED);

  const returnableBefore = await Inventory.findOne({ item: item._id }).lean();
  const returnRequest = await request('/returns', { method: 'POST', headers: auth(csTeacherToken), body: JSON.stringify({ requestId, requestItemId: lineId, quantity: 2, condition: 'damaged', reason: 'Material returned with broken parts.' }) });
  assert.equal(returnRequest.response.status, 201, JSON.stringify(returnRequest.body));
  const returnId = returnRequest.body.data._id;
  const unauthorizedReturn = await request('/returns', { method: 'POST', headers: auth(tokenFor(users.mathTeacher)), body: JSON.stringify({ requestId, requestItemId: lineId, quantity: 1, condition: 'good', reason: 'Not my issue.' }) });
  assert.equal(unauthorizedReturn.response.status, 404);
  const excessReturn = await request('/returns', { method: 'POST', headers: auth(csTeacherToken), body: JSON.stringify({ requestId, requestItemId: lineId, quantity: 15, condition: 'good', reason: 'Exceeds issued quantity.' }) });
  assert.equal(excessReturn.response.status, 409);
  assert.equal((await Inventory.findOne({ item: item._id }).lean()).quantityOnHand, returnableBefore.quantityOnHand);
  const storeRejectWithoutReason = await request(`/returns/${returnId}/receive`, { method: 'PATCH', headers: auth(storeToken), body: JSON.stringify({ approved: false }) });
  assert.equal(storeRejectWithoutReason.response.status, 400);
  assert.equal((await MaterialReturn.findById(returnId)).status, 'pending_storekeeper_verification');
  const inspected = await request(`/returns/${returnId}/receive`, { method: 'PATCH', headers: auth(storeToken), body: JSON.stringify({ condition: 'needs_repair', comments: 'Repair inspection required.' }) });
  assert.equal(inspected.response.status, 200, JSON.stringify(inspected.body));
  assert.equal(inspected.body.data.status, 'pending_clerk_verification');
  assert.equal((await Inventory.findOne({ item: item._id }).lean()).quantityOnHand, returnableBefore.quantityOnHand);
  const unauthorizedVerify = await request(`/returns/${returnId}/verify`, { method: 'PATCH', headers: auth(storeToken), body: JSON.stringify({ approved: true }) });
  assert.equal(unauthorizedVerify.response.status, 403);
  const clerkRejectWithoutReason = await request(`/returns/${returnId}/verify`, { method: 'PATCH', headers: auth(clerkToken), body: JSON.stringify({ approved: false }) });
  assert.equal(clerkRejectWithoutReason.response.status, 400);
  assert.equal((await MaterialReturn.findById(returnId)).status, 'pending_clerk_verification');
  const verified = await request(`/returns/${returnId}/verify`, { method: 'PATCH', headers: auth(clerkToken), body: JSON.stringify({ approved: true, comments: 'Verified for repair.' }) });
  assert.equal(verified.response.status, 200, JSON.stringify(verified.body));
  assert.equal(verified.body.data.status, 'completed');
  const inventoryAfterReturn = await Inventory.findOne({ item: item._id }).lean();
  assert.equal(inventoryAfterReturn.quantityOnHand, returnableBefore.quantityOnHand);
  assert.equal(inventoryAfterReturn.underRepairQuantity, 2);
  assert.ok(await AuditLog.findOne({ entity: 'MaterialReturn', entityId: returnId, action: 'material.return_verified' }));

  const lossReport = await request('/loss-reports', { method: 'POST', headers: auth(csTeacherToken), body: JSON.stringify({ requestId, requestItemId: lineId, quantity: 1, reason: 'Lost while moving between authorized offices.', location: 'Office 2', evidenceReference: 'SEC-INC-26' }) });
  assert.equal(lossReport.response.status, 201, JSON.stringify(lossReport.body));
  const lossId = lossReport.body.data._id;
  assert.equal(lossReport.body.data.status, 'reported');
  const pagedLossReports = await request('/loss-reports?page=99&limit=1', { headers: auth(csTeacherToken) });
  assert.equal(pagedLossReports.response.status, 200, JSON.stringify(pagedLossReports.body));
  assert.equal(pagedLossReports.body.pagination.page, 1);
  assert.equal(pagedLossReports.body.pagination.total, 1);
  assert.equal(pagedLossReports.body.data[0]._id, lossId);
  const reservedLine = await RequestItem.findById(lineId).lean();
  assert.equal(reservedLine.lossReservedQuantity, 1);
  assert.equal(reservedLine.lostQuantity || 0, 0);
  assert.equal((await request(`/loss-reports/${lossId}/store-verification`, { method: 'PATCH', headers: auth(storeToken), body: JSON.stringify({ comments: 'Report checked against issue record.' }) })).response.status, 200);
  assert.equal((await request(`/loss-reports/${lossId}/supervisor-verification`, { method: 'PATCH', headers: auth(tokenFor(users.csHead)), body: JSON.stringify({ comments: 'Department review complete.' }) })).response.status, 200);
  const assessment = await request(`/loss-reports/${lossId}/assessment`, { method: 'PATCH', headers: auth(tokenFor(users.propertyAdmin)), body: JSON.stringify({ decision: 'payment_required', assessmentAmount: 125, assessmentReason: 'Assessed by authorized office under current BDU policy.' }) });
  assert.equal(assessment.response.status, 200, JSON.stringify(assessment.body));
  assert.equal(assessment.body.data.status, 'payment_required');
  assert.equal((await request(`/loss-reports/${lossId}/close`, { method: 'PATCH', headers: auth(tokenFor(users.propertyAdmin)), body: JSON.stringify({ comments: 'Attempted close before proof.' }) })).response.status, 409);
  const claimedPayment = await request(`/loss-reports/${lossId}/payment-proof`, { method: 'PATCH', headers: auth(csTeacherToken), body: JSON.stringify({ paymentMethod: 'cash', paymentReference: 'CASH-REF-1' }) });
  assert.equal(claimedPayment.response.status, 400);
  const paymentProof = await request(`/loss-reports/${lossId}/payment-proof`, { method: 'PATCH', headers: auth(csTeacherToken), body: JSON.stringify({ paymentMethod: 'bank_transfer', paymentReference: 'BANK-REF-1', paymentEvidenceReference: 'RECEIPT-REF-1' }) });
  assert.equal(paymentProof.response.status, 200, JSON.stringify(paymentProof.body));
  assert.equal(paymentProof.body.data.status, 'payment_required');
  assert.equal((await request(`/loss-reports/${lossId}/payment-verification`, { method: 'PATCH', headers: auth(clerkToken), body: JSON.stringify({ comments: 'Unauthorized payment verification.' }) })).response.status, 403);
  const paymentVerified = await request(`/loss-reports/${lossId}/payment-verification`, { method: 'PATCH', headers: auth(tokenFor(users.propertyAdmin)), body: JSON.stringify({ comments: 'Receipt reference checked by Property Administration.' }) });
  assert.equal(paymentVerified.response.status, 200, JSON.stringify(paymentVerified.body));
  assert.equal(paymentVerified.body.data.status, 'payment_verified');
  const closedLoss = await request(`/loss-reports/${lossId}/close`, { method: 'PATCH', headers: auth(tokenFor(users.propertyAdmin)), body: JSON.stringify({ comments: 'Recovery verified and case closed.' }) });
  assert.equal(closedLoss.response.status, 200, JSON.stringify(closedLoss.body));
  assert.equal(closedLoss.body.data.status, 'closed');
  const finalizedLostLine = await RequestItem.findById(lineId).lean();
  assert.equal(finalizedLostLine.lossReservedQuantity, 0);
  assert.equal(finalizedLostLine.lostQuantity, 1);
  assert.ok(await AuditLog.findOne({ entity: 'ConsumableLossReport', entityId: lossId, action: 'consumable.loss_closed' }));
  assert.equal((await request(`/requests/${requestId}/assign`, { method: 'PATCH', headers: auth(tokenFor(users.propertyAdmin)), body: JSON.stringify({ storekeeperId: users.storekeeper._id }) })).response.status, 409);
});

test('transaction management supports ISSUE/RETURN/ADJUSTMENT and rejects duplicate or inconsistent records', { concurrency: false }, async () => {
  const adminToken = tokenFor(users.admin);
  const clerkToken = tokenFor(users.clerk);
  const storeToken = tokenFor(users.storekeeper);
  const csTeacherToken = tokenFor(users.csTeacher);
  const csHeadToken = tokenFor(users.csHead);
  const propertyToken = tokenFor(users.propertyAdmin);

  const txItem = await Item.create({ name: `${runId} transaction item`, code: `${runId}-tx-item`, category: category._id, unit: 'box', materialType: 'consumable' });
  await Inventory.create({ item: txItem._id, quantityOnHand: 25, reorderLevel: 5 });
  const txRequest = await request('/requests', { method: 'POST', headers: auth(csTeacherToken), body: JSON.stringify({ requestTitle: `${runId} transaction guard`, items: [{ item: txItem._id, quantity: 12 }] }) });
  assert.equal(txRequest.response.status, 201, JSON.stringify(txRequest.body));
  const txRequestId = txRequest.body.data._id;
  const txLineId = txRequest.body.data.items[0]._id;
  assert.equal((await request(`/requests/${txRequestId}/approve`, { method: 'PATCH', headers: auth(csHeadToken), body: JSON.stringify({ status: 'Approved', approvedQuantities: { [txLineId]: 12 } }) })).response.status, 200);
  assert.equal((await request(`/requests/${txRequestId}/authorize`, { method: 'PATCH', headers: auth(propertyToken), body: '{}' })).response.status, 200);
  assert.equal((await request(`/requests/${txRequestId}/verify`, { method: 'PATCH', headers: auth(clerkToken), body: '{}' })).response.status, 200);
  assert.equal((await request(`/requests/${txRequestId}/assign`, { method: 'PATCH', headers: auth(propertyToken), body: JSON.stringify({ storekeeperId: users.storekeeper._id }) })).response.status, 200);
  assert.equal((await request(`/requests/${txRequestId}/ready`, { method: 'PATCH', headers: auth(storeToken), body: '{}' })).response.status, 200);
  assert.equal((await request(`/requests/${txRequestId}/issue`, { method: 'POST', headers: auth(storeToken), body: JSON.stringify({ issuedQuantities: { [txLineId]: 12 } }) })).response.status, 200);

  const issueTransaction = await request('/transactions', { method: 'POST', headers: auth(clerkToken), body: JSON.stringify({ itemId: txItem._id, transactionType: 'ISSUE', quantity: 12, requestId: txRequestId, notes: 'Issued per storekeeper records' }) });
  assert.equal(issueTransaction.response.status, 201, JSON.stringify(issueTransaction.body));
  const duplicateIssueTransaction = await request('/transactions', { method: 'POST', headers: auth(clerkToken), body: JSON.stringify({ itemId: txItem._id, transactionType: 'ISSUE', quantity: 12, requestId: txRequestId, notes: 'Duplicate issue' }) });
  assert.ok([400, 409].includes(duplicateIssueTransaction.response.status));

  const adjustmentByAdmin = await request('/inventory/adjust', { method: 'POST', headers: auth(adminToken), body: JSON.stringify({ itemId: txItem._id, adjustmentQuantity: 5, reason: 'Cycle count correction' }) });
  assert.equal(adjustmentByAdmin.response.status, 403);
  const transactionAdjustmentByAdmin = await request('/transactions', { method: 'POST', headers: auth(adminToken), body: JSON.stringify({ itemId: txItem._id, transactionType: 'ADJUSTMENT', quantity: 5, notes: 'Attempted workflow bypass' }) });
  assert.equal(transactionAdjustmentByAdmin.response.status, 403);

  const returnMovement = await request('/inventory/receive', { method: 'POST', headers: auth(adminToken), body: JSON.stringify({ itemId: txItem._id, quantity: 3, reason: 'Return from department' }) });
  assert.equal(returnMovement.response.status, 201, JSON.stringify(returnMovement.body));
  assert.equal(returnMovement.body.data.transactionType, 'RETURN');

  const inventory = await request('/inventory', { headers: auth(adminToken) });
  const snapshot = latestInventory(inventory.body, txItem._id);
  assert.ok(snapshot);
  assert.ok(Number.isInteger(snapshot.quantityOnHand));
});

test('issue slips generate a real PDF file and are downloadable', { concurrency: false }, async () => {
  const teacherToken = tokenFor(users.csTeacher);
  const headToken = tokenFor(users.csHead);
  const propertyToken = tokenFor(users.propertyAdmin);
  const storeToken = tokenFor(users.storekeeper);
  const clerkToken = tokenFor(users.clerk);

  const docItem = await Item.create({ name: `${runId} issue slip item`, code: `${runId}-doc-item`, category: category._id, unit: 'box', materialType: 'consumable' });
  await Inventory.create({ item: docItem._id, quantityOnHand: 25, reorderLevel: 5 });

  const docRequest = await request('/requests', {
    method: 'POST',
    headers: auth(teacherToken),
    body: JSON.stringify({ requestTitle: `${runId} issue slip document`, items: [{ item: docItem._id, quantity: 6 }] }),
  });
  assert.equal(docRequest.response.status, 201, JSON.stringify(docRequest.body));
  const docRequestId = docRequest.body.data._id;
  const docLineId = docRequest.body.data.items[0]._id;

  assert.equal((await request(`/requests/${docRequestId}/approve`, { method: 'PATCH', headers: auth(headToken), body: JSON.stringify({ status: 'Approved', approvedQuantities: { [docLineId]: 6 } }) })).response.status, 200);
  assert.equal((await request(`/requests/${docRequestId}/authorize`, { method: 'PATCH', headers: auth(propertyToken), body: '{}' })).response.status, 200);
  assert.equal((await request(`/requests/${docRequestId}/verify`, { method: 'PATCH', headers: auth(clerkToken), body: '{}' })).response.status, 200);
  assert.equal((await request(`/requests/${docRequestId}/assign`, { method: 'PATCH', headers: auth(propertyToken), body: JSON.stringify({ storekeeperId: users.storekeeper._id }) })).response.status, 200);
  assert.equal((await request(`/requests/${docRequestId}/ready`, { method: 'PATCH', headers: auth(storeToken), body: '{}' })).response.status, 200);
  assert.equal((await request(`/requests/${docRequestId}/issue`, { method: 'POST', headers: auth(storeToken), body: JSON.stringify({ issuedQuantities: { [docLineId]: 6 } }) })).response.status, 200);

  const issuedTxn = await request('/transactions', {
    method: 'POST',
    headers: auth(clerkToken),
    body: JSON.stringify({ itemId: docItem._id, transactionType: 'ISSUE', quantity: 6, requestId: docRequestId, notes: 'Issue slip validation' }),
  });
  assert.equal(issuedTxn.response.status, 201, JSON.stringify(issuedTxn.body));
  const transactionId = issuedTxn.body.data._id;
  const generated = await request('/documents/generate', {
    method: 'POST',
    headers: auth(clerkToken),
    body: JSON.stringify({ transactionId }),
  });
  assert.ok([200, 201].includes(generated.response.status), JSON.stringify(generated.body));
  assert.equal(generated.body.data.fileType, 'application/pdf');
  assert.equal(generated.body.data.referenceModel, 'StockTransaction');
  assert.equal(generated.body.data.metadata.requestId, docRequestId);
  assert.equal(generated.body.data.metadata.transactionId, transactionId);
  assert.equal(generated.body.data.metadata.requesterName, users.csTeacher.name);
  assert.equal(generated.body.data.metadata.items[0].itemCode, docItem.code);

  const downloadResponse = await fetch(`${baseUrl}/documents/${generated.body.data._id}/download`, {
    method: 'GET',
    headers: auth(tokenFor(users.csTeacher)),
  });
  assert.equal(downloadResponse.status, 200);
  assert.match(downloadResponse.headers.get('content-type') || '', /application\/pdf|application\/octet-stream/i);
  const pdfBytes = Buffer.from(await downloadResponse.arrayBuffer());
  assert.ok(pdfBytes.length > 1000);
  assert.match(pdfBytes.toString('ascii', 0, 8), /%PDF/);
});

test('stock adjustment requests require the full approval chain before catalog quantities change', { concurrency: false }, async () => {
  const adminToken = tokenFor(users.admin);
  const storekeeperToken = tokenFor(users.storekeeper);
  const headToken = tokenFor(users.csHead);
  const propertyAdminToken = tokenFor(users.propertyAdmin);
  const clerkToken = tokenFor(users.clerk);
  movementItem = await Item.create({ name: `${runId} movement paper`, code: `${runId}-movement`, category: category._id, unit: 'ream', materialType: 'consumable' });
  await Inventory.create({ item: movementItem._id, quantityOnHand: 85, reorderLevel: 10 });
  const received = await request('/inventory/receive', { method: 'POST', headers: auth(adminToken), body: JSON.stringify({ itemId: movementItem._id, quantity: 15, previousStock: 999999 }) });
  assert.equal(received.response.status, 201, JSON.stringify(received.body));
  assert.equal(received.body.data.previousQuantity, 85);
  assert.equal(received.body.data.newQuantity, 100);
  const adjusted = await request('/inventory/adjust', { method: 'POST', headers: auth(storekeeperToken), body: JSON.stringify({ itemId: movementItem._id, adjustmentQuantity: -80, reason: 'Cycle count correction' }) });
  assert.equal(adjusted.response.status, 201);
  assert.equal(adjusted.body.data.status, 'pending_head_approval');
  const pagedAdjustments = await request('/inventory/adjustments?page=99&limit=1', { headers: auth(headToken) });
  assert.equal(pagedAdjustments.response.status, 200);
  assert.equal(pagedAdjustments.body.pagination.page, 1);
  assert.equal(pagedAdjustments.body.pagination.total, 1);
  assert.equal(pagedAdjustments.body.data[0]._id, adjusted.body.data._id);
  assert.equal((await Inventory.findOne({ item: movementItem._id })).quantityOnHand, 100);
  assert.equal((await request('/inventory/adjustments', { headers: auth(tokenFor(users.mathHead)) })).body.data.some((entry) => entry._id === adjusted.body.data._id), true);
  const headApproval = await request(`/inventory/adjustments/${adjusted.body.data._id}/head-approval`, { method: 'PATCH', headers: auth(headToken), body: JSON.stringify({ approved: true }) });
  assert.equal(headApproval.response.status, 200, JSON.stringify(headApproval.body));
  assert.equal(headApproval.body.data.status, 'pending_property_admin_authorization');
  assert.equal((await Inventory.findOne({ item: movementItem._id })).quantityOnHand, 100);
  const propertyAuthorization = await request(`/inventory/adjustments/${adjusted.body.data._id}/authorization`, { method: 'PATCH', headers: auth(propertyAdminToken), body: JSON.stringify({ approved: true }) });
  assert.equal(propertyAuthorization.response.status, 200, JSON.stringify(propertyAuthorization.body));
  assert.equal(propertyAuthorization.body.data.status, 'pending_clerk_verification');
  assert.equal((await Inventory.findOne({ item: movementItem._id })).quantityOnHand, 100);
  const clerkVerification = await request(`/inventory/adjustments/${adjusted.body.data._id}/verification`, { method: 'PATCH', headers: auth(clerkToken), body: JSON.stringify({ approved: true }) });
  assert.equal(clerkVerification.response.status, 200, JSON.stringify(clerkVerification.body));
  assert.equal(clerkVerification.body.data.status, 'applied');
  assert.equal((await Inventory.findOne({ item: movementItem._id })).quantityOnHand, 20);
  const invalidAdjustment = await request('/inventory/adjust', { method: 'POST', headers: auth(storekeeperToken), body: JSON.stringify({ itemId: movementItem._id, adjustmentQuantity: -21, reason: 'Invalid correction' }) });
  assert.equal(invalidAdjustment.response.status, 400);
  const staleCandidate = await request('/inventory/adjust', { method: 'POST', headers: auth(storekeeperToken), body: JSON.stringify({ itemId: movementItem._id, adjustmentQuantity: 5, reason: 'Counted stock increase' }) });
  const staleId = staleCandidate.body.data._id;
  assert.equal((await request(`/inventory/adjustments/${staleId}/head-approval`, { method: 'PATCH', headers: auth(headToken), body: JSON.stringify({ approved: true }) })).response.status, 200);
  assert.equal((await request(`/inventory/adjustments/${staleId}/authorization`, { method: 'PATCH', headers: auth(propertyAdminToken), body: JSON.stringify({ approved: true }) })).response.status, 200);
  const concurrentReceive = await request('/inventory/receive', { method: 'POST', headers: auth(adminToken), body: JSON.stringify({ itemId: movementItem._id, quantity: 2, reason: 'Independent receipt during review' }) });
  assert.equal(concurrentReceive.response.status, 201);
  const staleVerification = await request(`/inventory/adjustments/${staleId}/verification`, { method: 'PATCH', headers: auth(clerkToken), body: JSON.stringify({ approved: true }) });
  assert.equal(staleVerification.response.status, 409);
  assert.equal((await Inventory.findOne({ item: movementItem._id })).quantityOnHand, 22);
  const unauthorizedReceive = await request('/inventory/receive', { method: 'POST', headers: auth(clerkToken), body: JSON.stringify({ itemId: movementItem._id, quantity: 10 }) });
  assert.equal(unauthorizedReceive.response.status, 403);
  const audit = await AuditLog.findOne({ entity: 'Inventory', action: 'consumable.adjust' });
  assert.ok(audit);
});

test('Storekeeper unit-cost updates are validated, permission-gated, and audited', { concurrency: false }, async () => {
  const storekeeperResponse = await request(`/inventory/${item._id}/unit-cost`, { method: 'PATCH', headers: auth(tokenFor(users.storekeeper)), body: JSON.stringify({ unitCost: 12.5, reason: 'Supplier invoice review' }) });
  assert.equal(storekeeperResponse.response.status, 200, JSON.stringify(storekeeperResponse.body));
  assert.equal(storekeeperResponse.body.data.unitCost, 12.5);
  assert.equal((await Item.findById(item._id)).unitCost, 12.5);
  const audit = await AuditLog.findOne({ entity: 'Item', entityId: item._id, action: 'inventory.unit_cost_updated' });
  assert.equal(audit.previousValue.unitCost, 0);
  assert.equal(audit.newValue.unitCost, 12.5);

  const invalidCost = await request(`/inventory/${item._id}/unit-cost`, { method: 'PATCH', headers: auth(tokenFor(users.storekeeper)), body: JSON.stringify({ unitCost: -1, reason: 'Invalid test amount' }) });
  assert.equal(invalidCost.response.status, 400);
  const unauthorized = await request(`/inventory/${item._id}/unit-cost`, { method: 'PATCH', headers: auth(tokenFor(users.clerk)), body: JSON.stringify({ unitCost: 20 }) });
  assert.equal(unauthorized.response.status, 403);
});

test('inventory reads do not initialize or update catalog records', { concurrency: false }, async () => {
  const adminToken = tokenFor(users.admin);
  const itemCountBefore = await Item.countDocuments();
  const inventoryCountBefore = await Inventory.countDocuments();
  const timestampsBefore = new Map((await Inventory.find().select('_id updatedAt').lean()).map((entry) => [entry._id.toString(), entry.updatedAt?.toISOString()]));

  const firstRead = await request('/inventory', { headers: auth(adminToken) });
  const secondRead = await request('/inventory', { headers: auth(adminToken) });

  assert.equal(firstRead.response.status, 200, JSON.stringify(firstRead.body));
  assert.equal(secondRead.response.status, 200, JSON.stringify(secondRead.body));
  assert.equal(await Item.countDocuments(), itemCountBefore);
  assert.equal(await Inventory.countDocuments(), inventoryCountBefore);
  const timestampsAfter = new Map((await Inventory.find().select('_id updatedAt').lean()).map((entry) => [entry._id.toString(), entry.updatedAt?.toISOString()]));
  assert.deepEqual(timestampsAfter, timestampsBefore);
});

test('Admin controls employee authorization lifecycle', { concurrency: false }, async () => {
  const adminToken = tokenFor(users.admin);
  const email = `pending.${runId}@bdu.edu.et`;
  const registered = await request('/auth/register', { method: 'POST', body: JSON.stringify({ name: 'Pending Teacher', email, password: 'Password123!', department: 'Computer Science', role: 'admin' }) });
  assert.equal(registered.response.status, 201);
  const pendingUser = await User.findOne({ email });
  assert.equal(pendingUser.status, 'pending');
  assert.equal(pendingUser.role, 'requester');
  const directActivation = await request(`/users/${pendingUser._id}/status`, { method: 'PATCH', headers: auth(adminToken), body: JSON.stringify({ status: 'active' }) });
  assert.equal(directActivation.response.status, 409);
  const pendingLogin = await request('/auth/login', { method: 'POST', body: JSON.stringify({ email, password: 'Password123!' }) });
  assert.equal(pendingLogin.response.status, 403);
  const adminUsers = await request('/users', { headers: auth(adminToken) });
  assert.equal(adminUsers.response.status, 200);
  assert.ok(adminUsers.body.some((user) => user._id === pendingUser._id.toString()));
  const approved = await request(`/users/${pendingUser._id}/approve`, { method: 'POST', headers: auth(adminToken), body: JSON.stringify({ role: 'requester', department: 'Computer Science', permissions: ['user.manage', 'request.create'] }) });
  assert.equal(approved.response.status, 200);
  assert.equal(approved.body.data.status, 'active');
  assert.deepEqual(approved.body.data.permissions, ['request.create']);
  const duplicateHead = await User.create({ name: 'Duplicate Head', email: `duplicate-head.${runId}@bdu.edu.et`, password: await bcrypt.hash('Password123!', 10), role: 'requester', requestedRole: 'head', department: 'Computer Science', status: 'pending', isActive: false });
  const duplicateApproval = await request(`/users/${duplicateHead._id}/approve`, { method: 'POST', headers: auth(adminToken), body: JSON.stringify({ role: 'head', department: 'Computer Science' }) });
  assert.equal(duplicateApproval.response.status, 409);
  const approvedLogin = await request('/auth/login', { method: 'POST', body: JSON.stringify({ email, password: 'Password123!' }) });
  assert.equal(approvedLogin.response.status, 200);
  const selfRoleChange = await request(`/users/${pendingUser._id}/role`, { method: 'PATCH', headers: auth(approvedLogin.body.token), body: JSON.stringify({ role: 'admin', department: 'Mathematics' }) });
  assert.equal(selfRoleChange.response.status, 403);
  const rejectedEmail = `rejected.${runId}@bdu.edu.et`;
  await request('/auth/register', { method: 'POST', body: JSON.stringify({ name: 'Rejected Teacher', email: rejectedEmail, password: 'Password123!', department: 'Mathematics' }) });
  const rejectedUser = await User.findOne({ email: rejectedEmail });
  const rejected = await request(`/users/${rejectedUser._id}/reject`, { method: 'POST', headers: auth(adminToken), body: JSON.stringify({ reason: 'Employment could not be verified.' }) });
  assert.equal(rejected.response.status, 200);
  assert.equal(rejected.body.data.status, 'rejected');
  const rejectedLogin = await request('/auth/login', { method: 'POST', body: JSON.stringify({ email: rejectedEmail, password: 'Password123!' }) });
  assert.equal(rejectedLogin.response.status, 403);
  const suspended = await request(`/users/${pendingUser._id}/status`, { method: 'PATCH', headers: auth(adminToken), body: JSON.stringify({ status: 'suspended' }) });
  assert.equal(suspended.response.status, 200);
  const suspendedLogin = await request('/auth/login', { method: 'POST', body: JSON.stringify({ email, password: 'Password123!' }) });
  assert.equal(suspendedLogin.response.status, 403);
  const activated = await request(`/users/${pendingUser._id}/status`, { method: 'PATCH', headers: auth(adminToken), body: JSON.stringify({ status: 'active' }) });
  assert.equal(activated.response.status, 200);
});

test('direct stock issue rejects non-consumable requests until a real asset is assigned', { concurrency: false }, async () => {
  const csTeacherToken = tokenFor(users.csTeacher);
  const csHeadToken = tokenFor(users.csHead);
  const propertyToken = tokenFor(users.propertyAdmin);
  const clerkToken = tokenFor(users.clerk);
  const storeToken = tokenFor(users.storekeeper);

  const requestItem = await Item.create({ name: `${runId} asset only`, code: `${runId}-direct-asset`, category: category._id, unit: 'unit', materialType: 'non_consumable' });
  const created = await request('/requests', { method: 'POST', headers: auth(csTeacherToken), body: JSON.stringify({ requestTitle: `${runId} direct issue guard`, items: [{ item: requestItem._id, quantity: 1 }] }) });
  assert.equal(created.response.status, 201, JSON.stringify(created.body));
  const requestId = created.body.data._id;
  const lineId = created.body.data.items[0]._id;
  assert.equal((await request(`/requests/${requestId}/approve`, { method: 'PATCH', headers: auth(csHeadToken), body: JSON.stringify({ status: 'Approved' }) })).response.status, 200);
  assert.equal((await request(`/requests/${requestId}/authorize`, { method: 'PATCH', headers: auth(propertyToken), body: '{}' })).response.status, 200);
  assert.equal((await request(`/requests/${requestId}/verify`, { method: 'PATCH', headers: auth(clerkToken), body: '{}' })).response.status, 200);
  assert.equal((await request(`/requests/${requestId}/assign`, { method: 'PATCH', headers: auth(propertyToken), body: JSON.stringify({ storekeeperId: users.storekeeper._id }) })).response.status, 200);
  assert.equal((await request(`/requests/${requestId}/ready`, { method: 'PATCH', headers: auth(storeToken), body: '{}' })).response.status, 200);

  const invalidDirectIssue = await request(`/requests/${requestId}/issue`, { method: 'POST', headers: auth(storeToken), body: JSON.stringify({ issuedQuantities: { [lineId]: 1 } }) });
  assert.equal(invalidDirectIssue.response.status, 409, JSON.stringify(invalidDirectIssue.body));
  assert.match((invalidDirectIssue.body.message || ''), /real available asset|assigned asset/i);
});

test('non-consumable assets retain identity and lifecycle history', { concurrency: false }, async () => {
  const adminToken = tokenFor(users.admin);
  const csTeacherToken = tokenFor(users.csTeacher);
  const csHeadToken = tokenFor(users.csHead);
  const mathHeadToken = tokenFor(users.mathHead);
  const propertyToken = tokenFor(users.propertyAdmin);
  const clerkToken = tokenFor(users.clerk);
  const storeToken = tokenFor(users.storekeeper);
  assetItem = await Item.create({ name: `${runId} laptop`, code: `${runId}-asset`, category: category._id, unit: 'unit', materialType: 'non_consumable' });
  const created = await request('/requests', { method: 'POST', headers: auth(csTeacherToken), body: JSON.stringify({ requestTitle: `${runId} asset request`, items: [{ item: assetItem._id, quantity: 1 }] }) });
  assert.equal(created.response.status, 201, JSON.stringify(created.body));
  const requestId = created.body.data._id;
  assert.equal((await request(`/requests/${requestId}/approve`, { method: 'PATCH', headers: auth(csHeadToken), body: JSON.stringify({ status: 'Approved' }) })).response.status, 200);
  assert.equal((await request(`/requests/${requestId}/authorize`, { method: 'PATCH', headers: auth(propertyToken), body: '{}' })).response.status, 200);
  assert.equal((await request(`/requests/${requestId}/verify`, { method: 'PATCH', headers: auth(clerkToken), body: '{}' })).response.status, 200);
  assert.equal((await request(`/requests/${requestId}/assign`, { method: 'PATCH', headers: auth(propertyToken), body: JSON.stringify({ storekeeperId: users.storekeeper._id }) })).response.status, 200);
  assert.equal((await request(`/requests/${requestId}/ready`, { method: 'PATCH', headers: auth(storeToken), body: '{}' })).response.status, 200);
  const wrongIssuePath = await request(`/requests/${requestId}/issue`, { method: 'POST', headers: auth(storeToken), body: JSON.stringify({}) });
  assert.equal(wrongIssuePath.response.status, 409);
  const createdAsset = await request('/assets', { method: 'POST', headers: auth(adminToken), body: JSON.stringify({ itemId: assetItem._id, assetTag: `${runId}-LAP-0001`, serialNumber: `${runId}-SERIAL-001`, department: 'Computer Science', condition: 'good' }) });
  assert.equal(createdAsset.response.status, 201, JSON.stringify(createdAsset.body));
  const assetId = createdAsset.body.data._id;
  assert.equal((await request('/assets', { headers: auth(csHeadToken) })).response.status, 200);
  const mathList = await request('/assets', { headers: auth(mathHeadToken) });
  assert.equal(mathList.response.status, 200);
  assert.ok(!mathList.body.data.some((asset) => asset._id === assetId));
  assert.equal((await request(`/assets/${assetId}`, { headers: auth(mathHeadToken) })).response.status, 403);
  const assigned = await request('/assets/assign', { method: 'POST', headers: auth(propertyToken), body: JSON.stringify({ assetId, requestId, assignedTo: users.mathTeacher._id }) });
  assert.equal(assigned.response.status, 200, JSON.stringify(assigned.body));
  assert.equal(assigned.body.data.status, 'assigned');
  assert.equal(assigned.body.data.assignedTo.toString(), users.csTeacher._id.toString());
  const myAssets = await request('/assets', { headers: auth(csTeacherToken) });
  assert.ok(myAssets.body.data.some((asset) => asset.assetTag === `${runId}-LAP-0001`));
  const duplicateAssign = await request('/assets/assign', { method: 'POST', headers: auth(propertyToken), body: JSON.stringify({ assetId, requestId }) });
  assert.ok([400, 409].includes(duplicateAssign.response.status));
  assert.equal((await request(`/assets/${assetId}/return`, { method: 'POST', headers: auth(storeToken), body: JSON.stringify({ condition: 'damaged', reason: 'Screen cracked' }) })).response.status, 404);
  const assetReturnRequest = await request(`/assets/${assetId}/return-requests`, { method: 'POST', headers: auth(tokenFor(users.csTeacher)), body: JSON.stringify({ reason: 'Computer is no longer required by the department.' }) });
  assert.equal(assetReturnRequest.response.status, 201, JSON.stringify(assetReturnRequest.body));
  const assetReturnId = assetReturnRequest.body.data._id;
  assert.equal((await Asset.findById(assetId)).returnPending, true);
  assert.equal((await request(`/assets/${assetId}/return-requests`, { method: 'POST', headers: auth(tokenFor(users.mathTeacher)), body: JSON.stringify({ reason: 'Attempt to return another employee asset.' }) })).response.status, 404);
  assert.equal((await request(`/assets/${assetId}/lost`, { method: 'POST', headers: auth(tokenFor(users.csTeacher)), body: JSON.stringify({ reason: 'Attempt while return is pending.' }) })).response.status, 409);
  assert.equal((await request(`/assets/${assetId}/transfer`, { method: 'PATCH', headers: auth(propertyToken), body: JSON.stringify({ toDepartment: 'Mathematics', reason: 'Attempt while return is pending.' }) })).response.status, 409);
  const storeReceiptWithoutNotes = await request(`/assets/returns/${assetReturnId}/receive`, { method: 'PATCH', headers: auth(storeToken), body: JSON.stringify({ approved: true, condition: 'damaged' }) });
  assert.equal(storeReceiptWithoutNotes.response.status, 400);
  const assetReceived = await request(`/assets/returns/${assetReturnId}/receive`, { method: 'PATCH', headers: auth(storeToken), body: JSON.stringify({ approved: true, condition: 'damaged', comments: 'Screen cracked; power and display tested.' }) });
  assert.equal(assetReceived.response.status, 200, JSON.stringify(assetReceived.body));
  assert.equal(assetReceived.body.data.status, 'pending_clerk_verification');
  assert.equal((await Asset.findById(assetId)).status, 'assigned');
  assert.equal((await request(`/assets/returns/${assetReturnId}/verify`, { method: 'PATCH', headers: auth(storeToken), body: JSON.stringify({ approved: true }) })).response.status, 403);
  const assetVerified = await request(`/assets/returns/${assetReturnId}/verify`, { method: 'PATCH', headers: auth(tokenFor(users.clerk)), body: JSON.stringify({ approved: true, comments: 'Tag and condition match the handover record.' }) });
  assert.equal(assetVerified.response.status, 200, JSON.stringify(assetVerified.body));
  assert.equal(assetVerified.body.data.status, 'completed');
  const damaged = await request(`/assets/${assetId}` , { headers: auth(adminToken) });
  assert.equal(damaged.body.data.status, 'under_maintenance');
  assert.equal((await request('/assets/assign', { method: 'POST', headers: auth(propertyToken), body: JSON.stringify({ assetId, requestId }) })).response.status, 409);
  assert.equal((await request(`/assets/${assetId}/condition`, { method: 'PATCH', headers: auth(storeToken), body: JSON.stringify({ condition: 'good', reason: 'Repaired' }) })).response.status, 200);
  const lossAsset = await request('/assets', { method: 'POST', headers: auth(adminToken), body: JSON.stringify({ itemId: assetItem._id, assetTag: `${runId}-LAP-0002`, serialNumber: `${runId}-SERIAL-002`, department: 'Computer Science', condition: 'good' }) });
  assert.equal(lossAsset.response.status, 201, JSON.stringify(lossAsset.body));
  await Asset.findByIdAndUpdate(lossAsset.body.data._id, { status: 'assigned', assignedTo: users.csTeacher._id, department: 'Computer Science', assignedAt: new Date() });
  const lost = await request(`/assets/${lossAsset.body.data._id}/lost`, { method: 'POST', headers: auth(csTeacherToken), body: JSON.stringify({ reason: 'Asset could not be located during office move.', evidence: 'Signed incident report #1' }) });
  assert.equal(lost.response.status, 201, JSON.stringify(lost.body));
  assert.equal(lost.body.data.asset.status, 'lost');
  assert.equal(lost.body.data.case.assignedEmployee.toString(), users.csTeacher._id.toString());
  assert.equal(lost.body.data.case.evidence, 'Signed incident report #1');
  const caseId = lost.body.data.case._id;
  const casePath = `/assets/lost-cases/${caseId}`;
  assert.equal((await request(casePath, { method: 'PATCH', headers: auth(tokenFor(users.csHead)), body: JSON.stringify({ status: 'closed', resolution: 'Unauthorized closure attempt' }) })).response.status, 403);
  assert.equal((await request(casePath, { method: 'PATCH', headers: auth(propertyToken), body: JSON.stringify({ status: 'under_review', notes: 'Property review opened.' }) })).response.status, 200);
  assert.equal((await request(casePath, { method: 'PATCH', headers: auth(propertyToken), body: JSON.stringify({ status: 'investigation', investigationNotes: 'Checked handover records and storage logs.' }) })).response.status, 200);
  assert.equal((await request(casePath, { method: 'PATCH', headers: auth(propertyToken), body: JSON.stringify({ status: 'decision', decision: 'Loss requires formal liability review.' }) })).response.status, 200);
  assert.equal((await request(casePath, { method: 'PATCH', headers: auth(propertyToken), body: JSON.stringify({ status: 'liability_assessment', responsibleParty: users.csTeacher._id, financialLiability: 25000 }) })).response.status, 200);
  assert.equal((await request(casePath, { method: 'PATCH', headers: auth(propertyToken), body: JSON.stringify({ status: 'recovery_payment', recoveryPayment: 'Recovery pending asset location confirmation.' }) })).response.status, 200);
  const lostCases = await request('/assets/lost-cases', { headers: auth(propertyToken) });
  assert.equal(lostCases.response.status, 200);
  assert.ok(lostCases.body.data.some((entry) => entry.assetTag === `${runId}-LAP-0002`));
  const recovered = await request(`/assets/${lossAsset.body.data._id}/recover`, { method: 'PATCH', headers: auth(propertyToken), body: JSON.stringify({ condition: 'good', reason: 'Asset recovered and verified.' }) });
  assert.equal(recovered.response.status, 200);
  assert.equal(recovered.body.data.status, 'available');
  const resolved = await request(casePath, { method: 'PATCH', headers: auth(propertyToken), body: JSON.stringify({ status: 'resolved', resolution: 'Asset recovered, inspected, and returned to inventory.' }) });
  assert.equal(resolved.response.status, 200, JSON.stringify(resolved.body));
  const closed = await request(casePath, { method: 'PATCH', headers: auth(adminToken), body: JSON.stringify({ status: 'closed' }) });
  assert.equal(closed.response.status, 200, JSON.stringify(closed.body));
  assert.equal(closed.body.data.asset._id, lossAsset.body.data._id);
  assert.equal((await request(`/assets/${assetId}/retire`, { method: 'PATCH', headers: auth(adminToken), body: JSON.stringify({ reason: 'End of service life' }) })).response.status, 200);
  const available = await request('/assets?status=available', { headers: auth(adminToken) });
  assert.ok(!available.body.data.some((asset) => asset._id === assetId));
  const retired = await request(`/assets/${assetId}`, { headers: auth(adminToken) });
  assert.equal(retired.body.data.status, ASSET_STATUSES.RETIRED);
  assert.ok(retired.body.data.history.length >= 4);
});

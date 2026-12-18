import { Server } from 'socket.io';
import jwt from 'jsonwebtoken';
import User from './src/models/User.js';
import { getEffectivePermissions, ROLES } from './src/config/roles.js';
import { USER_STATUSES } from './src/constants/statuses.js';
import Notification from './src/models/Notification.js';
import { getJwtSecret } from './src/config/auth.js';
import { getSystemSetting } from './src/services/systemSettingsService.js';

let io;

const getToken = (socket) => {
  const authorization = socket.handshake.headers.authorization;
  if (/^Bearer\s+\S+$/i.test(authorization || '')) return authorization.split(' ')[1];
  if (socket.handshake.auth?.token) return socket.handshake.auth.token;

  const cookie = socket.handshake.headers.cookie?.split(';').find((entry) => entry.trim().startsWith('token='));
  return cookie ? decodeURIComponent(cookie.trim().slice('token='.length)) : null;
};

export const initSocket = (httpServer) => {
  io = new Server(httpServer, {
    cors: {
      origin: process.env.CLIENT_URL || 'http://localhost:5173',
      methods: ['GET', 'POST'],
      credentials: true,
    },
  });

  io.use(async (socket, next) => {
    const token = getToken(socket);
    if (!token) return next(new Error('Authentication failed: token missing.'));

    try {
      const decoded = jwt.verify(token, getJwtSecret());
      const user = await User.findById(decoded.id).select('-password').lean();
      if (!user || !user.isActive || user.status !== USER_STATUSES.ACTIVE) {
        return next(new Error('Authentication failed: account is inactive.'));
      }
      if ((decoded.sessionVersion ?? 0) !== (user.sessionVersion || 0)) return next(new Error('Authentication failed: session expired.'));

      socket.user = {
        userId: user._id.toString(),
        role: user.role,
        department: user.department,
        permissions: getEffectivePermissions(user),
      };
      return next();
    } catch {
      return next(new Error('Authentication failed: invalid or expired token.'));
    }
  });

  io.on('connection', (socket) => {
    const { userId, role, department } = socket.user;
    socket.join(`user:${userId}`);
    socket.join(`role:${role}`);
    if (department) socket.join(`dept:${department}`);

    // Handle real-time user typing / action triggers
    socket.on('request:drafting', (data) => {
      if (!socket.user.permissions.includes('request.create')) return;
      socket.to(`dept:${department}`).emit('request:drafting_notice', { ...data, userId, department });
    });

    socket.on('disconnect', () => {
      socket.leaveAll();
    });
  });

  return io;
};

// HELPER FUNCTIONS TO BROADCAST EVENTS FROM CONTROLLERS

/** Broadcast requisition creation to Head/Approver */
export const notifyNewRequest = (requestData) => {
  if (!io) return;
  io.to(`dept:${requestData.department}`).emit('request:created', requestData);
};

/** Broadcast status updates (Approved, Rejected, Assigned, Ready, Issued) */
export const notifyStatusChange = (requestId, newStatus, requestData) => {
  if (!io) return;
  const requesterId = requestData.requester?._id || requestData.requester || requestData.requestedBy?._id || requestData.requestedBy;
  const assigneeId = requestData.assignedStorekeeper?._id || requestData.assignedStorekeeper || requestData.assignedTo?._id || requestData.assignedTo;
  
  // Notify requester directly
  io.to(`user:${requesterId}`).emit('request:status_updated', {
    requestId,
    newStatus,
    requestData,
  });

  // Target specific roles based on current status transition
  if (newStatus === 'approved_head' || newStatus === 'Approved') {
    io.to('role:property_admin').emit('request:approved_for_assignment', requestData);
  } else if (newStatus === 'authorized' || newStatus === 'Authorized') {
    io.to('role:clerk').emit('request:authorized', requestData);
  } else if (newStatus === 'assigned' || newStatus === 'Assigned') {
    io.to(`user:${assigneeId}`).emit('request:assigned', { requestId, requestData });
  } else if (newStatus === 'ready' || newStatus === 'Ready') {
    io.to('role:storekeeper').emit('request:ready_for_dispatch', requestData);
  } else if (newStatus === 'issued' || newStatus === 'Issued') {
    io.to('role:admin').to('role:storekeeper').emit('inventory:stock_deducted', requestData);
  }
};

/** Broadcast low-stock warnings dynamically */
const notificationPermissions = {
  request_submitted: 'request.view_assigned',
  request_verified: 'request.view_department',
  request_returned: 'request.view_own',
  request_approved: 'request.authorize',
  request_rejected: 'request.view_own',
  request_authorized: 'request.view_assigned',
  request_assigned: 'request.view_assigned',
  request_issued: 'request.view_own',
  request_partially_issued: 'request.view_own',
  request_fully_issued: 'request.view_own',
  request_completed: 'request.view_own',
  asset_assigned: 'asset.issue',
  asset_returned: 'asset.manage',
  asset_lost: 'asset.manage',
  low_stock: 'inventory.view',
  transaction_recorded: 'transaction.record',
  return_recorded: 'transaction.record',
  document_generated: 'document.manage',
};

export const notifyLowStock = async (itemData) => {
  const notificationSettings = await getSystemSetting('notifications');
  if (!notificationSettings.enabled || !notificationSettings.inApp) return [];
  const quantity = itemData.quantityOnHand ?? itemData.currentQuantity ?? 0;
  const reorderLevel = itemData.reorderLevel ?? 0;
  const itemName = itemData.item?.name || itemData.itemName || 'A consumable item';
  const payloads = await notifyWorkflowNotification({
    type: 'low_stock',
    title: quantity === 0 ? 'Out of stock' : 'Low stock alert',
    message: `${itemName} stock is ${quantity === 0 ? 'out of stock' : 'low'}: ${quantity} remaining (reorder level: ${reorderLevel}).`,
    roles: [ROLES.STOREKEEPER, ROLES.PROPERTY_ADMIN, ROLES.ADMIN],
  });
  if (io) io.to('role:storekeeper').to('role:property_admin').to('role:admin').emit('inventory:low_stock_warning', itemData);
  return payloads;
};

export const notifyWorkflowNotification = async ({
  type,
  title,
  message,
  userId,
  userIds = [],
  senderId,
  senderLabel,
  roles = [],
  department,
  requestId,
  assetId,
  transactionId,
  dedupeKey,
}) => {
  const notificationSettings = await getSystemSetting('notifications');
  if (!notificationSettings.enabled || !notificationSettings.inApp) return [];
  const recipients = new Set();
  if (userId) recipients.add((userId?._id || userId).toString());
  userIds.forEach((id) => {
    if (id) recipients.add((id?._id || id).toString());
  });
  if (roles.length || department) {
    const users = await User.find({
      isActive: true,
      status: USER_STATUSES.ACTIVE,
      ...(roles.length ? { role: { $in: roles } } : {}),
      ...(department ? { department } : {}),
    }).select('_id role permissions').lean();
    const requiredPermission = notificationPermissions[type];
    users
      .filter((user) => !requiredPermission || getEffectivePermissions(user).includes(requiredPermission))
      .forEach((user) => recipients.add(user._id.toString()));
  }
  if (!recipients.size) return [];

  const notificationTitle = title || type.replace(/_/g, ' ');
  const notificationDedupeKey = typeof dedupeKey === 'string' ? dedupeKey.trim() : '';
  if (notificationDedupeKey.length > 200) throw new Error('Notification deduplication key cannot exceed 200 characters.');
  const notificationData = {
    sender: senderId?._id || senderId || null,
    senderLabel: senderLabel || 'BDU Smart Store',
    type,
    title: notificationTitle,
    message,
    request: requestId || null,
    asset: assetId || null,
    transaction: transactionId || null,
    read: false,
    readAt: null,
    archivedAt: null,
    ...(notificationDedupeKey ? { dedupeKey: notificationDedupeKey } : {}),
  };
  const notifications = [];
  for (const recipient of recipients) {
    if (!notificationDedupeKey) {
      notifications.push(await Notification.create({ ...notificationData, recipient }));
      continue;
    }

    let created = false;
    try {
      const result = await Notification.updateOne(
        { recipient, dedupeKey: notificationDedupeKey },
        { $setOnInsert: { ...notificationData, recipient } },
        { upsert: true },
      );
      created = result.upsertedCount === 1;
    } catch (error) {
      if (error.code !== 11000) throw error;
    }
    const notification = await Notification.findOne({ recipient, dedupeKey: notificationDedupeKey });
    if (!notification) throw new Error('Unable to persist the workflow notification.');
    if (created) notifications.push(notification);
  }
  const payloads = notifications.map((notification) => ({
    ...notification.toObject(),
    createdAt: notification.createdAt?.toISOString() || new Date().toISOString(),
  }));
  if (io) payloads.forEach((payload) => io.to(`user:${payload.recipient}`).emit('notification:new', payload));
  return payloads;
};

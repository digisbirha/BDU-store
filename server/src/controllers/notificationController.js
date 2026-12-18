import Notification from '../models/Notification.js';

const notificationQuery = (req) => ({ recipient: req.user._id, archivedAt: null });

export const getNotifications = async (req, res, next) => {
  try {
    const page = Math.max(Number(req.query.page) || 1, 1);
    const limit = Math.min(Math.max(Number(req.query.limit) || 50, 1), 100);
    const filter = notificationQuery(req);
    if (req.query.read === 'true' || req.query.read === 'false') filter.read = req.query.read === 'true';
    if (req.query.type?.trim()) filter.type = req.query.type.trim();
    if (req.query.requestId?.trim()) filter.request = req.query.requestId.trim();
    if (req.query.search?.trim()) {
      const escaped = req.query.search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      filter.$or = [{ title: { $regex: escaped, $options: 'i' } }, { message: { $regex: escaped, $options: 'i' } }, { type: { $regex: escaped, $options: 'i' } }];
    }
    const [notifications, total] = await Promise.all([Notification.find(filter)
      .populate('sender', 'name role employeeId')
      .populate('request', 'requestCode requestTitle status')
      .populate('asset', 'assetTag status condition')
      .populate('transaction', 'transactionNumber documentNumber transactionType quantity')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(), Notification.countDocuments(filter)]);
    res.json({ success: true, data: notifications, pagination: { page, limit, total, pages: Math.ceil(total / limit) } });
  } catch (error) { next(error); }
};

export const getUnreadCount = async (req, res, next) => {
  try {
    const count = await Notification.countDocuments({ ...notificationQuery(req), read: false });
    res.json({ success: true, data: { count } });
  } catch (error) { next(error); }
};

export const markNotificationRead = async (req, res, next) => {
  try {
    const notification = await Notification.findOneAndUpdate(
      { _id: req.params.id, ...notificationQuery(req) },
      { $set: { read: true, readAt: new Date() } },
      { returnDocument: 'after' },
    ).lean();
    if (!notification) return res.status(404).json({ success: false, message: 'Notification not found.' });
    res.json({ success: true, data: notification });
  } catch (error) { next(error); }
};

export const markAllNotificationsRead = async (req, res, next) => {
  try {
    const result = await Notification.updateMany(
      { ...notificationQuery(req), read: false },
      { $set: { read: true, readAt: new Date() } },
    );
    res.json({ success: true, data: { updated: result.modifiedCount } });
  } catch (error) { next(error); }
};

export const archiveNotification = async (req, res, next) => {
  try {
    const notification = await Notification.findOneAndUpdate(
      { _id: req.params.id, ...notificationQuery(req) },
      { $set: { archivedAt: new Date(), read: true, readAt: new Date() } },
      { returnDocument: 'after' },
    ).lean();
    if (!notification) return res.status(404).json({ success: false, message: 'Notification not found.' });
    res.json({ success: true, data: notification });
  } catch (error) { next(error); }
};

export default { getNotifications, getUnreadCount, markNotificationRead, markAllNotificationsRead, archiveNotification };

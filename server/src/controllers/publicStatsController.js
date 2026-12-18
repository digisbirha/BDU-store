import Item from '../models/Item.js';
import MaterialRequest from '../models/MaterialRequest.js';
import StockTransaction from '../models/StockTransaction.js';
import User from '../models/User.js';
import { USER_STATUSES } from '../constants/statuses.js';

export const getPublicStats = async (_req, res, next) => {
  try {
    const [activeUsers, requests, catalogItems, transactions] = await Promise.all([
      User.countDocuments({ isActive: true, status: USER_STATUSES.ACTIVE }),
      MaterialRequest.countDocuments({ isActive: { $ne: false } }),
      Item.countDocuments({ isActive: { $ne: false } }),
      StockTransaction.countDocuments(),
    ]);

    res.set('Cache-Control', 'public, max-age=60');
    res.json({
      success: true,
      data: { activeUsers, requests, catalogItems, transactions },
    });
  } catch (error) {
    next(error);
  }
};

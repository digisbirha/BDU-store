import Inventory from '../models/Inventory.js';
import { notifyLowStock } from '../../socket.js';

export const scanLowStock = async () => {
  const items = await Inventory.find({ $expr: { $lte: ['$quantityOnHand', '$reorderLevel'] } }).populate('item').lean();

  items.forEach(notifyLowStock);
  return items;
};

export const scheduleLowStockAlerts = () => {
  const timer = setInterval(() => {
    scanLowStock().catch((error) => console.error('[BDU Smart Store] Low-stock scan failed:', error.message));
  }, 15 * 60 * 1000);
  timer.unref?.();
  return timer;
};

export default { scheduleLowStockAlerts };

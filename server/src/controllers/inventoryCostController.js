import mongoose from 'mongoose';
import AuditLog from '../models/AuditLog.js';
import Item from '../models/Item.js';

export const updateInventoryItemUnitCost = async (req, res) => {
  const { itemId } = req.params;
  const requestedCost = req.body?.unitCost;
  const reason = typeof req.body?.reason === 'string' ? req.body.reason.trim() : '';
  if (!mongoose.isValidObjectId(itemId)) return res.status(400).json({ success: false, message: 'A valid catalog item ID is required.' });
  if (requestedCost === '' || requestedCost === null || requestedCost === undefined) return res.status(400).json({ success: false, message: 'Enter a unit cost greater than zero.' });
  if (!reason || reason.length > 500) return res.status(400).json({ success: false, message: 'Provide a reason of 1 to 500 characters for the cost change.' });
  const unitCost = Number(requestedCost);
  if (!Number.isFinite(unitCost) || unitCost <= 0 || Number(unitCost.toFixed(2)) !== unitCost) return res.status(400).json({ success: false, message: 'Unit cost must be a positive amount with no more than two decimal places.' });

  try {
    const item = await Item.findById(itemId);
    if (!item || !item.isActive) return res.status(404).json({ success: false, message: 'Active catalog item not found.' });
    const previousCost = Number(item.unitCost || 0);
    if (previousCost === unitCost) return res.status(200).json({ success: true, data: { itemId: item._id, unitCost } });

    item.unitCost = unitCost;
    await item.save();
    await AuditLog.create({
      actor: req.user._id,
      actorRole: req.user.role,
      actorDepartment: req.user.department,
      action: 'inventory.unit_cost_updated',
      entity: 'Item',
      module: 'inventory',
      severity: 'warning',
      entityId: item._id,
      previousValue: { unitCost: previousCost },
      newValue: { unitCost },
      description: `Unit cost updated for catalog item ${item.code}: ${reason}`,
      ipAddress: req.ip,
    });
    return res.status(200).json({ success: true, data: { itemId: item._id, unitCost } });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message || 'Unable to update unit cost.' });
  }
};

export default updateInventoryItemUnitCost;
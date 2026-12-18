import express from 'express';
import Item from '../models/Item.js';
import '../models/Category.js';
import Inventory from '../models/Inventory.js';
import Asset from '../models/Asset.js';
import Location from '../models/Location.js';
import { protect, authorize, requireAnyPermission, requirePermission } from '../middleware/authMiddleware.js';
import { ROLES } from '../config/roles.js';
import { recordStockMovement } from '../controllers/transactionController.js';
import {
  approveInventoryAdjustment,
  authorizeInventoryAdjustment,
  createInventoryAdjustmentRequest,
  listInventoryAdjustmentRequests,
  verifyInventoryAdjustment,
} from '../controllers/inventoryAdjustmentController.js';
import { getSystemSetting } from '../services/systemSettingsService.js';
import updateInventoryItemUnitCost from '../controllers/inventoryCostController.js';

const router = express.Router();

router.use(protect);

/**
 * @desc    Fetch all inventory SKUs
 * @route   GET /api/inventory
 * @access  Private
 */
export const getInventory = async (req, res) => {
  try {
    const page = Math.max(Number(req.query.page) || 1, 1);
    const limit = Math.min(Math.max(Number(req.query.limit) || 25, 1), 100);
    const paged = Object.keys(req.query).length > 0;
    const catalogMode = req.query.includeCatalog === 'true';
    const catalogFixtureFilter = [
      { name: { $regex: /^(security-|debug-)/i } },
      { code: { $regex: /^(security-|debug-)/i } },
    ];
    const itemFilter = {
      isActive: true,
      ...(catalogMode ? { $nor: catalogFixtureFilter } : { materialType: 'consumable' }),
    };
    const search = req.query.search?.trim();
    if (search) itemFilter.$or = [{ name: { $regex: search, $options: 'i' } }, { code: { $regex: search, $options: 'i' } }];
    const sort = req.query.sort === 'code' ? { code: 1 } : { name: 1 };
    const [validItems, total] = await Promise.all([Item.find(itemFilter)
      .select('name code unit category materialType isActive description imageUrl unitCost')
      .populate('category', 'name')
      .sort(sort)
      .skip(paged ? (page - 1) * limit : 0)
      .limit(paged ? limit : 0)
      .lean(), Item.countDocuments(itemFilter)]);
    const inventory = await Inventory.find({ item: { $in: validItems.map((entry) => entry._id) } }).lean();
    const inventoryByItem = new Map(inventory.map((entry) => [entry.item.toString(), entry]));
    const availableAssets = catalogMode
      ? await Asset.aggregate([{ $match: { item: { $in: validItems.filter((item) => item.materialType === 'non_consumable').map((item) => item._id) }, status: 'available', isActive: true, assignedTo: null, request: null } }, { $group: { _id: '$item', count: { $sum: 1 } } }])
      : [];
    const availableAssetByItem = new Map(availableAssets.map((entry) => [entry._id.toString(), entry.count]));
    const items = validItems.map((item) => ({
      ...(inventoryByItem.get(item._id.toString()) || {
        quantityOnHand: 0,
        reorderLevel: 0,
        location: 'Not yet stocked',
        lastUpdated: null,
      }),
      item,
      ...(catalogMode && item.materialType === 'non_consumable' ? { quantityOnHand: availableAssetByItem.get(item._id.toString()) || 0, availableQuantity: availableAssetByItem.get(item._id.toString()) || 0, location: 'Main Store' } : {}),
    }));
    if (req.query.sort === 'recent') {
      items.sort((left, right) => {
        const leftTime = left.lastUpdated ? new Date(left.lastUpdated).getTime() : 0;
        const rightTime = right.lastUpdated ? new Date(right.lastUpdated).getTime() : 0;
        return rightTime - leftTime || left.item.name.localeCompare(right.item.name);
      });
    }
    res.status(200).json({ success: true, count: items.length, data: items, pagination: { page, limit, total, pages: Math.ceil(total / limit) } });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * @desc    Add new stock SKU or update reorder thresholds
 * @route   POST /api/inventory
 * @access  Private (Storekeeper, Admin)
 */
export const createInventoryItem = async (req, res) => {
  try {
    const inventorySettings = await getSystemSetting('inventory');
    const { itemId, name, code, category, unit, materialType, quantityOnHand, availableQuantity, reorderLevel, minReorderLevel, location, locationId } = req.body;
    let item = itemId ? await Item.findById(itemId) : null;
    if (itemId && !item) return res.status(404).json({ success: false, message: 'Catalog item not found.' });
    if (item && item.materialType !== 'consumable') return res.status(400).json({ success: false, message: 'Only consumable items can have quantity inventory records.' });
    if (!item && materialType !== 'consumable') return res.status(400).json({ success: false, message: 'materialType is required and must be consumable when creating inventory.' });
    const locationRecord = locationId ? await Location.findOne({ _id: locationId, isActive: true }).lean() : null;
    if (locationId && !locationRecord) return res.status(400).json({ success: false, message: 'The selected location is not active or does not exist.' });
    if (!item) item = await Item.create({ name, code, category, unit, materialType });

    const newItem = await Inventory.create({
      item: item._id,
      quantityOnHand: quantityOnHand ?? availableQuantity ?? 0,
      reorderLevel: reorderLevel ?? minReorderLevel ?? inventorySettings.reorderLevel,
      location: locationRecord?.name || location || 'Shelf Unassigned',
      locationRef: locationRecord?._id || null,
    });

    res.status(201).json({ success: true, data: newItem });
  } catch (error) {
    const status = error.name === 'ValidationError' || error.code === 11000 ? 400 : 500;
    res.status(status).json({ success: false, message: error.message });
  }
};

router.get('/', authorize(ROLES.REQUESTER, ROLES.HEAD, ROLES.CLERK, ROLES.STOREKEEPER, ROLES.PROPERTY_ADMIN, ROLES.ADMIN), requirePermission('inventory.view'), getInventory);
router.get('/adjustments', authorize(ROLES.HEAD, ROLES.PROPERTY_ADMIN, ROLES.STOREKEEPER, ROLES.CLERK), listInventoryAdjustmentRequests);
router.post('/adjust', authorize(ROLES.STOREKEEPER), requirePermission('inventory.update'), createInventoryAdjustmentRequest);
router.patch('/adjustments/:id/head-approval', authorize(ROLES.HEAD), requirePermission('request.approve'), approveInventoryAdjustment);
router.patch('/adjustments/:id/authorization', authorize(ROLES.PROPERTY_ADMIN), requirePermission('request.authorize'), authorizeInventoryAdjustment);
router.patch('/adjustments/:id/verification', authorize(ROLES.CLERK), requirePermission('request.verify'), verifyInventoryAdjustment);
router.post('/', authorize(ROLES.ADMIN, ROLES.STOREKEEPER), requireAnyPermission('inventory.manage', 'inventory.update'), createInventoryItem);
router.post('/receive', authorize(ROLES.ADMIN, ROLES.STOREKEEPER), requireAnyPermission('inventory.manage', 'inventory.update'), recordStockMovement);
router.post('/return', authorize(ROLES.ADMIN, ROLES.STOREKEEPER), requireAnyPermission('inventory.manage', 'inventory.update'), recordStockMovement);
router.patch('/:itemId/unit-cost', authorize(ROLES.ADMIN, ROLES.PROPERTY_ADMIN, ROLES.STOREKEEPER), requireAnyPermission('inventory.manage', 'inventory.update'), updateInventoryItemUnitCost);

export default router;

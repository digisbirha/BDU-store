import express from 'express';
import { protect, authorize, requirePermission } from '../middleware/authMiddleware.js';
import { ROLES } from '../config/roles.js';
import controller from '../controllers/masterDataController.js';
import bulkItemController from '../controllers/bulkItemController.js';

const router = express.Router();
router.use(protect, authorize(ROLES.ADMIN, ROLES.PROPERTY_ADMIN), (req, res, next) => {
	if (req.user.role === ROLES.PROPERTY_ADMIN) return next();
	return requirePermission('inventory.manage')(req, res, next);
});
router.get('/categories', controller.getCategories);
router.post('/categories', controller.createCategory);
router.patch('/categories/:id', controller.updateCategory);
router.delete('/categories/:id', controller.deleteCategory);
router.get('/items', controller.getItems);
router.post('/items/bulk', bulkItemController.bulkCreateItems);
router.post('/items', controller.createItem);
router.patch('/items/:id', controller.updateItem);
router.delete('/items/:id', controller.deleteItem);
router.get('/locations', controller.getLocations);
router.post('/locations', controller.createLocation);
router.patch('/locations/:id', controller.updateLocation);
router.patch('/locations/:id/status', controller.toggleLocation);
export default router;
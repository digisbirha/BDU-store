import express from 'express';
import {
  createBackupController,
  listBackupsController,
  getBackupDetailsController,
  verifyBackupController,
  deleteBackupController,
  restoreBackupController,
  getRestoreHistoryController,
} from '../controllers/backupController.js';
import { protect, authorize, requirePermission } from '../middleware/authMiddleware.js';
import { ROLES } from '../config/roles.js';

const router = express.Router();

// All backup operations require admin authentication
router.use(protect, authorize(ROLES.ADMIN), requirePermission('settings.manage'));

// Create a new backup
router.post('/', createBackupController);

// List all backups with optional filters
router.get('/', listBackupsController);

// Get details of a specific backup
router.get('/:backupId', getBackupDetailsController);

// Manually verify a backup
router.post('/:backupId/verify', verifyBackupController);

// Restore a backup (requires confirmation password)
router.post('/:backupId/restore', restoreBackupController);

// Get restore history for a backup
router.get('/:backupId/restore-history', getRestoreHistoryController);

// Delete a backup
router.delete('/:backupId', deleteBackupController);

export default router;

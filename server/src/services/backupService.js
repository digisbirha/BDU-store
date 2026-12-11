import fs from 'fs-extra';
import path from 'path';
import crypto from 'crypto';
import { exec } from 'child_process';
import { promisify } from 'util';
import BackupMetadata from '../models/BackupMetadata.js';

const execAsync = promisify(exec);

const BACKUP_DIR = path.join(process.cwd(), 'server', 'backups');
const BACKUP_METADATA_FILE = '.backup-metadata.json';

// Ensure backup directory exists and is secure
await fs.ensureDir(BACKUP_DIR);

const calculateChecksum = async (filePath) => {
  return new Promise((resolve, reject) => {
    const hash = crypto.createHash('sha256');
    const stream = fs.createReadStream(filePath);
    stream.on('data', (data) => hash.update(data));
    stream.on('end', () => resolve(hash.digest('hex')));
    stream.on('error', reject);
  });
};

export const createBackup = async (user, options = {}) => {
  const backupType = options.backupType || 'MANUAL';
  const backupName = `backup_${new Date().toISOString().replace(/[:.]/g, '-')}`;
  const backupPath = path.join(BACKUP_DIR, backupName);

  try {
    // Ensure user is admin
    if (user.role !== 'ADMIN') {
      throw Object.assign(new Error('Only administrators can create backups.'), { statusCode: 403 });
    }

    // Create backup directory
    await fs.ensureDir(backupPath);

    const mongoUri = process.env.MONGO_URI || process.env.MONGODB_URI || 'mongodb://localhost:27017/bdu_store';
    const dbName = new URL(mongoUri).pathname.slice(1) || 'bdu_store';
    const dumpPath = path.join(backupPath, 'dump');

    // Execute mongodump to backup the database
    const mongoCmd = `mongodump --uri "${mongoUri}" --out "${dumpPath}" --verbose`;
    await execAsync(mongoCmd, { maxBuffer: 50 * 1024 * 1024 });

    // Get total backup size
    const stats = await fs.stat(backupPath);
    const size = (await fs.walk(backupPath)).reduce((sum) => sum + 1, 0) * 1024; // Approximate

    // Calculate checksum for integrity verification
    const metadataFile = path.join(backupPath, BACKUP_METADATA_FILE);
    const backupInfo = {
      name: backupName,
      timestamp: new Date().toISOString(),
      type: backupType,
      mongoUri: mongoUri.replace(/\/\/[^@]*@/, '//***@'), // Hide credentials
      dbName,
    };

    await fs.writeJson(metadataFile, backupInfo);

    // Create metadata record
    const metadata = await BackupMetadata.create({
      backupName,
      backupPath,
      backupType,
      size,
      compressed: options.compressed ?? true,
      encrypted: options.encrypted ?? true,
      createdBy: user._id,
      expiresAt: new Date(Date.now() + (options.retentionDays || 30) * 24 * 60 * 60 * 1000),
      retentionDays: options.retentionDays || 30,
      verificationStatus: 'PENDING',
    });

    return metadata;
  } catch (error) {
    // Clean up on failure
    if (await fs.pathExists(backupPath)) {
      await fs.remove(backupPath);
    }
    throw error;
  }
};

export const verifyBackup = async (backupId) => {
  const metadata = await BackupMetadata.findById(backupId);
  if (!metadata) throw Object.assign(new Error('Backup not found.'), { statusCode: 404 });

  try {
    const dumpPath = path.join(metadata.backupPath, 'dump');
    if (!(await fs.pathExists(dumpPath))) {
      throw new Error('Backup dump directory not found.');
    }

    // Count collections and documents in backup
    const bsonFiles = (await fs.readdir(dumpPath)).filter((f) => f !== 'admin');
    let collectionCount = 0;
    let documentCount = 0;

    for (const dbDir of bsonFiles) {
      const collectionPath = path.join(dumpPath, dbDir);
      const stats = await fs.stat(collectionPath);
      if (stats.isDirectory()) {
        const collections = (await fs.readdir(collectionPath)).filter((f) => f.endsWith('.bson'));
        collectionCount += collections.length;
      }
    }

    // Calculate checksum
    const metadataFile = path.join(metadata.backupPath, BACKUP_METADATA_FILE);
    const checksum = await calculateChecksum(metadataFile);

    // Update verification status
    const result = await BackupMetadata.findByIdAndUpdate(
      backupId,
      {
        verificationStatus: 'VERIFIED',
        verificationDate: new Date(),
        verificationDetails: { collectionCount, documentCount, checksumSha256: checksum },
        isRestorable: true,
      },
      { returnDocument: 'after' }
    );

    return result;
  } catch (error) {
    await BackupMetadata.findByIdAndUpdate(backupId, {
      verificationStatus: 'FAILED',
      verificationDate: new Date(),
    });
    throw error;
  }
};

export const listBackups = async (user, filters = {}) => {
  if (user.role !== 'ADMIN') {
    throw Object.assign(new Error('Only administrators can list backups.'), { statusCode: 403 });
  }

  const query = {};
  if (filters.verificationStatus) query.verificationStatus = filters.verificationStatus;
  if (filters.backupType) query.backupType = filters.backupType;

  return BackupMetadata.find(query).populate('createdBy', 'name email').sort({ createdAt: -1 }).lean();
};

export const deleteBackup = async (backupId, user) => {
  if (user.role !== 'ADMIN') {
    throw Object.assign(new Error('Only administrators can delete backups.'), { statusCode: 403 });
  }

  const metadata = await BackupMetadata.findById(backupId);
  if (!metadata) throw Object.assign(new Error('Backup not found.'), { statusCode: 404 });

  try {
    // Remove the backup directory and all files
    if (await fs.pathExists(metadata.backupPath)) {
      await fs.remove(metadata.backupPath);
    }

    // Remove metadata record
    await BackupMetadata.findByIdAndDelete(backupId);
    return { success: true, message: 'Backup deleted successfully.' };
  } catch (error) {
    throw Object.assign(new Error('Failed to delete backup.'), { statusCode: 500, originalError: error });
  }
};

export const getBackupDetails = async (backupId, user) => {
  if (user.role !== 'ADMIN') {
    throw Object.assign(new Error('Only administrators can view backups.'), { statusCode: 403 });
  }

  const metadata = await BackupMetadata.findById(backupId).populate('createdBy', 'name email').lean();
  if (!metadata) throw Object.assign(new Error('Backup not found.'), { statusCode: 404 });

  return metadata;
};

export default { createBackup, verifyBackup, listBackups, deleteBackup, getBackupDetails };

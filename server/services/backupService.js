import fs from 'node:fs';
import path from 'node:path';
import mongoose from 'mongoose';
import env from '../config/env.js';
import Backup from '../models/Backup.js';
import SystemSettings from '../models/SystemSettings.js';
import { uploadJson, deleteAsset } from './uploadService.js';
import { acquireLock, releaseLock } from '../utils/lock.js';
import logger from '../utils/logger.js';

const BACKUP_LOCK = 'backup:run';

export const runBackup = async ({ triggeredBy = 'manual', triggeredByUserId = null } = {}) => {
  const lock = await acquireLock(BACKUP_LOCK, 3600);
  if (!lock) {
    logger.warn('Backup already running');
    return { success: false, reason: 'locked' };
  }

  const startedAt = new Date();
  const backup = await Backup.create({
    status: 'running',
    storage: env.BACKUP_STORAGE,
    startedAt,
    triggeredBy,
    triggeredByUserId,
  });

  try {
    // 1. Export all collections to a JSON object
    const collections = await mongoose.connection.db.listCollections().toArray();
    const backupData = {};

    for (const col of collections) {
      if (col.name === 'auditlogs') continue;
      const docs = await mongoose.connection.db.collection(col.name).find({}).toArray();
      backupData[col.name] = docs;
    }

    // 2. Format pretty JSON
    const jsonString = JSON.stringify(backupData, null, 2);
    const buffer = Buffer.from(jsonString, 'utf-8');
    const stat = { size: buffer.length };

    let location = '';

    // 3. Save to local or Cloudinary
    if (env.BACKUP_STORAGE === 'cloudinary') {
      const result = await uploadJson(buffer, {
        folder: 'backups',
        publicId: `backup-${Date.now()}.json`,
      });
      location = result.secure_url;
    } else {
      // Local save
      const dir = path.resolve(env.BACKUP_LOCAL_DIR);
      if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
      const filePath = path.join(dir, `backup-${Date.now()}.json`);
      fs.writeFileSync(filePath, jsonString);
      location = filePath;
    }

    // 4. Update Backup Record
    const finishedAt = new Date();
    backup.status = 'success';
    backup.sizeBytes = stat.size;
    backup.location = location;
    backup.finishedAt = finishedAt;
    backup.durationMs = finishedAt - startedAt;
    await backup.save();

    // 5. Handle Retention Cleanup
    const settings = await SystemSettings.findOne();
    if (settings && settings.backupRetentionDays > 0) {
      const cutoffDate = new Date();
      cutoffDate.setDate(cutoffDate.getDate() - settings.backupRetentionDays);

      const oldBackups = await Backup.find({
        createdAt: { $lt: cutoffDate },
        status: 'success',
        _id: { $ne: backup._id }
      });

      for (const old of oldBackups) {
        if (old.location.includes('cloudinary')) {
          // Extract public_id from URL for deletion
          const parts = old.location.split('/');
          const filename = parts.pop();
          const folder = parts.pop();
          const publicId = `${folder}/${filename}`;
          await deleteAsset(publicId, 'raw').catch(() => {});
        }
        old.status = 'deleted';
        old.deletedAt = new Date();
        await old.save();
      }
      logger.info({ count: oldBackups.length }, 'Old backups cleaned up');
    }

    logger.info({ backupId: backup._id, sizeBytes: stat.size }, 'Backup completed');
    return { success: true, backup };
  } catch (err) {
    backup.status = 'failed';
    backup.error = err.message;
    backup.finishedAt = new Date();
    backup.durationMs = backup.finishedAt - startedAt;
    await backup.save();
    logger.error({ err }, 'Backup failed');
    return { success: false, error: err.message, backup };
  } finally {
    await releaseLock(lock);
  }
};

export const uploadBackupFile = async (buffer, fileName) =>
  uploadJson(buffer, { folder: 'backups', publicId: fileName });

export default { runBackup, uploadBackupFile };
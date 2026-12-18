import Backup from '../../models/Backup.js';
import asyncHandler from '../../utils/asyncHandler.js';
import { success } from '../../utils/apiResponse.js';
import { runBackup, uploadBackupFile } from '../../services/backupService.js';
import ApiError from '../../utils/apiError.js';
import { getBrand } from '../../config/brand.js';
import emailService from '../../services/emailService.js';
import { dispatch } from '../../utils/dispatcher.js';
import fs from 'node:fs/promises';

export const listBackups = asyncHandler(async (req, res) => {
  const backups = await Backup.find({ status: { $ne: 'deleted' } }).sort({ createdAt: -1 }).lean();
  return success(res, backups);
});

export const triggerBackup = asyncHandler(async (req, res) => {
  const result = await runBackup({ triggeredBy: 'manual', triggeredByUserId: req.user.id });
  if (!result.success) throw new ApiError(500, result.reason || 'Backup failed');
  return success(res, result.backup, 'Backup completed');
});

export const uploadBackup = asyncHandler(async (req, res) => {
  if (!req.file) throw ApiError.badRequest('No backup file uploaded');
  
  const result = await uploadBackupFile(req.file.buffer, `upload-${Date.now()}.json`);
  
  const backup = await Backup.create({
    status: 'success',
    storage: 'cloudinary',
    location: result.secure_url,
    startedAt: new Date(),
    finishedAt: new Date(),
    triggeredBy: 'upload',
    triggeredByUserId: req.user.id,
  });

  return success(res, backup, 'Backup uploaded');
});

export const downloadBackup = asyncHandler(async (req, res) => {
  const backup = await Backup.findById(req.params.id);
  if (!backup || backup.status !== 'success') throw ApiError.notFound('Backup not found');

  let buffer;
  if (backup.storage === 'local') {
    buffer = await fs.readFile(backup.location);
  } else {
    const response = await fetch(backup.location);
    if (!response.ok) throw new ApiError(502, 'Unable to retrieve backup file');
    buffer = Buffer.from(await response.arrayBuffer());
  }

  res.set({
    'Content-Type': 'application/json',
    'Content-Disposition': `attachment; filename="backup-${backup._id}.json"`,
    'Content-Length': buffer.length,
  });
  return res.send(buffer);
});

export const emailBackup = asyncHandler(async (req, res) => {
  const backup = await Backup.findById(req.params.id);
  if (!backup || backup.status !== 'success') throw ApiError.notFound('Backup not found');
  if (backup.storage !== 'cloudinary') {
    throw ApiError.badRequest('Email links are only available for Cloudinary backups');
  }

  const email = typeof req.body.email === 'string' ? req.body.email.trim() : '';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw ApiError.badRequest('A valid recipient email is required');
  }

  dispatch(
    async () => {
      const brand = await getBrand();
      await emailService.backupCompleted({
        to: email,
        brand,
        status: 'ready to download',
        sizeFormatted: `${(backup.sizeBytes / 1024 / 1024).toFixed(2)} MB`,
        durationMs: backup.durationMs,
        location: backup.location,
      });
    },
    { occasion: 'backupCompletedEmail', backupId: String(backup._id), email },
  );

  return success(res, { email }, 'Backup download link email queued');
});

export const deleteBackup = asyncHandler(async (req, res) => {
  const backup = await Backup.findById(req.params.id);
  if (!backup) throw ApiError.notFound('Backup not found');
  
  backup.status = 'deleted';
  backup.deletedAt = new Date();
  backup.deletedBy = req.user.id;
  await backup.save();
  
  return success(res, backup, 'Backup marked as deleted');
});

export default { listBackups, triggerBackup, uploadBackup, downloadBackup, emailBackup, deleteBackup };
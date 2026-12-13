import cron from 'node-cron';
import { getSettingsConfig } from '../config/adminConfig.js';
import { getBrand } from '../config/brand.js';
import { runBackup } from '../services/backupService.js';
import { dispatch } from '../utils/dispatcher.js';
import emailService from '../services/emailService.js';
import { formatFileSize } from '../utils/fileSize.js';
import Backup from '../models/Backup.js';
import logger from '../utils/logger.js';

const CRON = '0 * * * *'; 

const run = async () => {
  const settings = await getSettingsConfig();
  if (!settings.backupEnabled) return;

  const now = new Date();
  
  const nairobiTime = new Date(now.toLocaleString('en-US', { timeZone: 'Africa/Nairobi' }));
  const currentHour = nairobiTime.getHours();
  const currentDayOfWeek = nairobiTime.getDay(); // 0 = Sunday
  const currentDayOfMonth = nairobiTime.getDate();


  if (currentHour !== 2) return;

 
  const startOfDay = new Date(nairobiTime);
  startOfDay.setHours(0, 0, 0, 0);
  
  const existingBackup = await Backup.findOne({
    status: 'success',
    createdAt: { $gte: startOfDay }
  });

  if (existingBackup) return; 

  let shouldRun = false;

  if (settings.backupFrequency === 'daily') {
    shouldRun = true;
  } else if (settings.backupFrequency === 'weekly' && currentDayOfWeek === 0) {
    shouldRun = true;
  } else if (settings.backupFrequency === 'monthly' && currentDayOfMonth === 1) {
    shouldRun = true;
  }

  if (!shouldRun) return;

  logger.info({ frequency: settings.backupFrequency }, 'backupRunner: Starting scheduled backup');
  const result = await runBackup({ triggeredBy: 'scheduler' });

  if (settings.backupEmailOnComplete && settings.backupEmailRecipients?.length > 0) {
    const brand = await getBrand();
    const backup = result.backup;

    for (const recipient of settings.backupEmailRecipients) {
      dispatch(
        () =>
          emailService.backupCompleted({
            to: recipient,
            brand,
            status: backup?.status || 'unknown',
            sizeFormatted: formatFileSize(backup?.sizeBytes || 0),
            durationMs: backup?.durationMs || 0,
            location: backup?.location || '',
            error: backup?.error || '',
          }),
        { occasion: 'backupCompleted', backupId: String(backup?._id || '') },
      );
    }
  }
};

export const backupRunnerScheduler = {
  name: 'backupRunner',
  schedule: CRON,
  register: () => cron.schedule(CRON, run, { timezone: 'Africa/Nairobi' }),
  run,
};

export default backupRunnerScheduler;
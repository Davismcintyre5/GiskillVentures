import cron from 'node-cron';
import { getSettingsConfig } from '../config/adminConfig.js';
import { getBrand } from '../config/brand.js';
import { runBackup } from '../services/backupService.js';
import { dispatch } from '../utils/dispatcher.js';
import emailService from '../services/emailService.js';
import { formatFileSize } from '../utils/fileSize.js';
import logger from '../utils/logger.js';

const CRON = '0 2 * * *';
const NAIROBI_DATE_FORMATTER = new Intl.DateTimeFormat('en-US', {
  timeZone: 'Africa/Nairobi',
  weekday: 'short',
  day: 'numeric',
});

const isBackupDue = (frequency, date = new Date()) => {
  const parts = Object.fromEntries(
    NAIROBI_DATE_FORMATTER.formatToParts(date).map(({ type, value }) => [type, value]),
  );
  if (frequency === 'weekly') return parts.weekday === 'Sun';
  if (frequency === 'monthly') return Number(parts.day) === 1;
  return true;
};

const run = async () => {
  const settings = await getSettingsConfig();
  if (!settings.backupEnabled) {
    logger.debug('backupRunner: disabled');
    return;
  }

  if (!isBackupDue(settings.backupFrequency)) {
    logger.debug({ frequency: settings.backupFrequency }, 'backupRunner: not due');
    return;
  }

  const result = await runBackup({ triggeredBy: 'scheduler' });

  if (!settings.backupEmailOnComplete || !settings.backupEmailRecipients?.length) {
    logger.info({ success: result.success }, 'backupRunner: done');
    return;
  }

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

  logger.info({ success: result.success }, 'backupRunner: done');
};

export const backupRunnerScheduler = {
  name: 'backupRunner',
  schedule: CRON,
  register: () => cron.schedule(CRON, run, { timezone: 'Africa/Nairobi' }),
  run,
};

export default backupRunnerScheduler;
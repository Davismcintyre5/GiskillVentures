import cron from 'node-cron';
import { getSettingsConfig } from '../config/adminConfig.js';
import User from '../models/User.js';
import { createMany } from '../services/notificationService.js';
import logger from '../utils/logger.js';

const CRON = '*/30 * * * *';

const run = async () => {
  const settings = await getSettingsConfig();
  const m = settings.maintenance || {};

  const surfaces = [];
  if (m.web === 'on') surfaces.push({ key: 'web', label: 'Public website' });
  if (m.staff === 'on') surfaces.push({ key: 'staff', label: 'Staff & teacher portals' });
  if (m.trainee === 'on') surfaces.push({ key: 'trainee', label: 'Trainee portal' });

  if (surfaces.length === 0) return;

  const now = Date.now();
  const updatedAt = m.updatedAt ? new Date(m.updatedAt).getTime() : 0;
  const elapsedHours = (now - updatedAt) / (60 * 60 * 1000);

  if (elapsedHours < (settings.maintenanceAlertThresholdHours || 2)) return;

  const admins = await User.find({ role: 'super_admin', isActive: true }).select('_id').lean();
  const title = 'Maintenance still active';
  const message = `${surfaces.map((s) => s.label).join(', ')} ${surfaces.length === 1 ? 'has' : 'have'} been in maintenance for ${Math.round(elapsedHours)}h.`;

  await createMany(
    admins.map((a) => a._id),
    { type: 'maintenance_watchdog', title, message, data: { surfaces: surfaces.map((s) => s.key) } },
  );

  logger.warn({ surfaces: surfaces.map((s) => s.key), elapsedHours }, 'maintenanceWatchdog: alert sent');
};

export const maintenanceWatchdogScheduler = {
  name: 'maintenanceWatchdog',
  schedule: CRON,
  register: () => cron.schedule(CRON, run, { timezone: 'Africa/Nairobi' }),
  run,
};

export default maintenanceWatchdogScheduler;
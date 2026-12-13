import logger from '../utils/logger.js';
import paymentsOverdueScheduler from './paymentsOverdue.js';
import liveSessionRemindersScheduler from './liveSessionReminders.js';
import certificateGenerationScheduler from './certificateGeneration.js';
import backupRunnerScheduler from './backupRunner.js';
import maintenanceWatchdogScheduler from './maintenanceWatchdog.js';

const schedulers = [
  paymentsOverdueScheduler,
  liveSessionRemindersScheduler,
  certificateGenerationScheduler,
  backupRunnerScheduler,
  maintenanceWatchdogScheduler,
];

export const registerSchedulers = () => {
  for (const s of schedulers) {
    try {
      s.register();
      logger.info({ name: s.name, schedule: s.schedule }, 'Scheduler registered');
    } catch (err) {
      logger.error({ err, name: s.name }, 'Scheduler registration failed');
    }
  }
};

export const listSchedulers = () =>
  schedulers.map((s) => ({ name: s.name, schedule: s.schedule }));

export default registerSchedulers;
import logger from '../utils/logger.js';

const schedulers = [];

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

export const listSchedulers = () => schedulers.map((s) => ({ name: s.name, schedule: s.schedule }));

export default registerSchedulers;
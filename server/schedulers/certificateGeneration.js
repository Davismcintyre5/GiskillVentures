import cron from 'node-cron';
import Enrollment from '../models/Enrollment.js';
import Certificate from '../models/Certificate.js';
import { getSettingsConfig } from '../config/adminConfig.js';
import { ENROLLMENT_STATUS } from '../utils/constants.js';
import logger from '../utils/logger.js';

const CRON = '0 * * * *';

const run = async () => {
  const settings = await getSettingsConfig();
  if (!settings.certificateAutoIssue) {
    logger.debug('certificateGeneration: disabled');
    return;
  }

  const completed = await Enrollment.find({ status: ENROLLMENT_STATUS.COMPLETED })
    .populate('trainee', 'name email')
    .populate('course', 'title')
    .lean();

  let eligible = 0;

  for (const e of completed) {
    const existing = await Certificate.exists({ trainee: e.trainee?._id, course: e.course?._id });
    if (existing) continue;
    if (!e.trainee?.email || !e.course) continue;

    eligible += 1;
  }

  logger.info({ eligible }, 'certificateGeneration: done');
};

export const certificateGenerationScheduler = {
  name: 'certificateGeneration',
  schedule: CRON,
  register: () => cron.schedule(CRON, run, { timezone: 'Africa/Nairobi' }),
  run,
};

export default certificateGenerationScheduler;
import cron from 'node-cron';
import Enrollment from '../models/Enrollment.js';
import Payment from '../models/Payment.js';
import { getBrand } from '../config/brand.js';
import { dispatch } from '../utils/dispatcher.js';
import emailService from '../services/emailService.js';
import { formatMoney } from '../utils/money.js';
import { formatInTZ, isPast } from '../utils/date.js';
import { PAYMENT_STATUS, ENROLLMENT_STATUS } from '../utils/constants.js';
import logger from '../utils/logger.js';

const CRON = '0 7 * * *';

const run = async () => {
  logger.info('paymentsOverdue: starting');

  const enrollments = await Enrollment.find({ status: ENROLLMENT_STATUS.ACTIVE })
    .populate('trainee', 'name email phone')
    .populate('course', 'title feeCents')
    .lean();

  const brand = await getBrand();
  let sent = 0;

  for (const e of enrollments) {
    if (!e.trainee?.email || !e.course) continue;

    const paidAgg = await Payment.aggregate([
      {
        $match: {
          trainee: e.trainee._id,
          course: e.course._id,
          status: PAYMENT_STATUS.COMPLETED,
        },
      },
      { $group: { _id: null, total: { $sum: '$amountCents' } } },
    ]);
    const paidCents = paidAgg[0]?.total || 0;
    const balanceCents = Math.max(0, e.feeAtEnrollmentCents - paidCents);

    if (balanceCents <= 0) continue;

    const dueDate = e.enrolledAt ? new Date(e.enrolledAt.getTime() + 14 * 86400000) : null;
    if (!dueDate || !isPast(dueDate)) continue;

    dispatch(
      () =>
        emailService.paymentOverdue({
          to: e.trainee.email,
          brand,
          name: e.trainee.name,
          balanceFormatted: formatMoney(balanceCents, brand.currency),
          dueDateFormatted: formatInTZ(dueDate),
        }),
      { occasion: 'paymentOverdue', enrollmentId: String(e._id) },
    );
    sent += 1;
  }

  logger.info({ sent }, 'paymentsOverdue: done');
};

export const paymentsOverdueScheduler = {
  name: 'paymentsOverdue',
  schedule: CRON,
  register: () => cron.schedule(CRON, run, { timezone: 'Africa/Nairobi' }),
  run,
};

export default paymentsOverdueScheduler;
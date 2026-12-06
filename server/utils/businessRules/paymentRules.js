import { PAYMENT_STATUS } from '../constants.js';

export const canVoidPayment = ({ payment, actorRole }) => {
  if (!payment) return { ok: false, reason: 'Payment not found' };
  if (payment.status === PAYMENT_STATUS.VOIDED) {
    return { ok: false, reason: 'Payment already voided' };
  }
  if (!['super_admin', 'admin', 'accountant'].includes(actorRole)) {
    return { ok: false, reason: 'Insufficient permissions' };
  }
  return { ok: true };
};

export const canRecordPayment = ({ enrollment, amountCents }) => {
  if (!enrollment) return { ok: false, reason: 'Enrollment not found' };
  if (!Number.isInteger(amountCents) || amountCents <= 0) {
    return { ok: false, reason: 'Invalid amount' };
  }
  return { ok: true };
};

export const computeBalance = ({ totalCents, paidCents }) => {
  const total = Number(totalCents) || 0;
  const paid = Number(paidCents) || 0;
  return Math.max(0, total - paid);
};
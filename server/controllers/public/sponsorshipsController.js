import { randomBytes } from 'node:crypto';
import mongoose from 'mongoose';
import Sponsorship from '../../models/Sponsorship.js';
import School from '../../models/School.js';
import PaymentMethod from '../../models/PaymentMethod.js';
import ApiError from '../../utils/apiError.js';
import asyncHandler from '../../utils/asyncHandler.js';
import { success, created } from '../../utils/apiResponse.js';
import { PHONE_REGEX } from '../../utils/constants.js';
import { normalizeKenyanPhone } from '../../utils/phone.js';
import mpesaService from '../../services/mpesaService.js';
import paystackService from '../../services/paystackService.js';
import env from '../../config/env.js';
import { getBrand } from '../../config/brand.js';
import emailService from '../../services/emailService.js';
import { dispatch } from '../../utils/dispatcher.js';
import { formatMoney } from '../../utils/money.js';

const isKenya = (country) =>
  ['ke', 'kenya', 'republic of kenya'].includes(String(country || '').trim().toLowerCase());

const publicView = (item) => ({
  _id: item._id,
  reference: item.reference,
  packageTitle: item.packageTitle,
  donor: item.donor,
  notes: item.notes || '',
  amountCents: item.amountCents,
  currency: item.currency,
  paymentProvider: item.paymentProvider,
  status: item.status,
  receipt: item.receipt,
  paidAt: item.paidAt,
  createdAt: item.createdAt,
});

const dispatchSponsorshipPaidEmails = (sponsorship) => {
  dispatch(async () => {
    const brand = await getBrand();
    const amountFormatted = formatMoney(sponsorship.amountCents, sponsorship.currency);
    await Promise.all([
      emailService.sponsorshipPaymentReceived({
        to: sponsorship.donor.email,
        brand,
        name: sponsorship.donor.name,
        packageTitle: sponsorship.packageTitle,
        reference: sponsorship.reference,
        amountFormatted,
        receipt: sponsorship.receipt,
      }),
      emailService.adminSponsorshipPaymentReceived({
        brand,
        name: sponsorship.donor.name,
        email: sponsorship.donor.email,
        phone: sponsorship.donor.phone,
        country: sponsorship.donor.country,
        packageTitle: sponsorship.packageTitle,
        reference: sponsorship.reference,
        amountFormatted,
        paymentProvider: sponsorship.paymentProvider,
        receipt: sponsorship.receipt,
        notes: sponsorship.notes || '',
        adminUrl: `${env.APP_URL.replace(/\/+$/, '')}/school/sponsorships`,
      }),
    ]);
  }, {
    occasion: 'sponsorshipPaymentReceived',
    sponsorshipId: String(sponsorship._id),
  });
};

const dispatchSponsorshipSubmittedEmails = (sponsorship) => {
  dispatch(async () => {
    const brand = await getBrand();
    const amountFormatted = formatMoney(sponsorship.amountCents, sponsorship.currency);
    const details = {
      brand,
      name: sponsorship.donor.name,
      email: sponsorship.donor.email,
      phone: sponsorship.donor.phone,
      country: sponsorship.donor.country,
      packageTitle: sponsorship.packageTitle,
      reference: sponsorship.reference,
      amountFormatted,
      paymentProvider: sponsorship.paymentProvider,
      notes: sponsorship.notes || '',
      adminUrl: `${env.APP_URL.replace(/\/+$/, '')}/school/sponsorships`,
    };
    await Promise.all([
      emailService.sponsorshipSubmitted({
        to: sponsorship.donor.email,
        brand,
        name: sponsorship.donor.name,
        packageTitle: sponsorship.packageTitle,
        reference: sponsorship.reference,
        amountFormatted,
        paymentProvider: sponsorship.paymentProvider,
      }),
      emailService.adminSponsorshipSubmitted(details),
    ]);
  }, {
    occasion: 'sponsorshipSubmitted',
    sponsorshipId: String(sponsorship._id),
  });
};

export const createPublicSponsorship = asyncHandler(async (req, res) => {
  const {
    packageId,
    name,
    email,
    phone = '',
    country,
    amountCents,
    paymentMethod,
    notes = '',
  } = req.body;

  const school = await School.findOne();
  if (!school) throw ApiError.serviceUnavailable('Sponsorships are not available');

  const sponsorPackage = school.sponsorPackages.find(
    (item) => String(item._id) === String(packageId),
  );
  if (!sponsorPackage) throw ApiError.notFound('Sponsorship package not found');

  const normalizedAmount = Number(amountCents);
  if (!Number.isInteger(normalizedAmount) || normalizedAmount < 1) {
    throw ApiError.badRequest('Enter a valid sponsorship amount');
  }
  if (sponsorPackage.minimumContribution) {
    if (normalizedAmount < sponsorPackage.amountCents) {
      throw ApiError.badRequest('Contribution is below the package minimum');
    }
  }

  const normalizedCountry = String(country || '').trim();
  const kenya = isKenya(normalizedCountry);
  const selectedMethod = String(paymentMethod || '').trim();
  const provider = kenya
    ? (selectedMethod === 'bank' ? 'bank' : 'mpesa')
    : 'paystack';

  const requiredCode = provider === 'mpesa'
    ? 'mpesa_stk'
    : provider === 'paystack'
      ? 'paystack'
      : 'bank';
  const method = await PaymentMethod.findOne({
    code: requiredCode,
    isActive: true,
    archivedAt: null,
  }).lean();
  if (!method) throw ApiError.serviceUnavailable(`${method?.name || requiredCode} is not enabled`);

  const reference = `SPONSOR-${randomBytes(10).toString('hex').toUpperCase()}`;
  const sponsorship = await Sponsorship.create({
    reference,
    packageTitle: sponsorPackage.title,
    packageId: String(sponsorPackage._id),
    donor: {
      name: String(name).trim(),
      email: String(email).trim().toLowerCase(),
      phone: String(phone).trim(),
      country: normalizedCountry,
    },
    notes: String(notes).trim(),
    amountCents: normalizedAmount,
    currency: provider === 'mpesa' ? 'KES' : 'KES',
    paymentProvider: provider,
    status: provider === 'bank' ? 'pending_manual' : 'pending',
  });
  dispatchSponsorshipSubmittedEmails(sponsorship);

  if (provider === 'mpesa') {
    const normalizedPhone = normalizeKenyanPhone(phone);
    if (!PHONE_REGEX.test(normalizedPhone)) {
      throw ApiError.badRequest('Enter a valid Kenyan M-Pesa phone number');
    }
    sponsorship.donor.phone = normalizedPhone;
    const result = await mpesaService.stkPush({
      phone: normalizedPhone,
      amountCents: normalizedAmount,
      accountReference: reference,
      description: `Scholarship ${sponsorPackage.title}`,
    });
    if (!result.success || !result.data?.CheckoutRequestID) {
      sponsorship.status = 'failed';
      sponsorship.failureMessage = typeof result.error === 'string'
        ? result.error
        : result.error?.errorMessage || 'M-Pesa payment request failed';
      await sponsorship.save();
      throw ApiError.serviceUnavailable(sponsorship.failureMessage);
    }
    sponsorship.checkoutRequestId = result.data.CheckoutRequestID;
    await sponsorship.save();
    return created(res, {
      sponsorship: publicView(sponsorship),
      paymentProvider: 'mpesa',
      checkoutRequestId: sponsorship.checkoutRequestId,
      paymentPhone: normalizedPhone,
    }, 'M-Pesa payment prompt sent');
  }

  if (provider === 'paystack') {
    const currency = 'USD';
    const exchangeRate = Number(school.serviceExchangeRateUsdToKes || 0);
    if (!exchangeRate || exchangeRate <= 0) {
      throw ApiError.serviceUnavailable('The USD exchange rate has not been configured');
    }
    const usdMinor = Math.max(100, Math.round((normalizedAmount / 100 / exchangeRate) * 100));
    sponsorship.amountCents = usdMinor;
    sponsorship.currency = currency;
    sponsorship.paystackReference = reference;
    const checkout = await paystackService.initializeTransaction({
      email: String(email).trim().toLowerCase(),
      amountMinor: usdMinor,
      reference,
      metadata: {
        sponsorshipId: String(sponsorship._id),
        sponsorshipReference: reference,
        packageTitle: sponsorPackage.title,
      },
    });
    sponsorship.paystackReference = checkout.reference || reference;
    await sponsorship.save();
    return created(res, {
      sponsorship: publicView(sponsorship),
      paymentProvider: 'paystack',
      authorizationUrl: checkout.authorization_url,
    }, 'Paystack checkout created');
  }

  await sponsorship.save();
  const source = method.config || {};
  return created(res, {
    sponsorship: publicView(sponsorship),
    paymentProvider: 'bank',
    bankInstructions: {
      bankName: source.bankName || '',
      accountName: source.accountName || '',
      accountNumber: source.accountNumber || '',
      branch: source.branch || '',
      swiftCode: source.swiftCode || '',
    },
  }, 'Bank transfer instructions created');
});

export const getPublicSponsorshipStatus = asyncHandler(async (req, res) => {
  const reference = String(req.query.reference || '').trim().toUpperCase();
  const email = String(req.query.email || '').trim().toLowerCase();
  let sponsorship = await Sponsorship.findOne({
    reference,
    'donor.email': email,
  });
  if (!sponsorship) throw ApiError.notFound('Sponsorship not found');

  if (sponsorship.status !== 'paid') {
    if (sponsorship.paymentProvider === 'mpesa' && sponsorship.checkoutRequestId) {
      const result = await mpesaService.queryStatus(sponsorship.checkoutRequestId);
      if (result.success && Number(result.data?.ResultCode) === 0) {
        sponsorship.status = 'paid';
        sponsorship.paidAt = new Date();
        sponsorship.failureMessage = '';
        await sponsorship.save();
        dispatchSponsorshipPaidEmails(sponsorship);
      }
    }

    if (sponsorship.paymentProvider === 'paystack' && sponsorship.paystackReference) {
      try {
        const transaction = await paystackService.verifyTransaction(sponsorship.paystackReference);
        if (
          transaction?.status === 'success'
          && Number(transaction.amount) === Number(sponsorship.amountCents)
        ) {
          sponsorship.status = 'paid';
          sponsorship.receipt = String(transaction.reference || sponsorship.paystackReference);
          sponsorship.paidAt = new Date();
          sponsorship.failureMessage = '';
          await sponsorship.save();
          dispatchSponsorshipPaidEmails(sponsorship);
        }
      } catch {
        // Leave the payment pending if Paystack is temporarily unavailable.
      }
    }
  }

  return success(res, publicView(sponsorship), 'OK');
});

export const settlePaystackSponsorship = async (data) => {
  const reference = String(data?.reference || '').trim();
  if (!reference) return false;
  const sponsorship = await Sponsorship.findOne({
    $or: [{ paystackReference: reference }, { reference }],
  });
  if (!sponsorship || sponsorship.paymentProvider !== 'paystack') return false;
  if (sponsorship.status === 'paid') return true;
  const amountMinor = Number(data.amount);
  if (!Number.isFinite(amountMinor) || amountMinor !== sponsorship.amountCents) return false;
  sponsorship.status = 'paid';
  sponsorship.receipt = String(data.reference || '');
  sponsorship.paidAt = new Date();
  sponsorship.failureMessage = '';
  await sponsorship.save();
  dispatch(async () => {
    const brand = await getBrand();
    const amountFormatted = formatMoney(sponsorship.amountCents, sponsorship.currency);
    await Promise.all([
      emailService.sponsorshipPaymentReceived({
        to: sponsorship.donor.email,
        brand,
        name: sponsorship.donor.name,
        packageTitle: sponsorship.packageTitle,
        reference: sponsorship.reference,
        amountFormatted,
        receipt: sponsorship.receipt,
      }),
      emailService.adminSponsorshipPaymentReceived({
        brand,
        name: sponsorship.donor.name,
        email: sponsorship.donor.email,
        phone: sponsorship.donor.phone,
        country: sponsorship.donor.country,
        packageTitle: sponsorship.packageTitle,
        reference: sponsorship.reference,
        amountFormatted,
        paymentProvider: sponsorship.paymentProvider,
        receipt: sponsorship.receipt,
        notes: sponsorship.notes || '',
        adminUrl: `${env.APP_URL.replace(/\/+$/, '')}/school/sponsorships`,
      }),
    ]);
  }, {
    occasion: 'sponsorshipPaymentReceived',
    sponsorshipId: String(sponsorship._id),
  });
  return true;
};

import { request } from '../axios';
import type { ApiResponse } from '@/types/common';

export type CreateSponsorshipPayload = {
  packageId: string;
  name: string;
  email: string;
  phone: string;
  country: string;
  amountCents: number;
  paymentMethod: 'mpesa' | 'bank' | 'paystack';
  notes: string;
};

export type PublicSponsorship = {
  _id: string;
  reference: string;
  packageTitle: string;
  donor: {
    name: string;
    email: string;
    phone: string;
    country: string;
  };
  notes: string;
  amountCents: number;
  currency: string;
  paymentProvider: 'mpesa' | 'paystack' | 'bank';
  status: 'pending' | 'pending_manual' | 'paid' | 'failed';
  receipt: string;
  paidAt: string | null;
  createdAt: string;
};

export type SponsorshipCheckout = {
  sponsorship: PublicSponsorship;
  paymentProvider: 'mpesa' | 'paystack' | 'bank';
  checkoutRequestId?: string;
  paymentPhone?: string;
  authorizationUrl?: string;
  bankInstructions?: {
    bankName: string;
    accountName: string;
    accountNumber: string;
    branch: string;
    swiftCode: string;
  };
};

export const createPublicSponsorship = async (payload: CreateSponsorshipPayload) => {
  const res = await request<ApiResponse<SponsorshipCheckout>>({
    url: '/public/sponsorships',
    method: 'POST',
    data: payload,
  });
  return res.data;
};

export const getPublicSponsorshipStatus = async (payload: { reference: string; email: string }) => {
  const res = await request<ApiResponse<PublicSponsorship>>({
    url: '/public/sponsorships/status',
    method: 'GET',
    params: payload,
  });
  return res.data;
};

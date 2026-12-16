import { request, api } from '../axios';
import type { ApiResponse, Paginated } from '@/types/common';

export const listPayments = async (params?: any) => {
  const res = await request<ApiResponse<Paginated<any>>>({ url: '/school/payments', method: 'GET', params });
  return res.data;
};

export const recordManualPayment = async (payload: any) => {
  const res = await request<ApiResponse<any>>({ url: '/school/payments/manual', method: 'POST', data: payload });
  return res.data;
};

export const initiateAdminStkPayment = async (payload: {
  traineeId: string;
  courseId: string;
  amountCents: number;
  methodId: string;
  phone: string;
}) => {
  const res = await request<ApiResponse<{ paymentId: string; checkoutRequestId: string; receiptNo: string }>>({
    url: '/school/payments/stk/initiate',
    method: 'POST',
    data: payload,
  });
  return res.data;
};

export const getAdminPaymentStatus = async (paymentId: string) => {
  const res = await request<ApiResponse<{
    paymentId: string;
    status: string;
    amountCents: number;
    receiptNo: string;
    paidAt: string | null;
    mpesaReceiptNo: string;
  }>>({
    url: `/school/payments/${paymentId}/status`,
    method: 'GET',
  });
  return res.data;
};

export const voidPayment = async (id: string, reason: string) => {
  const res = await request<ApiResponse<any>>({ url: `/school/payments/${id}/void`, method: 'POST', data: { reason } });
  return res.data;
};

export const downloadReceiptBlob = async (paymentId: string): Promise<Blob> => {
  const res = await api.get(`/school/payments/${paymentId}/receipt`, {
    responseType: 'blob',
  });
  return res.data;
};
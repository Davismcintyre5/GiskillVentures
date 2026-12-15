import { request } from '../axios';
import type { ApiResponse, Paginated } from '@/types/common';

export const listMyPayments = async (params?: any) => {
  const res = await request<ApiResponse<Paginated<any> & { balances: any }>>({
    url: '/trainee/payments',
    method: 'GET',
    params,
  });
  return res.data;
};

export const getMyBalance = async () => {
  const res = await request<ApiResponse<any>>({ url: '/trainee/payments/balance', method: 'GET' });
  return res.data;
};

export const initiatePayment = async (payload: { courseId: string; amountCents: number; phone: string }) => {
  const res = await request<ApiResponse<{ paymentId: string; checkoutRequestId: string; receiptNo: string }>>({
    url: '/trainee/payments/initiate',
    method: 'POST',
    data: payload,
  });
  return res.data;
};

export const getPaymentStatus = async (id: string) => {
  const res = await request<ApiResponse<{ status: string; amountCents: number; receiptNo: string; paidAt: string | null }>>({
    url: `/trainee/payments/${id}/status`,
    method: 'GET',
  });
  return res.data;
};

export const downloadMyReceipt = async (paymentId: string): Promise<Blob> => {
  const { api } = await import('../axios');
  const res = await api.get(`/trainee/payments/${paymentId}/receipt`, { responseType: 'blob' });
  return res.data;
};
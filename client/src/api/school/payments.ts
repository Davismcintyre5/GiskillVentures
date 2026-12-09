import { request } from '../axios';
import type { ApiResponse, Paginated } from '@/types/common';

export const listPayments = async (params?: any) => {
  const res = await request<ApiResponse<Paginated<any>>>({ url: '/school/payments', method: 'GET', params });
  return res.data;
};

export const recordPayment = async (payload: any) => {
  const res = await request<ApiResponse<any>>({ url: '/school/payments', method: 'POST', data: payload });
  return res.data;
};

export const voidPayment = async (id: string, reason: string) => {
  const res = await request<ApiResponse<any>>({ url: `/school/payments/${id}/void`, method: 'POST', data: { reason } });
  return res.data;
};
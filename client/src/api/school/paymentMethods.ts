import { request } from '../axios';
import type { ApiResponse } from '@/types/common';
import type { PaymentMethod } from '@/types/school';

export const listMethods = async () => {
  const res = await request<ApiResponse<PaymentMethod[]>>({ url: '/school/payment-methods', method: 'GET' });
  return res.data;
};

export type PaymentMethodPayload = {
  name: string;
  code: string;
  type: PaymentMethod['type'];
  details?: string;
};
export type PaymentMethodUpdate = {
  isActive?: boolean;
  config?: Record<string, string>;
};

export const createMethod = async (payload: PaymentMethodPayload) => {
  const res = await request<ApiResponse<PaymentMethod>>({ url: '/school/payment-methods', method: 'POST', data: payload });
  return res.data;
};

export const updateMethod = async (id: string, payload: PaymentMethodUpdate) => {
  const res = await request<ApiResponse<PaymentMethod>>({
    url: `/school/payment-methods/${encodeURIComponent(id)}`,
    method: 'PATCH',
    data: payload,
  });
  return res.data;
};
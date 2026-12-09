import { request } from '../axios';
import type { ApiResponse } from '@/types/common';

export type PublicPaymentMethod = {
  _id: string;
  name: string;
  code: string;
  type: 'mpesa' | 'bank' | 'cash' | 'card' | 'other';
  mode: 'manual' | 'online';
  config: Record<string, string>;
};

export const fetchPaymentMethods = async (): Promise<PublicPaymentMethod[]> => {
  const res = await request<ApiResponse<PublicPaymentMethod[]>>({
    url: '/public/payment-methods',
    method: 'GET',
  });
  return res.data;
};

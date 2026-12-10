import { request } from '../axios';
import type { ApiResponse } from '@/types/common';
import type { PaymentMethod } from '@/types/school';

export interface PaymentMethodUpdate {
  isActive?: boolean;
  config?: Record<string, string>;
}

export const listMethods = async (): Promise<PaymentMethod[]> => {
  const res = await request<ApiResponse<{ items: PaymentMethod[] } | PaymentMethod[]>>({ 
    url: '/school/payment-methods', 
    method: 'GET' 
  });
  
  if (Array.isArray(res.data)) return res.data;
  if (res.data && typeof res.data === 'object' && 'items' in res.data) return res.data.items;
  return [];
};

export const updateMethod = async (id: string, payload: PaymentMethodUpdate): Promise<PaymentMethod> => {
  const res = await request<ApiResponse<PaymentMethod>>({ 
    url: `/school/payment-methods/${id}`, 
    method: 'PATCH', 
    data: payload 
  });
  return res.data;
};
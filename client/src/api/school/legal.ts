import { request } from '../axios';
import type { ApiResponse } from '@/types/common';

export const listLegalDocs = async () => {
  const res = await request<ApiResponse<any[]>>({ url: '/school/legal', method: 'GET' });
  return res.data;
};

export const createLegalDoc = async (payload: any) => {
  const res = await request<ApiResponse<any>>({ url: '/school/legal', method: 'POST', data: payload });
  return res.data;
};
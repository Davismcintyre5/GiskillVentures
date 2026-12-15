import { request } from '../axios';
import type { ApiResponse } from '@/types/common';

export const getMyResults = async () => {
  const res = await request<ApiResponse<any>>({ url: '/trainee/results', method: 'GET' });
  return res.data;
};
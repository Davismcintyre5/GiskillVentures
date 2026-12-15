import { request } from '../axios';
import type { ApiResponse } from '@/types/common';

export const getMyProgress = async () => {
  const res = await request<ApiResponse<any>>({ url: '/trainee/progress', method: 'GET' });
  return res.data;
};
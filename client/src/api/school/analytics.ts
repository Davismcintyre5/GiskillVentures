import { request } from '../axios';
import type { ApiResponse } from '@/types/common';
import type { SchoolAnalytics } from '@/types/school';

export const getAnalytics = async () => {
  const res = await request<ApiResponse<SchoolAnalytics>>({ url: '/school/analytics', method: 'GET' });
  return res.data;
};
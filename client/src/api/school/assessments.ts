import { request } from '../axios';
import type { ApiResponse } from '@/types/common';

export const listAssessments = async (params?: any) => {
  const res = await request<ApiResponse<any[]>>({ url: '/school/assessments', method: 'GET', params });
  return res.data;
};

export const recordAssessment = async (payload: any) => {
  const res = await request<ApiResponse<any>>({ url: '/school/assessments', method: 'POST', data: payload });
  return res.data;
};
import { request } from '../axios';
import type { ApiResponse } from '@/types/common';
import type { SystemSettings } from '@/types/school';

export const getSettings = async () => {
  const res = await request<ApiResponse<SystemSettings>>({ url: '/school/settings', method: 'GET' });
  return res.data;
};

export const updateSettings = async (payload: Partial<SystemSettings>) => {
  const res = await request<ApiResponse<SystemSettings>>({ url: '/school/settings', method: 'PATCH', data: payload });
  return res.data;
};

export const updateMaintenance = async (payload: Partial<SystemSettings['maintenance']>) => {
  const res = await request<ApiResponse<SystemSettings['maintenance']>>({ url: '/school/settings/maintenance', method: 'PATCH', data: payload });
  return res.data;
};
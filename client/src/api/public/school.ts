import { request } from '../axios';
import type { ApiResponse } from '@/types/common';
import type { PublicSchool } from '@/types/public';

export const fetchSchool = async (): Promise<PublicSchool> => {
  const res = await request<ApiResponse<PublicSchool>>({ url: '/public/school', method: 'GET' });
  return res.data;
};

export const fetchMaintenance = async (): Promise<{
  web: 'on' | 'off';
  staff: 'on' | 'off';
  trainee: 'on' | 'off';
  allowOnlineAdmission: boolean;
  message: string;
  updatedAt: string;
}> => {
  const res = await request<ApiResponse<{
    web: 'on' | 'off';
    staff: 'on' | 'off';
    trainee: 'on' | 'off';
    allowOnlineAdmission: boolean;
    message: string;
    updatedAt: string;
  }>>({ url: '/public/maintenance', method: 'GET' });
  return res.data;
};
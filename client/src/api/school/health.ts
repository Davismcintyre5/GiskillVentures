import { request } from '../axios';
import type { ApiResponse } from '@/types/common';

export const getHealth = async (accessHash: string) => {
  const res = await request<ApiResponse<any>>({ 
    url: `/school/health?access=${encodeURIComponent(accessHash)}`, 
    method: 'GET' 
  });
  return res.data;
};
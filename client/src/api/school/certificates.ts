import { request } from '../axios';
import type { ApiResponse } from '@/types/common';

export const listCertificates = async () => {
  const res = await request<ApiResponse<any[]>>({ url: '/school/certificates', method: 'GET' });
  return res.data;
};

export const issueCertificate = async (payload: any) => {
  const res = await request<ApiResponse<any>>({ url: '/school/certificates', method: 'POST', data: payload });
  return res.data;
};
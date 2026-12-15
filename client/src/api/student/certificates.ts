import { request, api } from '../axios';
import type { ApiResponse } from '@/types/common';

export const getMyCertificates = async () => {
  const res = await request<ApiResponse<any[]>>({ url: '/trainee/certificates', method: 'GET' });
  return res.data;
};

export const downloadMyCertificate = async (id: string): Promise<Blob> => {
  const res = await api.get(`/trainee/certificates/${id}/download`, { responseType: 'blob' });
  return res.data;
};
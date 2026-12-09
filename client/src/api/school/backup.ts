import { request } from '../axios';
import type { ApiResponse } from '@/types/common';

export const listBackups = async () => {
  const res = await request<ApiResponse<any[]>>({ url: '/school/backup', method: 'GET' });
  return res.data;
};

export const triggerBackup = async () => {
  const res = await request<ApiResponse<any>>({ url: '/school/backup', method: 'POST' });
  return res.data;
};

export const uploadBackup = async (file: File) => {
  const formData = new FormData();
  formData.append('file', file);
  const res = await request<ApiResponse<any>>({
    url: '/school/backup/upload',
    method: 'POST',
    data: formData,
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return res.data;
};

export const downloadBackup = async (id: string) => {
  const res = await request<Blob>({
    url: `/school/backup/${id}/download`,
    method: 'GET',
    responseType: 'blob',
    timeout: 120_000,
  });
  return res;
};

export const emailBackup = async (id: string, email: string) => {
  const res = await request<ApiResponse<{ email: string }>>({
    url: `/school/backup/${id}/email`,
    method: 'POST',
    data: { email },
  });
  return res.data;
};

export const deleteBackup = async (id: string) => {
  const res = await request<ApiResponse<any>>({ url: `/school/backup/${id}`, method: 'DELETE' });
  return res.data;
};
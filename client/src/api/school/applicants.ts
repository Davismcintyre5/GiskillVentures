import { request } from '../axios';
import type { ApiResponse, Paginated } from '@/types/common';

export const listApplicants = async (params?: any) => {
  const res = await request<ApiResponse<Paginated<any>>>({ url: '/school/applicants', method: 'GET', params });
  return res.data;
};

export const acceptApplicant = async (id: string) => {
  const res = await request<ApiResponse<any>>({ url: `/school/applicants/${id}/accept`, method: 'POST' });
  return res.data;
};

export const rejectApplicant = async (id: string, reason: string) => {
  const res = await request<ApiResponse<any>>({ url: `/school/applicants/${id}/reject`, method: 'POST', data: { reason } });
  return res.data;
};

export const resendOfferLetter = async (id: string) => {
  const res = await request<ApiResponse<null>>({ url: `/school/applicants/${id}/resend`, method: 'POST' });
  return res.data;
};

export const admitApplicant = async (id: string) => {
  const res = await request<ApiResponse<any>>({ url: `/school/applicants/${id}/admit`, method: 'POST' });
  return res.data;
};

export const deleteApplicant = async (id: string) => {
  const res = await request<ApiResponse<null>>({ url: `/school/applicants/${id}`, method: 'DELETE' });
  return res.data;
};
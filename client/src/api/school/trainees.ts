import { request } from '../axios';
import type { ApiResponse, Paginated } from '@/types/common';

export const listTrainees = async (params?: any) => {
  const res = await request<ApiResponse<Paginated<any>>>({ url: '/school/trainees', method: 'GET', params });
  return res.data;
};

export const getTrainee = async (id: string) => {
  const res = await request<ApiResponse<{
    trainee: any;
    enrollments: any[];
    admissionLetterAvailable: boolean;
  }>>({ url: `/school/trainees/${id}`, method: 'GET' });
  return res.data;
};

export const downloadTraineeAdmissionLetter = async (id: string): Promise<Blob> =>
  request<Blob>({
    url: `/school/trainees/${id}/admission-letter`,
    method: 'GET',
    responseType: 'blob',
  });

export const createTrainee = async (payload: any) => {
  const res = await request<ApiResponse<any>>({ url: '/school/trainees', method: 'POST', data: payload });
  return res.data;
};

export const updateTrainee = async (id: string, payload: any) => {
  const res = await request<ApiResponse<any>>({ url: `/school/trainees/${id}`, method: 'PATCH', data: payload });
  return res.data;
};

export const enrollTrainee = async (id: string, courseId: string) => {
  const res = await request<ApiResponse<any>>({ url: `/school/trainees/${id}/enroll`, method: 'POST', data: { courseId } });
  return res.data;
};

export const deleteTrainee = async (id: string) => {
  const res = await request<ApiResponse<null>>({ url: `/school/trainees/${id}`, method: 'DELETE' });
  return res.data;
};

// NEW: Get balances for all trainees for the finance dashboard
export const getTraineeBalances = async () => {
  const res = await request<ApiResponse<any[]>>({ url: '/school/fees/balances', method: 'GET' });
  return res.data;
};
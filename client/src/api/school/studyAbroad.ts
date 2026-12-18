import { request } from '../axios';
import type { ApiResponse, Paginated } from '@/types/common';

export type StudyAbroadMessage = {
  _id: string;
  source: 'study_abroad';
  name: string;
  email: string;
  phone: string;
  message: string;
  status: 'new' | 'read';
  createdAt: string;
};

export const listStudyAbroadMessages = async (params: { page?: number; limit?: number }) => {
  const response = await request<ApiResponse<Paginated<StudyAbroadMessage>>>({
    url: '/school/study-abroad/messages',
    method: 'GET',
    params,
  });
  return response.data;
};

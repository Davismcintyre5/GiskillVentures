import { request } from '../axios';
import type { ApiResponse } from '@/types/common';

export const listLessons = async (moduleId: string) => {
  const res = await request<ApiResponse<any[]>>({ url: `/teacher/lessons/${moduleId}/lessons`, method: 'GET' });
  return res.data;
};

export const createLesson = async (moduleId: string, payload: any) => {
  const res = await request<ApiResponse<any>>({ url: `/teacher/lessons/${moduleId}/lessons`, method: 'POST', data: payload });
  return res.data;
};

export const uploadLessonFile = async (file: File, type: 'pdf' | 'video') => {
  const formData = new FormData();
  formData.append('file', file);
  const res = await request<ApiResponse<{ url: string; publicId: string }>>({
    url: `/teacher/lessons/upload?type=${type}`,
    method: 'POST',
    data: formData,
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return res.data;
};

export const updateLesson = async (id: string, payload: any) => {
  const res = await request<ApiResponse<any>>({ url: `/teacher/lessons/${id}`, method: 'PATCH', data: payload });
  return res.data;
};
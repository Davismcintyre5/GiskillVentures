import { request } from '../axios';
import type { ApiResponse } from '@/types/common';

export const listModules = async (courseId: string) => {
  const res = await request<ApiResponse<any[]>>({ url: `/teacher/modules/${courseId}/modules`, method: 'GET' });
  return res.data;
};

export const createModule = async (courseId: string, payload: any) => {
  const res = await request<ApiResponse<any>>({ url: `/teacher/modules/${courseId}/modules`, method: 'POST', data: payload });
  return res.data;
};

export const updateModule = async (id: string, payload: any) => {
  const res = await request<ApiResponse<any>>({ url: `/teacher/modules/${id}`, method: 'PATCH', data: payload });
  return res.data;
};

export const deleteModule = async (id: string) => {
  const res = await request<ApiResponse<any>>({ url: `/teacher/modules/${id}`, method: 'DELETE' });
  return res.data;
};
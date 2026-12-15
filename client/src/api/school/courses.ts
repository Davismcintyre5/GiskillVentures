import { request } from '../axios';
import type { ApiResponse, Paginated } from '@/types/common';
import type { Course } from '@/types/school';

export const listCourses = async (params?: any) => {
  const res = await request<ApiResponse<Paginated<Course>>>({ url: '/school/courses', method: 'GET', params });
  return res.data;
};

export const createCourse = async (payload: any) => {
  const res = await request<ApiResponse<Course>>({ url: '/school/courses', method: 'POST', data: payload });
  return res.data;
};

export const updateCourse = async (id: string, payload: any) => {
  const res = await request<ApiResponse<Course>>({ url: `/school/courses/${id}`, method: 'PATCH', data: payload });
  return res.data;
};

export const deleteCourse = async (id: string) => {
  const res = await request<ApiResponse<Course>>({ url: `/school/courses/${id}`, method: 'DELETE' });
  return res.data;
};
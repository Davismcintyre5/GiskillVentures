import { request } from '../axios';
import type { ApiResponse, Paginated } from '@/types/common';

export type ManagedCourse = {
  _id: string;
  title: string;
  slug: string;
  description: string;
  shortDescription: string;
  durationWeeks: number;
  feeCents: number;
  feeUsdCents: number;
  clientRateCents: number;
  clientRateUsdCents: number;
  specialistSharePercent: number;
  installmentPlan: string;
  category: string;
  level: 'beginner' | 'intermediate' | 'advanced' | '';
  curriculum: 'IGCSE' | 'IB' | 'A-Level' | 'Edexcel' | 'none';
  intakeMonths: string[];
  isPublished: boolean;
  isArchived: boolean;
};

export const listCourses = async (params?: Record<string, string | number>) => {
  const res = await request<ApiResponse<Paginated<ManagedCourse>>>({ url: '/school/courses', method: 'GET', params });
  return res.data;
};

export type CoursePayload = Omit<ManagedCourse, '_id' | 'slug' | 'isArchived'>;

export const createCourse = async (payload: Partial<CoursePayload> & Pick<CoursePayload, 'title'>) => {
  const res = await request<ApiResponse<ManagedCourse>>({ url: '/school/courses', method: 'POST', data: payload });
  return res.data;
};

export const updateCourse = async (id: string, payload: Partial<CoursePayload>) => {
  const res = await request<ApiResponse<ManagedCourse>>({ url: `/school/courses/${id}`, method: 'PATCH', data: payload });
  return res.data;
};
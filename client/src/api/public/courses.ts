import axios from 'axios';
import { request } from '../axios';
import type { ApiResponse } from '@/types/common';
import type { PublicCourse } from '@/types/public';

export const fetchCourses = async (): Promise<PublicCourse[]> => {
  const res = await request<ApiResponse<PublicCourse[]>>({ url: '/public/courses', method: 'GET' });
  return res.data;
};

export const fetchCourseBySlug = async (slug: string): Promise<PublicCourse> => {
  const res = await request<ApiResponse<PublicCourse>>({
    url: `/public/courses/${slug}`,
    method: 'GET',
  });
  return res.data;
};

export type CourseDocumentType = 'brochure' | 'fees';

const getBlobErrorMessage = async (blob: Blob): Promise<string | null> => {
  const body = await blob.text();
  let payload: unknown;
  try {
    payload = JSON.parse(body);
  } catch (error) {
    if (error instanceof SyntaxError) return null;
    throw error;
  }

  if (typeof payload !== 'object' || payload === null || !('message' in payload)) return null;
  return typeof payload.message === 'string' ? payload.message : null;
};

export const downloadCourseDocument = async (type: CourseDocumentType): Promise<Blob> => {
  try {
    return await request<Blob>({
      url: `/public/courses/downloads/${type}`,
      method: 'GET',
      responseType: 'blob',
      timeout: 60_000,
    });
  } catch (error) {
    if (axios.isAxiosError(error) && error.response?.data instanceof Blob) {
      const message = await getBlobErrorMessage(error.response.data);
      if (message) throw new Error(message);
    }
    throw error;
  }
};
import { request } from '../axios';
import type { ApiResponse } from '@/types/common';
import type { CourseMaterial } from '@/types/courseMaterial';

export const listStudyMaterials = async () => {
  const res = await request<ApiResponse<CourseMaterial[]>>({
    url: '/trainee/materials',
    method: 'GET',
  });
  return res.data;
};

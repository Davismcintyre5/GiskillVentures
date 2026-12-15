import { request } from '../axios';
import type { ApiResponse } from '@/types/common';
import type { CourseMaterial, CourseMaterialDraft } from '@/types/courseMaterial';

export type TeacherCourse = {
  _id: string;
  title: string;
};

export const listTeacherMaterials = async (courseId?: string) => {
  const res = await request<ApiResponse<CourseMaterial[]>>({
    url: '/teacher/materials',
    method: 'GET',
    params: courseId ? { courseId } : undefined,
  });
  return res.data;
};

export const saveTeacherMaterial = async (id: string | null, draft: CourseMaterialDraft) => {
  const formData = new FormData();
  const source = draft.mode === 'video-link' || draft.mode === 'external-link' ? 'link' : 'upload';
  const type = draft.mode === 'video-file' || draft.mode === 'video-link'
    ? 'video'
    : draft.mode === 'external-link' ? 'link' : 'file';

  formData.append('courseId', draft.courseId);
  formData.append('title', draft.title);
  formData.append('description', draft.description);
  formData.append('source', source);
  formData.append('type', type);
  if (source === 'link') formData.append('url', draft.url);
  if (draft.file) formData.append('file', draft.file);

  const res = await request<ApiResponse<CourseMaterial>>({
    url: id ? `/teacher/materials/${id}` : '/teacher/materials',
    method: id ? 'PATCH' : 'POST',
    data: formData,
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return res.data;
};

export const deleteTeacherMaterial = async (id: string) => {
  const res = await request<ApiResponse<null>>({
    url: `/teacher/materials/${id}`,
    method: 'DELETE',
  });
  return res.data;
};

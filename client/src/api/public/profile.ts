import { request } from '../axios';
import type { ApiResponse } from '@/types/common';

type AvatarResponse = {
  avatarUrl: string;
};

export const uploadMyAvatar = async (file: File) => {
  const formData = new FormData();
  formData.append('file', file);
  const res = await request<ApiResponse<AvatarResponse>>({
    url: '/auth/me/avatar',
    method: 'POST',
    data: formData,
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return res.data;
};

export const deleteMyAvatar = async () => {
  const res = await request<ApiResponse<AvatarResponse>>({
    url: '/auth/me/avatar',
    method: 'DELETE',
  });
  return res.data;
};

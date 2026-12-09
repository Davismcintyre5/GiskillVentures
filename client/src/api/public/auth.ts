import { request } from '../axios';
import type { ApiResponse } from '@/types/common';
import type { AuthUser, LoginResponse } from '@/types/user';

export const login = async (email: string, password: string): Promise<LoginResponse> => {
  const res = await request<ApiResponse<LoginResponse>>({
    url: '/auth/login',
    method: 'POST',
    data: { email, password },
  });
  return res.data;
};

export const logout = async (): Promise<void> => {
  await request<ApiResponse<null>>({ url: '/auth/logout', method: 'POST' });
};

export const me = async (): Promise<{ user: AuthUser }> => {
  const res = await request<ApiResponse<{ user: AuthUser }>>({
    url: '/auth/me',
    method: 'GET',
  });
  return res.data;
};

export const forgotPassword = async (email: string): Promise<void> => {
  await request<ApiResponse<null>>({
    url: '/auth/forgot-password',
    method: 'POST',
    data: { email },
  });
};

export const resetPassword = async (token: string, password: string): Promise<void> => {
  await request<ApiResponse<null>>({
    url: '/auth/reset-password',
    method: 'POST',
    data: { token, password },
  });
};

export default {
  login,
  logout,
  me,
  forgotPassword,
  resetPassword,
};
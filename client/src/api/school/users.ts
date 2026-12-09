import { request } from '../axios';
import type { ApiResponse, Paginated } from '@/types/common';
import type { AuthUser } from '@/types/user';

export const listUsers = async (params?: any) => {
  const res = await request<ApiResponse<Paginated<AuthUser>>>({ url: '/school/users', method: 'GET', params });
  return res.data;
};

export const createUser = async (payload: any) => {
  const res = await request<ApiResponse<AuthUser>>({ url: '/school/users', method: 'POST', data: payload });
  return res.data;
};
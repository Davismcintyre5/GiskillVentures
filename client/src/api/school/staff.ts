import { request } from '../axios';
import type { ApiResponse } from '@/types/common';

export type Staff = {
  _id: string;
  name: string;
  email: string;
  phone: string;
  role: 'admin' | 'accountant' | 'trainer';
  isActive: boolean;
  lastLoginAt: string | null;
};

export const listStaff = async (params?: any) => {
  const res = await request<ApiResponse<Staff[]>>({ url: '/school/staff', method: 'GET', params });
  return res.data;
};

export const createStaff = async (payload: any) => {
  const res = await request<ApiResponse<Staff>>({ url: '/school/staff', method: 'POST', data: payload });
  return res.data;
};

export const toggleStaffStatus = async (id: string) => {
  const res = await request<ApiResponse<{ isActive: boolean }>>({ url: `/school/staff/${id}/toggle`, method: 'PATCH' });
  return res.data;
};

export const deleteStaff = async (id: string) => {
  const res = await request<ApiResponse<null>>({ url: `/school/staff/${id}`, method: 'DELETE' });
  return res.data;
};
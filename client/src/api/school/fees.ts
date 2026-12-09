import { request } from '../axios';
import type { ApiResponse } from '@/types/common';

export const getTraineeBalance = async (traineeId: string) => {
  const res = await request<ApiResponse<any>>({ url: `/school/fees/${traineeId}/balance`, method: 'GET' });
  return res.data;
};
import { request } from '../axios';
import type { ApiResponse } from '@/types/common';
import type { ApplyPayload } from '@/types/public';

export const submitApplication = async (payload: ApplyPayload): Promise<{ _id: string }> => {
  const res = await request<ApiResponse<{ _id: string }>>({
    url: '/public/apply',
    method: 'POST',
    data: payload,
  });
  return res.data;
};
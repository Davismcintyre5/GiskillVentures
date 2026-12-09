import { request } from '../axios';
import type { ApiResponse } from '@/types/common';
import type { ContactPayload } from '@/types/public';

export const submitContact = async (payload: ContactPayload): Promise<{ ok: boolean }> => {
  const res = await request<ApiResponse<{ ok: boolean }>>({
    url: '/public/contact',
    method: 'POST',
    data: payload,
  });
  return res.data;
};
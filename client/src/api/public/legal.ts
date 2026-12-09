import { request } from '../axios';
import type { ApiResponse } from '@/types/common';
import type { LegalDocumentPublic, LegalType } from '@/types/public';

export const fetchLegal = async (type: LegalType): Promise<LegalDocumentPublic> => {
  const res = await request<ApiResponse<LegalDocumentPublic>>({
    url: `/public/legal/${type}`,
    method: 'GET',
  });
  return res.data;
};
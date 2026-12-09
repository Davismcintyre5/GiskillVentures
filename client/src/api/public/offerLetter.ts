import { request, api } from '../axios';
import type { ApiResponse } from '@/types/common';

export const getOfferLetterByRef = async (ref: string) => {
  const res = await request<ApiResponse<{
    name: string;
    courseName: string;
    referenceNumber: string;
    offerLetterUrl: string;
    acceptedAt: string;
  }>>({
    url: `/public/applicants/offer/${encodeURIComponent(ref)}`,
    method: 'GET',
  });
  return res.data;
};

export const downloadOfferLetter = async (ref: string): Promise<Blob> => {
  const res = await api.get(`/public/applicants/offer/${encodeURIComponent(ref)}/download`, {
    responseType: 'blob',
  });
  return res.data;
};
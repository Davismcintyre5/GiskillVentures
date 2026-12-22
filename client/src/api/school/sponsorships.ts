import { request } from '../axios';
import type { ApiResponse } from '@/types/common';
import type { PublicSponsorship } from '@/api/public/sponsorships';

export type SponsorshipList = {
  items: PublicSponsorship[];
  meta: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
};

export const listSponsorships = async (params: { page?: number; limit?: number; status?: string; search?: string }) => {
  const res = await request<ApiResponse<SponsorshipList>>({
    url: '/school/sponsorships',
    method: 'GET',
    params,
  });
  return res.data;
};

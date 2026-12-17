import { request } from '../axios';
import type { ApiResponse, Paginated } from '@/types/common';
import type {
  CareerRegisteredApplicant,
  CareerRequest,
  CareerRequestStatus,
  CareerSettings,
} from '@/types/career';

export const getCareerSettings = async () => {
  const response = await request<ApiResponse<CareerSettings>>({
    url: '/school/career/settings',
    method: 'GET',
  });
  return response.data;
};

export const updateCareerSettings = async (applicationFeeKes: number) => {
  const response = await request<ApiResponse<CareerSettings>>({
    url: '/school/career/settings',
    method: 'PATCH',
    data: { applicationFeeKes },
  });
  return response.data;
};

export const listCareerRequests = async (params: {
  page?: number;
  limit?: number;
  status?: CareerRequestStatus;
}) => {
  const response = await request<ApiResponse<Paginated<CareerRequest>>>({
    url: '/school/career/requests',
    method: 'GET',
    params,
  });
  return response.data;
};

export const listCareerApplicants = async (params: { page?: number; limit?: number }) => {
  const response = await request<ApiResponse<Paginated<CareerRegisteredApplicant>>>({
    url: '/school/career/applicants',
    method: 'GET',
    params,
  });
  return response.data;
};

export const updateCareerRequestStatus = async (id: string, status: CareerRequestStatus) => {
  const response = await request<ApiResponse<CareerRequest>>({
    url: `/school/career/requests/${id}/status`,
    method: 'PATCH',
    data: { status },
  });
  return response.data;
};

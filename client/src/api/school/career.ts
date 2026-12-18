import { request } from '../axios';
import type { ApiResponse, Paginated } from '@/types/common';
import type {
  CareerAdminSettings,
  CareerAdminBid,
  CareerAdminOpportunity,
  CareerAdminPayout,
  CareerOpportunityUpdate,
  CareerRegisteredApplicant,
  CareerRequest,
  CareerRequestStatus,
} from '@/types/career';

export const getCareerSettings = async () => {
  const response = await request<ApiResponse<CareerAdminSettings>>({
    url: '/school/career/settings',
    method: 'GET',
  });
  return response.data;
};

export const updateCareerSettings = async (settings: Partial<CareerAdminSettings>) => {
  const response = await request<ApiResponse<CareerAdminSettings>>({
    url: '/school/career/settings',
    method: 'PATCH',
    data: settings,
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

export const listCareerServiceRequests = async (params: { page?: number; limit?: number } = {}) => {
  const response = await request<ApiResponse<Paginated<CareerAdminOpportunity>>>({
    url: '/school/career/opportunities',
    method: 'GET',
    params,
  });
  return response.data;
};

export const updateCareerListing = async (id: string, action: 'publish' | 'close') => {
  const response = await request<ApiResponse<CareerOpportunityUpdate>>({
    url: `/school/career/opportunities/${id}/listing`,
    method: 'PATCH',
    data: { action },
  });
  return response.data;
};

export const listCareerBids = async (params: { page?: number; limit?: number } = {}) => {
  const response = await request<ApiResponse<Paginated<CareerAdminBid>>>({
    url: '/school/career/bids',
    method: 'GET',
    params,
  });
  return response.data;
};

export const updateCareerBidStatus = async (
  id: string,
  status: 'under_review' | 'shortlisted' | 'not_selected',
) => {
  const response = await request<ApiResponse<CareerAdminBid>>({
    url: `/school/career/bids/${id}/status`,
    method: 'PATCH',
    data: { status },
  });
  return response.data;
};

export const awardCareerBid = async (id: string) => {
  const response = await request<ApiResponse<CareerAdminBid>>({
    url: `/school/career/bids/${id}/award`,
    method: 'PATCH',
  });
  return response.data;
};

export const completeCareerOpportunity = async (
  id: string,
  action?: 'deliver_without_payment',
) => {
  const response = await request<ApiResponse<CareerOpportunityUpdate>>({
    url: `/school/career/opportunities/${id}/complete`,
    method: 'PATCH',
    data: action ? { action } : undefined,
  });
  return response.data;
};

export const listCareerPayouts = async () => {
  const response = await request<ApiResponse<CareerAdminPayout[]>>({
    url: '/school/career/payouts',
    method: 'GET',
  });
  return response.data;
};

export const markCareerPayoutPaid = async (id: string, paymentReference: string) => {
  const response = await request<ApiResponse<{
    serviceRequestId: string;
    status: 'paid';
    paidAt: string;
    paymentReference: string;
  }>>({
    url: `/school/career/payouts/${id}/paid`,
    method: 'PATCH',
    data: { paymentReference },
  });
  return response.data;
};

import { request } from '../axios';
import type { ApiResponse, Paginated } from '@/types/common';
import type {
  Service,
  ServicePricing,
  ServiceRequest,
  ServiceRequestStatus,
  ServiceEarnings,
} from '@/types/services';

export const listServices = async () => {
  const res = await request<ApiResponse<Service[]>>({ url: '/school/services', method: 'GET' });
  return res.data;
};

export const createService = async (payload: Pick<
  Service,
  'name' | 'description' | 'scope' | 'priceUsdCents' | 'pricingType' | 'estimatedHours'
>) => {
  const res = await request<ApiResponse<Service>>({
    url: '/school/services',
    method: 'POST',
    data: payload,
  });
  return res.data;
};

export const updateService = async (id: string, payload: Partial<Service>) => {
  const res = await request<ApiResponse<Service>>({
    url: `/school/services/${id}`,
    method: 'PATCH',
    data: payload,
  });
  return res.data;
};

export const getServicePricing = async () => {
  const res = await request<ApiResponse<ServicePricing>>({
    url: '/school/services/pricing',
    method: 'GET',
  });
  return res.data;
};

export const updateServicePricing = async (exchangeRateUsdToKes: number) => {
  const res = await request<ApiResponse<ServicePricing>>({
    url: '/school/services/pricing',
    method: 'PATCH',
    data: { exchangeRateUsdToKes },
  });
  return res.data;
};

export const listServiceRequests = async (params?: { page?: number; limit?: number; status?: string }) => {
  const res = await request<ApiResponse<Paginated<ServiceRequest>>>({
    url: '/school/services/requests',
    method: 'GET',
    params,
  });
  return res.data;
};

export const listServiceEarnings = async () => {
  const res = await request<ApiResponse<ServiceEarnings>>({
    url: '/school/services/earnings',
    method: 'GET',
  });
  return res.data;
};

export const assignServiceRequest = async (id: string, assigneeId: string) => {
  const res = await request<ApiResponse<ServiceRequest>>({
    url: `/school/services/requests/${id}/assign`,
    method: 'PATCH',
    data: { assigneeId },
  });
  return res.data;
};

export const reviewServiceRequest = async (id: string, decision: 'deliver' | 'revise', message: string) => {
  const res = await request<ApiResponse<ServiceRequest>>({
    url: `/school/services/requests/${id}/review`,
    method: 'PATCH',
    data: { decision, message },
  });
  return res.data;
};

export const reviewServiceRequestFeedback = async (
  id: string,
  feedbackId: string,
  decision: 'approve_redo' | 'resolve',
  message: string,
) => {
  const res = await request<ApiResponse<ServiceRequest>>({
    url: `/school/services/requests/${id}/feedback/${feedbackId}`,
    method: 'PATCH',
    data: { decision, message },
  });
  return res.data;
};

export const listAssignedServiceRequests = async (portal: 'school' | 'teacher') => {
  const base = portal === 'teacher' ? '/teacher' : '/school';
  const res = await request<ApiResponse<ServiceRequest[]>>({
    url: `${base}/services/assigned`,
    method: 'GET',
  });
  return res.data;
};

export const uploadServiceDeliverable = async (portal: 'school' | 'teacher', id: string, file: File) => {
  const base = portal === 'teacher' ? '/teacher' : '/school';
  const formData = new FormData();
  formData.append('file', file);
  const res = await request<ApiResponse<{ url: string; filename: string }>>({
    url: `${base}/services/requests/${id}/submission/upload`,
    method: 'POST',
    data: formData,
    headers: { 'Content-Type': 'multipart/form-data' },
    timeout: 120_000,
  });
  return res.data;
};

export const submitServiceWork = async (
  portal: 'school' | 'teacher',
  id: string,
  payload: { message: string; url: string; attachments: Array<{ url: string; filename: string }> },
) => {
  const base = portal === 'teacher' ? '/teacher' : '/school';
  const res = await request<ApiResponse<ServiceRequest>>({
    url: `${base}/services/requests/${id}/submission`,
    method: 'PATCH',
    data: payload,
  });
  return res.data;
};

export type { Service, ServicePricing, ServiceRequest, ServiceRequestStatus };

import { request } from '../axios';
import type { ApiResponse } from '@/types/common';
import type {
  PublicService,
  PublicServiceRequestStatus,
  ServiceCatalog,
  ServiceCheckout,
  ServicePaymentStart,
} from '@/types/services';

export type CreateServiceRequestPayload = {
  serviceId: string;
  name: string;
  email: string;
  phone: string;
  country: string;
  details: string;
  requestUrl: string;
  attachments: File[];
};

export const listPublicServices = async () => {
  const res = await request<ApiResponse<ServiceCatalog>>({
    url: '/public/services',
    method: 'GET',
  });
  return res.data;
};

export const createPublicServiceRequest = async (payload: CreateServiceRequestPayload) => {
  const formData = new FormData();
  formData.append('serviceId', payload.serviceId);
  formData.append('name', payload.name);
  formData.append('email', payload.email);
  formData.append('phone', payload.phone);
  formData.append('country', payload.country);
  formData.append('details', payload.details);
  formData.append('requestUrl', payload.requestUrl);
  payload.attachments.forEach((file) => formData.append('attachments', file));
  const res = await request<ApiResponse<ServiceCheckout>>({
    url: '/public/services/requests',
    method: 'POST',
    data: formData,
    headers: { 'Content-Type': 'multipart/form-data' },
    timeout: 180_000,
  });
  return res.data;
};

export const getPublicServiceRequestStatus = async (payload: { reference: string; email: string }) => {
  const res = await request<ApiResponse<PublicServiceRequestStatus>>({
    url: '/public/services/requests/status',
    method: 'POST',
    data: payload,
  });
  return res.data;
};

export const verifyPublicServicePayment = async (payload: { reference: string; email: string }) => {
  const res = await request<ApiResponse<PublicServiceRequestStatus>>({
    url: '/public/services/requests/verify-payment',
    method: 'POST',
    data: payload,
  });
  return res.data;
};

export const startPublicServicePayment = async (payload: { reference: string; email: string; phone: string }) => {
  const res = await request<ApiResponse<ServicePaymentStart>>({
    url: '/public/services/requests/start-payment',
    method: 'POST',
    data: payload,
  });
  return res.data;
};

export const requestPublicServiceMeeting = async (payload: {
  reference: string;
  email: string;
  type: 'live_session' | 'physical_meetup';
}) => {
  const res = await request<ApiResponse<null>>({
    url: '/public/services/requests/meeting',
    method: 'POST',
    data: payload,
  });
  return res.data;
};

export const submitPublicServiceFeedback = async (
  reference: string,
  payload: { email: string; type: 'review' | 'complaint' | 'redo'; message: string; attachments: File[] },
) => {
  const formData = new FormData();
  formData.append('email', payload.email);
  formData.append('type', payload.type);
  formData.append('message', payload.message);
  payload.attachments.forEach((file) => formData.append('attachments', file));
  const res = await request<ApiResponse<PublicServiceRequestStatus>>({
    url: `/public/services/requests/${encodeURIComponent(reference)}/feedback`,
    method: 'POST',
    data: formData,
    headers: { 'Content-Type': 'multipart/form-data' },
    timeout: 180_000,
  });
  return res.data;
};

export type { PublicService };

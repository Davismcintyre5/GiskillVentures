import { request } from '../axios';
import type { ApiResponse } from '@/types/common';
import type {
  PublicService,
  PublicServiceRequestStatus,
  ServiceCatalog,
  ServiceCheckout,
} from '@/types/services';

export type CreateServiceRequestPayload = {
  serviceId: string;
  name: string;
  email: string;
  phone: string;
  country: string;
  details: string;
};

export const listPublicServices = async () => {
  const res = await request<ApiResponse<ServiceCatalog>>({
    url: '/public/services',
    method: 'GET',
  });
  return res.data;
};

export const createPublicServiceRequest = async (payload: CreateServiceRequestPayload) => {
  const res = await request<ApiResponse<ServiceCheckout>>({
    url: '/public/services/requests',
    method: 'POST',
    data: payload,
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

export type { PublicService };

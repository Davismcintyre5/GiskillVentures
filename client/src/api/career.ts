import { request } from './axios';
import type { ApiResponse, Paginated } from '@/types/common';
import type {
  CareerCheckout,
  CareerProfile,
  CareerRequest,
  CareerSettings,
} from '@/types/career';

export const registerCareerApplicant = async (data: {
  email: string;
  password: string;
  country: string;
  phone: string;
}) => {
  await request<ApiResponse<{ userId: string }>>({
    url: '/career/register',
    method: 'POST',
    data,
  });
};

export const activateCareerApplicant = async (token: string) => {
  const response = await request<ApiResponse<{ activated: boolean; welcomeEmailSent: boolean }>>({
    url: '/career/activate',
    method: 'POST',
    data: { token },
  });
  return response.data;
};

export const resendCareerActivation = async (email: string) => {
  const response = await request<ApiResponse<null>>({
    url: '/career/activation/resend',
    method: 'POST',
    data: { email },
  });
  return response.data;
};

export const getCareerSettings = async () => {
  const response = await request<ApiResponse<CareerSettings>>({
    url: '/career/settings',
    method: 'GET',
  });
  return response.data;
};

export const getCareerProfile = async () => {
  const response = await request<ApiResponse<CareerProfile>>({
    url: '/career/profile',
    method: 'GET',
  });
  return response.data;
};

export const updateCareerProfile = async (data: {
  fullName: string;
  country: string;
  phone: string;
  profession: string;
  skills: string[];
  links: CareerProfile['links'];
}) => {
  const response = await request<ApiResponse<CareerProfile>>({
    url: '/career/profile',
    method: 'PATCH',
    data,
  });
  return response.data;
};

export const uploadCareerCv = async (file: File) => {
  const formData = new FormData();
  formData.append('file', file);
  const response = await request<ApiResponse<CareerProfile>>({
    url: '/career/profile/cv',
    method: 'POST',
    data: formData,
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return response.data;
};

export const getCareerApplications = async (params: { page?: number; limit?: number } = {}) => {
  const response = await request<ApiResponse<Paginated<CareerRequest>>>({
    url: '/career/applications',
    method: 'GET',
    params,
  });
  return response.data;
};

export const createCareerApplication = async (message: string) => {
  const response = await request<ApiResponse<{ request: CareerRequest; checkout: CareerCheckout }>>({
    url: '/career/applications',
    method: 'POST',
    data: { message },
  });
  return response.data;
};

export const retryCareerApplicationPayment = async (requestId: string) => {
  const response = await request<ApiResponse<{ request: CareerRequest; checkout: CareerCheckout }>>({
    url: `/career/applications/${requestId}/retry`,
    method: 'POST',
  });
  return response.data;
};

export const verifyCareerApplicationPayment = async (reference: string) => {
  const response = await request<ApiResponse<CareerRequest>>({
    url: '/career/applications/verify',
    method: 'POST',
    data: { reference },
  });
  return response.data;
};

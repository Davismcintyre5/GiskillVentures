import { request } from '../axios';
import type { ApiResponse } from '@/types/common';

export interface AdmissionStatusResponse {
  isAdmitted: boolean;
  name: string;
  email: string;
  admissionNumber?: string;
  phone?: string;
  idNumber?: string;
  gender?: string;
  dateOfBirth?: string;
  address?: string;
  course?: any;
  depositRequiredCents?: number;
}

export const checkAdmissionStatus = async (ref: string) => {
  const res = await request<ApiResponse<AdmissionStatusResponse>>({
    url: `/public/admit-online/${encodeURIComponent(ref)}`,
    method: 'GET',
  });
  return res.data;
};

export const initiateAdmitPayment = async (
  ref: string, 
  phone: string, 
  details: { idNumber?: string; gender?: string; dateOfBirth?: string; address?: string }
) => {
  const res = await request<ApiResponse<{ paymentId: string; checkoutRequestId: string }>>({
    url: `/public/admit-online/${encodeURIComponent(ref)}/pay`,
    method: 'POST',
    data: { phone, ...details },
  });
  return res.data;
};

export const downloadAdmissionLetter = async (ref: string): Promise<Blob> => {
  const res = await request<Blob>({
    url: `/public/admit-online/${encodeURIComponent(ref)}/admission-letter`,
    method: 'GET',
    responseType: 'blob',
  });
  return res;
};
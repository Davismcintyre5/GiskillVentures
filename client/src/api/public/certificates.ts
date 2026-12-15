import { request } from '../axios';
import type { ApiResponse } from '@/types/common';

export interface CertificateVerification {
  valid: boolean;
  certificate?: {
    certificateNo: string;
    verificationId: string;
    recipientName: string;
    courseTitle: string;
    issuedAt: string | null;
  };
}

export const verifyCertificate = async (verificationId: string) => {
  const response = await request<ApiResponse<CertificateVerification>>({
    url: '/public/certificates/verify',
    method: 'GET',
    params: { verificationId },
  });
  return response.data;
};

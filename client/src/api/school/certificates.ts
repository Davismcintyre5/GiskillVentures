import { api, request } from '../axios';
import type { ApiResponse } from '@/types/common';

export interface CertificateRecord {
  _id: string;
  certificateNo: string;
  verificationId: string;
  trainee: { _id: string; name: string; admissionNumber: string };
  course: { _id: string; title: string };
  issuedAt: string;
  status: 'issued' | 'revoked';
  pdfUrl: string;
}

export interface IssuedCertificate {
  _id: string;
  certificateNo: string;
  verificationId: string;
  pdfUrl: string;
}

export const listCertificates = async () => {
  const res = await request<ApiResponse<CertificateRecord[]>>({ url: '/school/certificates', method: 'GET' });
  return res.data;
};

export const issueCertificate = async (payload: { traineeId: string; courseId: string }) => {
  const res = await request<ApiResponse<IssuedCertificate>>({ url: '/school/certificates', method: 'POST', data: payload });
  return res.data;
};

export const downloadCertificatePdf = async (certificateId: string): Promise<Blob> => {
  const res = await api.get(`/school/certificates/${certificateId}/pdf`, {
    responseType: 'blob',
  });
  return res.data;
};
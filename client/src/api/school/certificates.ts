import { api, request } from '../axios';
import type { ApiResponse } from '@/types/common';

export interface CertificateRecord {
  _id: string;
  certificateNo: string;
  verificationId: string;
  trainee: { _id: string; name: string; admissionNumber: string };
  course: { _id: string; title: string; feeCents?: number };
  enrollment: { feeAtEnrollmentCents: number; status: string; completedAt: string | null } | null;
  feeSummary: { expectedCents: number; paidCents: number; balanceCents: number };
  assessments: Array<{
    _id: string;
    type: string;
    title: string;
    score: number | null;
    maxScore: number;
    passed: boolean;
    feedback: string;
    assessedAt: string;
  }>;
  issuedAt: string | null;
  status: 'pending' | 'issued' | 'revoked';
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

export const releaseCertificate = async (certificateId: string) => {
  const res = await request<ApiResponse<IssuedCertificate>>({
    url: `/school/certificates/${certificateId}/release`,
    method: 'PATCH',
  });
  return res.data;
};

export const downloadCertificatePdf = async (certificateId: string): Promise<Blob> => {
  const res = await api.get(`/school/certificates/${certificateId}/pdf`, {
    responseType: 'blob',
  });
  return res.data;
};
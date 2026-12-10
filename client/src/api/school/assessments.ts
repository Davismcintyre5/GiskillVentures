import { request } from '../axios';
import type { ApiResponse } from '@/types/common';

export interface AssessmentRecord {
  _id: string;
  trainee: { _id: string; name: string; admissionNumber: string };
  course: { _id: string; title: string };
  type: 'practical' | 'theory';
  title: string;
  score: number | null;
  maxScore: number;
  passed: boolean;
  feedback: string;
  assessedAt: string;
  createdAt: string;
}

export interface CreatedAssessment {
  _id: string;
}

export interface RecordAssessmentPayload {
  traineeId: string;
  courseId: string;
  type: 'practical' | 'theory';
  title: string;
  score: number;
  maxScore: number;
  feedback?: string;
}

export const listAssessments = async (params?: { courseId?: string; traineeId?: string }) => {
  const res = await request<ApiResponse<AssessmentRecord[]>>({ url: '/school/assessments', method: 'GET', params });
  return res.data;
};

export const recordAssessment = async (payload: RecordAssessmentPayload) => {
  const res = await request<ApiResponse<CreatedAssessment>>({ url: '/school/assessments', method: 'POST', data: payload });
  return res.data;
};
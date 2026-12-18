import { request } from '@/api/axios';
import type { ApiResponse, ID } from '@/types/common';

export type LiveSessionStatus = 'scheduled' | 'live' | 'ended' | 'cancelled';

export type LiveSession = {
  _id: ID;
  course: { _id: ID; title: string } | ID;
  trainer?: { _id: ID; name: string; photoUrl: string } | ID;
  serviceRequest?: ID;
  serviceName?: string;
  title: string;
  description: string;
  roomName: string;
  scheduledAt: string;
  durationMinutes: number;
  expectedParticipants: number;
  status: LiveSessionStatus;
  startedAt: string | null;
  endedAt: string | null;
};

export type LiveSessionDraft = {
  courseId: ID;
  title: string;
  description: string;
  scheduledAt: string;
  durationMinutes: number;
};

export type CareerLiveSessionDraft = {
  bidId: ID;
  title: string;
  description: string;
  scheduledAt: string;
  durationMinutes: number;
};

export type LiveSessionToken = {
  token: string;
  url: string;
  roomName: string;
};

export type LiveSessionCourse = { _id: ID; title: string };

export const listLiveSessions = async (role: 'trainer' | 'trainee' | 'career') => {
  const response = await request<ApiResponse<LiveSession[]>>({
    url: `/${role === 'trainer' ? 'teacher' : role === 'career' ? 'career' : 'trainee'}/live-sessions`,
    method: 'GET',
  });
  return response.data;
};

export const getLiveSession = async (
  role: 'trainer' | 'trainee' | 'career' | 'customer',
  sessionId: ID,
  credentials?: { reference: string; email: string },
) => {
  const params = role === 'customer' ? credentials : undefined;
  const response = await request<ApiResponse<LiveSession>>({
    url: role === 'customer'
      ? `/public/services/live-sessions/${sessionId}`
      : `/${role === 'trainer' ? 'teacher' : role === 'career' ? 'career' : 'trainee'}/live-sessions/${sessionId}`,
    method: 'GET',
    params,
  });
  return response.data;
};

export const scheduleLiveSession = async (draft: LiveSessionDraft) => {
  const response = await request<ApiResponse<LiveSession>>({
    url: '/teacher/live-sessions',
    method: 'POST',
    data: draft,
  });
  return response.data;
};

export const scheduleCareerLiveSession = async (draft: CareerLiveSessionDraft) => {
  const response = await request<ApiResponse<LiveSession>>({
    url: '/career/live-sessions',
    method: 'POST',
    data: draft,
  });
  return response.data;
};

export const startLiveSession = async (sessionId: ID, role: 'trainer' | 'career' = 'trainer') => {
  const response = await request<ApiResponse<LiveSession>>({
    url: `/${role === 'career' ? 'career' : 'teacher'}/live-sessions/${sessionId}/start`,
    method: 'POST',
  });
  return response.data;
};

export const endLiveSession = async (sessionId: ID, role: 'trainer' | 'career' = 'trainer') => {
  const response = await request<ApiResponse<LiveSession>>({
    url: `/${role === 'career' ? 'career' : 'teacher'}/live-sessions/${sessionId}/end`,
    method: 'POST',
  });
  return response.data;
};

export const getLiveSessionToken = async (
  role: 'trainer' | 'trainee' | 'career' | 'customer',
  sessionId: ID,
  credentials?: { reference: string; email: string },
) => {
  const params = role === 'customer' ? credentials : undefined;
  const response = await request<ApiResponse<LiveSessionToken>>({
    url: role === 'trainer'
      ? `/teacher/live-sessions/${sessionId}/token`
      : role === 'career'
        ? `/career/live-sessions/${sessionId}/token`
        : role === 'customer'
          ? `/public/services/live-sessions/${sessionId}/token`
          : `/trainee/live-sessions/${sessionId}/join`,
    method: 'GET',
    params,
  });
  return response.data;
};

export const listTrainerCourses = async () => {
  const response = await request<ApiResponse<LiveSessionCourse[]>>({
    url: '/teacher/courses',
    method: 'GET',
  });
  return response.data;
};

import { request } from './axios';
import type { ApiResponse, Paginated } from '@/types/common';

export interface InAppNotification {
  _id: string;
  type: string;
  title: string;
  message: string;
  data: Record<string, unknown>;
  link: string;
  readAt: string | null;
  createdAt: string;
}

export const listInAppNotifications = async (endpoint: string) => {
  const response = await request<ApiResponse<Paginated<InAppNotification>>>({
    url: endpoint,
    method: 'GET',
    params: { limit: 100 },
  });
  return response.data;
};

export const getUnreadNotificationCount = async (endpoint: string) => {
  const response = await request<ApiResponse<{ count: number }>>({
    url: `${endpoint}/unread-count`,
    method: 'GET',
  });
  return response.data;
};

export const markInAppNotificationRead = async (endpoint: string, id: string) => {
  await request({ url: `${endpoint}/${id}/read`, method: 'PATCH' });
};

export const markAllInAppNotificationsRead = async (endpoint: string) => {
  await request({ url: `${endpoint}/read-all`, method: 'PATCH' });
};

export const deleteAllInAppNotifications = async (endpoint: string) => {
  await request({ url: `${endpoint}/all`, method: 'DELETE' });
};

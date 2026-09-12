import axiosInstance from './axiosConfig';
import { PageResponse } from '../types';

export interface Notification {
  id: number;
  title: string;
  content: string;
  type: 'INFO' | 'WARNING' | 'SUCCESS' | 'ERROR';
  isRead: boolean;
  link?: string;
  createdAt: string;
}

export const notificationApi = {
  getNotifications: async (params?: { page?: number; size?: number }): Promise<PageResponse<Notification>> => {
    const response = await axiosInstance.get('/notifications', { params });
    return response.data;
  },
  markAsRead: async (id: number): Promise<void> => {
    await axiosInstance.put(`/notifications/${id}/read`);
  },
  markAllAsRead: async (): Promise<void> => {
    await axiosInstance.put('/notifications/read-all');
  },
  getUnreadCount: async (): Promise<number> => {
    const response = await axiosInstance.get('/notifications/unread-count');
    return response.data;
  }
};

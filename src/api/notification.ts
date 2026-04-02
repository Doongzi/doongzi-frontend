import { apiClient } from './index';
import type {
  ApiEnvelope,
  NotificationListData,
  UnreadCountData,
  StreamTicketData,
} from '../types';

export const notificationAPI = {
  getNotifications: async (page = 1, size = 20): Promise<NotificationListData> => {
    const response = await apiClient.get<ApiEnvelope<NotificationListData>>(
      '/notifications/',
      { params: { page, size } },
    );
    if (response.data.data === null) {
      throw new Error('API response data is missing.');
    }
    return response.data.data;
  },

  getUnreadCount: async (): Promise<number> => {
    const response = await apiClient.get<ApiEnvelope<UnreadCountData>>(
      '/notifications/unread-count',
    );
    return response.data.data?.count ?? 0;
  },

  markAsRead: async (notificationId: string): Promise<void> => {
    await apiClient.patch(`/notifications/${notificationId}/read`);
  },

  deleteNotification: async (notificationId: string): Promise<void> => {
    await apiClient.delete(`/notifications/${notificationId}`);
  },

  issueStreamTicket: async (): Promise<string> => {
    const response = await apiClient.post<ApiEnvelope<StreamTicketData>>(
      '/notifications/stream-ticket',
    );
    if (response.data.data === null) {
      throw new Error('API response data is missing.');
    }
    return response.data.data.ticket;
  },
};

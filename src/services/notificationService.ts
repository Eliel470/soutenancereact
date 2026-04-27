import { api } from './api';

export interface Notification {
  id: string;
  user_id: string;
  title: string;
  message: string;
  type: 'info' | 'success' | 'warning' | 'error';
  is_read: boolean;
  created_at: string;
}

export const notificationService = {
  async getNotifications(): Promise<Notification[]> {
    return api.get('/notifications');
  },

  async markAsRead(id: string) {
    return api.put(`/notifications/${id}/read`, {});
  },

  async markAllAsRead() {
    return api.put('/notifications/read-all', {});
  }
};

import { UserProfile, UserRole } from '../types';
import { api } from './api';

export const userService = {
  async getAllUsers(): Promise<UserProfile[]> {
    return api.get('/admin/users');
  },

  async updateUserRole(userId: string, role: UserRole): Promise<void> {
    return api.put(`/admin/users/${userId}/role`, { role });
  },

  async verifyUser(userId: string, status: 'verified' | 'rejected'): Promise<void> {
    return api.put(`/admin/users/${userId}/verify`, { status });
  },

  async updateProfile(data: { nom: string; prenom: string; email: string; phone?: string; ifu?: string }): Promise<void> {
    return api.put('/auth/profile', data);
  },

  async updatePassword(data: { currentPassword: string; newPassword: string }): Promise<void> {
    return api.put('/auth/password', data);
  },

  async forgotPassword(email: string): Promise<{ message: string }> {
    return api.post('/auth/forgot-password', { email });
  },

  async resetPassword(data: any): Promise<{ message: string }> {
    return api.post('/auth/reset-password', data);
  },

  async sendMessage(receiver_id: string, hotel_id: string, content: string): Promise<void> {
    return api.post('/manager/messages', { receiver_id, hotel_id, content });
  },

  async getUserStats(userId: string): Promise<any> {
    return api.get(`/admin/users/${userId}/stats`);
  }
};

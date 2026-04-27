import { api } from './api';

export const statsService = {
  async getAdminStats(): Promise<{
    users: number;
    hotels: number;
    reservations: number;
    reviews: number;
    revenue: number;
  }> {
    return api.get('/admin/stats');
  },

  async getMonthlyAdminStats(): Promise<{
    month: string;
    bookings: number;
    revenue: number;
  }[]> {
    return api.get('/admin/monthly-stats');
  },

  async getDistributionStats(): Promise<{
    roles: { role: string; count: number }[];
    stars: { stars: number; count: number }[];
  }> {
    return api.get('/admin/distribution-stats');
  },

  async getManagerStats(managerId: string): Promise<{
    hotels: number;
    reservations: number;
    pending: number;
    revenue: number;
  }> {
    return api.get(`/manager/${managerId}/stats`);
  },

  async getAdvancedAnalytics(managerId: string): Promise<{
    occupancy: { nom: string; total_rooms: number; occupied_rooms: number }[];
    revenueHistory: { month: string; revenue: number; booking_count: number }[];
    topTypes: { type: string; count: number }[];
  }> {
    return api.get(`/manager/${managerId}/analytics`);
  },

  async getUserStats(userId: string): Promise<{
    total_reservations: number;
    finished_stays: number;
    confirmed_stays: number;
    total_nights: number;
  }> {
    return api.get(`/users/${userId}/stats`);
  }
};

import { api } from './api';

export const favoriteService = {
  async getFavorites() {
    return api.get('/favorites');
  },

  async toggleFavorite(hotelId: string) {
    return api.post(`/favorites/toggle`, { hotelId });
  },

  async isFavorite(hotelId: string) {
    const res = await api.get(`/favorites/check/${hotelId}`);
    return res.isFavorite;
  }
};

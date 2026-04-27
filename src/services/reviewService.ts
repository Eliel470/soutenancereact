import { Review } from '../types';
import { api } from './api';

export const reviewService = {
  async getHotelReviews(hotelId: string): Promise<Review[]> {
    return api.get(`/reviews/hotel/${hotelId}`);
  },

  async getHotelReviewsForAdmin(hotelId: string): Promise<Review[]> {
    return api.get(`/reviews/hotel/${hotelId}?admin=true`);
  },

  async updateVisibility(reviewId: string, visible: boolean): Promise<void> {
    return api.put(`/reviews/${reviewId}/visibility`, { visible });
  },

  async addReview(review: Omit<Review, 'id' | 'created_at' | 'nom' | 'prenom'>): Promise<string> {
    const res = await api.post('/reviews', review);
    return res.id;
  },

  async respondToReview(reviewId: string, response: string): Promise<void> {
    return api.put(`/reviews/${reviewId}/response`, { response });
  }
};

import { Hotel, Room } from '../types';
import { api } from './api';

export const hotelService = {
  async getHotels(params?: { 
    city?: string; 
    minPrice?: number; 
    maxPrice?: number; 
    checkin?: string; 
    checkout?: string;
    roomType?: string;
    stars?: number;
    search?: string;
  }): Promise<Hotel[]> {
    let url = '/hotels';
    if (params) {
      const searchParams = new URLSearchParams();
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined && value !== null && value !== '') {
          searchParams.append(key, String(value));
        }
      });
      const qs = searchParams.toString();
      if (qs) url += `?${qs}`;
    }
    return api.get(url);
  },

  async getHotelsAdmin(): Promise<Hotel[]> {
    return api.get('/admin/hotels');
  },

  async getManagerHotels(managerId: string): Promise<Hotel[]> {
    return api.get(`/manager/${managerId}/hotels`);
  },

  async getHotelById(id: string): Promise<Hotel | null> {
    try {
      return await api.get(`/hotels/${id}`);
    } catch (e) {
      return null;
    }
  },

  async getRooms(hotelId: string, params?: { checkin?: string, checkout?: string, all?: boolean }): Promise<Room[]> {
    let url = `/hotels/${hotelId}/rooms`;
    const searchParams = new URLSearchParams();
    if (params?.checkin) searchParams.append('checkin', params.checkin);
    if (params?.checkout) searchParams.append('checkout', params.checkout);
    if (params?.all) searchParams.append('all', 'true');
    
    const qs = searchParams.toString();
    if (qs) url += `?${qs}`;
    
    return api.get(url);
  },

  async createHotel(hotelData: any): Promise<{ id: string }> {
    return api.post('/hotels', hotelData);
  },

  async updateHotel(id: string, data: any): Promise<void> {
    return api.put(`/hotels/${id}`, data);
  },

  async deleteHotel(id: string): Promise<void> {
    return api.delete(`/hotels/${id}`);
  },

  async addRoom(hotelId: string, roomData: any): Promise<{ id: string }> {
    return api.post(`/hotels/${hotelId}/rooms`, roomData);
  },

  async updateRoom(hotelId: string, roomId: string, data: any): Promise<void> {
    return api.put(`/hotels/rooms/${roomId}`, data);
  },

  async deleteRoom(hotelId: string, roomId: string): Promise<void> {
    return api.delete(`/hotels/rooms/${roomId}`);
  }
};

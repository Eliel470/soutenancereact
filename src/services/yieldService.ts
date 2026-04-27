import { api } from './api';

export interface SpecialPrice {
  id: number;
  chambre_id: string;
  date_debut: string;
  date_fin: string;
  prix_nuit: number;
  priorite: number;
}

export const yieldService = {
  getRoomPrices: async (roomId: string): Promise<SpecialPrice[]> => {
    return api.get(`/yield/room/${roomId}`);
  },
  
  addPriceRule: async (data: Omit<SpecialPrice, 'id'>) => {
    return api.post('/yield', data);
  },
  
  deletePriceRule: async (id: number) => {
    return api.delete(`/yield/${id}`);
  }
};

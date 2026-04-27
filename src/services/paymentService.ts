import { api } from './api';
import { Payment } from '../types';

export const paymentService = {
  createPaymentIntent: async (amount: number, reservationData: any, currency: string = 'xof') => {
    return api.post('/pay/create-payment-intent', {
      amount,
      reservationData,
      currency
    });
  },
  
  confirmPayment: async (paymentIntentId: string, reservationData: any, provider: string = 'stripe', extraData: any = {}) => {
    return api.post('/pay/confirm-payment', {
      paymentIntentId,
      reservationData,
      provider,
      ...extraData
    });
  },

  getManagerTransactions: async (managerId: string): Promise<Payment[]> => {
    return api.get(`/pay/manager/${managerId}/transactions`);
  },

  refundReservation: async (reservationId: string, managerId: string) => {
    return api.post('/pay/refund', { reservationId, managerId });
  }
};

import { api } from './api';

export const paymentService = {
  createPaymentIntent: async (amount: number, reservationData: any, currency: string = 'xof') => {
    return api.post('/processing/create-payment-intent', {
      amount,
      reservationData,
      currency
    });
  },
  
  confirmPayment: async (paymentIntentId: string, reservationData: any, provider: string = 'stripe', extraData: any = {}) => {
    return api.post('/processing/confirm-payment', {
      paymentIntentId,
      reservationData,
      provider,
      ...extraData
    });
  }
};

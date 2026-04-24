import axios from 'axios';
import crypto from 'crypto';

interface CaurisPayConfig {
  apiKey: string;
  clientId: string;
  baseUrl: string;
}

export class CaurisPayService {
  private config: CaurisPayConfig;

  constructor() {
    this.config = {
      apiKey: process.env.CAURIS_API_KEY || '',
      clientId: process.env.CAURIS_CLIENT_ID || '',
      baseUrl: process.env.CAURIS_BASE_URL || 'http://liveapi.caurispay.com:10110/v1'
    };
  }

  private getHeaders() {
    const timestamp = Math.floor(Date.now() / 1000).toString();
    // In many cases "X-Secure-Version": "no" might not require a complex signature
    // The doc doesn't specify the hashing algorithm for the signature.
    // We'll use a placeholder or empty if "no" is used.
    
    return {
      'X-API-KEY': this.config.apiKey,
      'X-CLIENT-ID': this.config.clientId,
      'X-Secure-Version': 'no',
      'X-CLINET-TIMESTEMP': timestamp,
      'X-CLIENT-SIGNATURE': '', // Placeholder as algorithm not in doc
      'Content-Type': 'application/json'
    };
  }

  async initiatePayment(data: {
    amount: number;
    currency: string;
    customerMessage: string;
    merchantReference: string;
    operator: {
      countryCodeA2: string;
      operatorCode: string;
      type: string;
    };
    payer: {
      accountNumber: string;
      email: string;
      firstName: string;
      lastName: string;
      phoneNumber: string;
    };
  }) {
    try {
      const response = await axios.post(
        `${this.config.baseUrl}/v1/userrequest/makepayment`,
        {
          ...data,
          feesByPayer: 'no'
        },
        { headers: this.getHeaders() }
      );
      return response.data;
    } catch (error: any) {
      console.error('CaurisPay Initiation Error:', error.response?.data || error.message);
      throw new Error(error.response?.data?.message || 'Erreur lors de l\'initiation du paiement CaurisPay');
    }
  }

  async checkStatus(merchantReference: string, precessingReference: string) {
    try {
      const response = await axios.post(
        `${this.config.baseUrl}/v1/userrequest/checkpaymentstatus`,
        {
          merchantReference,
          precessingReference
        },
        { headers: this.getHeaders() }
      );
      return response.data;
    } catch (error: any) {
      console.error('CaurisPay Status Check Error:', error.response?.data || error.message);
      throw new Error(error.response?.data?.message || 'Erreur lors de la vérification du statut CaurisPay');
    }
  }
}

export const caurisPayService = new CaurisPayService();

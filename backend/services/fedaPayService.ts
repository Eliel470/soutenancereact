// @ts-ignore
import fedapay from 'fedapay';
const { FedaPay, Transaction } = fedapay;

export class FedaPayService {
  private initialized = false;

  private init() {
    if (this.initialized) return;
    const apiKey = process.env.FEDAPAY_SECRET_KEY || '';
    let environment = process.env.NODE_ENV === 'production' ? 'live' : 'sandbox';
    
    // Explicit environment detection based on key prefix
    if (apiKey.startsWith('sk_live_')) {
      environment = 'live';
    } else if (apiKey.startsWith('sk_test_') || apiKey.startsWith('sk_sandbox_')) {
      environment = 'sandbox';
    }

    if (!apiKey) {
      console.error('CRITICAL: FEDAPAY_SECRET_KEY is missing from environment variables!');
    } else {
      console.log(`[FedaPay] Initializing in ${environment.toUpperCase()} mode.`);
      console.log(`[FedaPay] Key starts with: ${apiKey.substring(0, 8)}... (Length: ${apiKey.length})`);
    }

    FedaPay.setApiKey(apiKey);
    FedaPay.setEnvironment(environment);
    this.initialized = true;
  }

  async createTransaction(data: {
    amount: number;
    description: string;
    mode?: string;
    account?: string;
    customer: {
      firstname: string;
      lastname: string;
      email: string;
      phone_number: {
        number: string;
        country: string;
      };
      address?: string;
      city?: string;
      country?: string;
    };
  }) {
    this.init();
    try {
      // Ensure amount is an integer (FedaPay requirement)
      const cleanAmount = Math.round(data.amount);
      
      // Sanitize phone number: keep only digits
      let cleanPhone = data.customer.phone_number.number.replace(/\D/g, '');
      
      // If it starts with a '+' (was removed by \D), or had a country code
      // We try to handle common scenarios
      if (data.customer.phone_number.country === 'bj') {
        // Benin number transition to 10 digits. If 8 digits, it might be an old format.
        // FedaPay usually expects the 8 or 10 digits local number if country is 'bj'.
        if (cleanPhone.startsWith('229')) {
          cleanPhone = cleanPhone.substring(3);
        }
        
        // If it's still empty or too short, use a more realistic 10-digit placeholder for Benin
        if (!cleanPhone || cleanPhone.length < 8) {
          cleanPhone = '0100000000'; // 10-digit default for BJ
        }
      }

      console.log(`[FedaPay] Creating transaction: ${cleanAmount} XOF for ${data.customer.email}`);
      console.log(`[FedePay] Original Phone: ${data.customer.phone_number.number}`);
      console.log(`[FedaPay] Sanitized Phone: ${cleanPhone}`);
      
      const transactionPayload = {
        description: data.description,
        amount: cleanAmount,
        currency: { iso: 'XOF' },
        callback_url: 'https://ais-dev-7gan5voyrkavaxfnupmedd-207305638781.europe-west2.run.app/reservations',
        // mode can be 'cc' for credit card or 'mtn,moov' etc.
        include: data.mode, 
        account: data.account,
        customer: {
          firstname: (data.customer.firstname || 'Client').substring(0, 50),
          lastname: (data.customer.lastname || 'Inconnu').substring(0, 50),
          email: data.customer.email || 'client@example.com',
          phone_number: {
            number: cleanPhone,
            country: data.customer.phone_number.country || 'bj'
          },
          // Optional address info for Card payments
          address: data.customer.address,
          city: data.customer.city,
          country: data.customer.country || 'bj'
        }
      };

      console.log('[FedaPay] Final Payload for Creation:', JSON.stringify(transactionPayload));

      const transaction = await Transaction.create(transactionPayload);

      const token = await transaction.generateToken();
      console.log(`[FedaPay] Transaction created successfully. ID: ${transaction.id}`);
      
      return {
        id: transaction.id,
        token: token.token,
        url: token.url
      };
    } catch (error: any) {
      console.error('FedaPay Transaction Creation Error:', error);
      
      let detail = '';
      if (error.hasErrors && error.errors) {
        detail = JSON.stringify(error.errors);
      } else if (error.errorMessage) {
        detail = error.errorMessage;
      }
      
      if (detail) console.error('FedaPay API Error Detail:', detail);
      
      let msg = error.message || 'Erreur lors de la création de la transaction FedaPay';
      if (msg.includes('401') || msg.toLowerCase().includes('unauthorized')) {
        msg = "Erreur d'authentification FedaPay (401). Vérifiez votre FEDAPAY_SECRET_KEY dans les paramètres (icône Engrenage en haut à droite).";
      } else if (msg.includes('400')) {
        msg = `Erreur 400 (Bad Request) : Les données envoyées sont invalides selon FedaPay. ${detail}`;
      }
      
      throw new Error(msg);
    }
  }

  async verifyTransaction(id: string) {
    this.init();
    try {
      const transaction = await Transaction.retrieve(id);
      return transaction.status === 'approved' || transaction.status === 'transferred';
    } catch (error: any) {
      console.error('FedaPay Verification Error:', error);
      return false;
    }
  }

  async refundTransaction(id: string) {
    this.init();
    try {
      console.log(`[FedaPay] Attempting to refund transaction: ${id}`);
      const transaction = await Transaction.retrieve(id);
      
      // Some versions of the SDK might have transaction.refund()
      // If not, we might need to use a different approach or check if the status allows it
      if (typeof transaction.refund === 'function') {
        const refund = await transaction.refund();
        return refund;
      } else {
        // Fallback or specific logic if needed
        // For now, let's assume it exists according to standard FedaPay PHP/Ruby SDKs (Node often follows)
        throw new Error("La méthode de remboursement n'est pas directement disponible dans cette version du SDK.");
      }
    } catch (error: any) {
      console.error('FedaPay Refund Error:', error);
      throw error;
    }
  }
}

export const fedaPayService = new FedaPayService();

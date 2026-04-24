// @ts-ignore
import fedapay from 'fedapay';
const { FedaPay, Transaction } = fedapay;

export class FedaPayService {
  private initialized = false;

  private init() {
    if (this.initialized) return;
    const apiKey = process.env.FEDAPAY_SECRET_KEY || '';
    const environment = process.env.NODE_ENV === 'production' ? 'live' : 'sandbox';
    console.log(`Initializing FedaPay with env: ${environment}, key exists: ${!!apiKey}`);
    FedaPay.setApiKey(apiKey);
    FedaPay.setEnvironment(environment);
    this.initialized = true;
  }

  async createTransaction(data: {
    amount: number;
    description: string;
    customer: {
      firstname: string;
      lastname: string;
      email: string;
      phone_number: {
        number: string;
        country: string;
      };
    };
  }) {
    this.init();
    try {
      const transaction = await Transaction.create({
        description: data.description,
        amount: data.amount,
        currency: { iso: 'XOF' },
        callback_url: 'https://ais-dev-7gan5voyrkavaxfnupmedd-207305638781.europe-west2.run.app/payment-success', // Placeholder
        customer: data.customer
      });

      const token = await transaction.generateToken();
      return {
        id: transaction.id,
        token: token.token,
        url: token.url
      };
    } catch (error: any) {
      console.error('FedaPay Transaction Creation Error:', error);
      throw new Error(error.message || 'Erreur lors de la création de la transaction FedaPay');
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
}

export const fedaPayService = new FedaPayService();

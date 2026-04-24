import React, { useState, useEffect } from 'react';
import { Smartphone, ShieldCheck, Loader2, CheckCircle2, XCircle } from 'lucide-react';
import { formatPrice } from '../lib/utils';
import { api } from '../services/api';

interface FedaPayCheckoutProps {
  amount: number;
  userDetails: {
    nom: string;
    prenom: string;
    email: string;
    phone?: string;
  };
  reservationData: any;
  onSuccess: (transactionId: string) => void;
  onCancel: () => void;
}

declare global {
  interface Window {
    FedaPay: any;
  }
}

export const FedaPayCheckout: React.FC<FedaPayCheckoutProps> = ({ 
  amount, 
  userDetails,
  reservationData,
  onSuccess, 
  onCancel 
}) => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const startPayment = async () => {
    setLoading(true);
    setError('');
    
    console.log(`Starting FedaPay payment for amount: ${amount}, endpoint: /pay/fedapay-create`);
    try {
      const transaction = await api.post('/pay/fedapay-create', {
        amount,
        userDetails,
        reservationData
      });

      if (window.FedaPay) {
        window.FedaPay.init({
          public_key: (import.meta as any).env.VITE_FEDAPAY_PUBLIC_KEY || '',
          transaction: {
            id: transaction.id,
            amount: amount,
            description: `Réservation chambre ${reservationData.chambre_id}`
          },
          customer: {
            firstname: userDetails.prenom,
            lastname: userDetails.nom,
            email: userDetails.email,
          },
          container: '#fedapay-button',
          onComplete: (obj: any) => {
            if (obj.reason === window.FedaPay.DIALOG_DISMISSED) {
                // User closed the modal without finish
                setLoading(false);
            } else if (obj.transaction.status === 'approved') {
              onSuccess(transaction.id);
            } else {
              setError('Le paiement n\'a pas été approuvé.');
              setLoading(false);
            }
          }
        });
        
        // Simulating a click logic if it doesn't open immediately,
        // but FedaPay usually binds to a button or has an open method.
        // The cdn script usually looks for data-fedapay-key or similar on elements,
        // but we can use the JS API.
        
        const widget = window.FedaPay.checkout({
            transaction: transaction.token,
            container: '#fedapay-container'
        });
        
        widget.open();
        
      } else {
        throw new Error('FedaPay SDK non chargé. Veuillez réessayer.');
      }
    } catch (err: any) {
      setError((err.message || 'Erreur lors de l’initiation du paiement') + ' [v1.3]');
      setLoading(false);
    }
  };

  return (
    <div className="bg-white rounded-2xl shadow-xl border border-slate-200 overflow-hidden max-w-md w-full mx-auto p-8 flex flex-col space-y-6">
      <div className="text-center space-y-2">
        <div className="w-16 h-16 bg-primary/10 text-primary rounded-full flex items-center justify-center mx-auto mb-4">
          <Smartphone className="w-8 h-8" />
        </div>
        <h2 className="text-xl font-bold text-slate-900 tracking-tight">FedaPay Mobile Money</h2>
        <p className="text-sm text-slate-500">Simple, rapide et sécurisé via FedaPay.</p>
      </div>

      <div className="bg-slate-50 p-4 rounded-xl flex items-center justify-between">
        <span className="text-xs font-black text-slate-400 uppercase tracking-widest">Total à payer</span>
        <span className="text-xl font-black text-primary">{formatPrice(amount)}</span>
      </div>

      {error && (
        <div className="p-4 bg-red-50 border border-red-100 rounded-xl text-red-600 text-[10px] font-black uppercase tracking-tight flex items-center gap-2">
          <XCircle className="w-4 h-4" /> {error}
        </div>
      )}

      <div className="flex items-center gap-3 p-4 bg-emerald-50 rounded-xl text-emerald-700 text-[10px] font-bold text-left uppercase tracking-tight">
        <ShieldCheck className="w-4 h-4 shrink-0" />
        <p>Paiement sécurisé par agrégation FedaPay. Vos fonds sont protégés.</p>
      </div>

      <div className="flex flex-col gap-3">
        <button
          onClick={startPayment}
          disabled={loading}
          className="w-full bg-primary text-white flex items-center justify-center gap-2 h-14 rounded-button font-black text-xs uppercase tracking-[0.2em] hover:bg-indigo-700 transition-all shadow-xl shadow-indigo-900/10 active:scale-95 disabled:opacity-50"
        >
          {loading ? (
            <>
              <Loader2 className="w-5 h-5 animate-spin" /> Initiation...
            </>
          ) : 'Payer avec FedaPay'}
        </button>
        <button
          onClick={onCancel}
          className="w-full text-slate-400 hover:text-slate-600 text-[10px] font-black uppercase tracking-widest transition-colors py-2"
        >
          Retour aux options
        </button>
      </div>
      
      <div id="fedapay-container"></div>
    </div>
  );
};

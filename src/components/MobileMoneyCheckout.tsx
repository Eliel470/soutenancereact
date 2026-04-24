import React from 'react';
import { usePaystackPayment } from 'react-paystack';
import { Smartphone, ShieldCheck } from 'lucide-react';
import { formatPrice } from '../lib/utils';

interface MobileMoneyCheckoutProps {
  amount: number;
  email: string;
  onSuccess: (reference: string) => void;
  onCancel: () => void;
}

export const MobileMoneyCheckout: React.FC<MobileMoneyCheckoutProps> = ({ 
  amount, 
  email, 
  onSuccess, 
  onCancel 
}) => {
  const config = {
    reference: (new Date()).getTime().toString(),
    email,
    amount: Math.round(amount), // Paystack for XOF/GHS/NGN usually uses lowest unit, but for XOF it's the amount itself
    publicKey: (import.meta as any).env.VITE_PAYSTACK_PUBLIC_KEY || '',
    currency: 'XOF',
  };

  const initializePayment = usePaystackPayment(config);

  const startPayment = () => {
    initializePayment({
      onSuccess: (response: any) => {
        onSuccess(response.reference);
      },
      onClose: () => {
        onCancel();
      }
    });
  };

  return (
    <div className="bg-white rounded-2xl shadow-xl border border-slate-200 overflow-hidden max-w-md w-full mx-auto">
      <div className="p-6 border-b border-slate-100 bg-emerald-50 flex items-center justify-between">
        <div className="flex items-center gap-3 text-slate-800">
          <Smartphone className="w-5 h-5 text-emerald-600" />
          <h2 className="font-semibold text-lg tracking-tight">Mobile Money</h2>
        </div>
        <div className="text-xl font-bold text-slate-900">{formatPrice(amount)}</div>
      </div>

      <div className="p-8 space-y-6 text-center">
        <div className="space-y-2">
          <h3 className="text-sm font-black text-slate-800 uppercase tracking-widest">Paiement Mobile</h3>
          <p className="text-xs text-slate-500 font-medium">
            Utilisez votre compte Mobile Money (MTN, Moov, Orange, etc.) via la passerelle Paystack.
          </p>
        </div>

        <div className="flex items-center gap-3 p-4 bg-emerald-50/50 rounded-xl text-emerald-700 text-[10px] font-bold text-left uppercase tracking-tight">
          <ShieldCheck className="w-4 h-4 shrink-0" />
          <p>Transaction sécurisée. Vos fonds sont protégés par le protocole Paystack.</p>
        </div>

        <div className="flex flex-col gap-3">
          <button
            onClick={startPayment}
            className="w-full bg-emerald-600 text-white flex items-center justify-center gap-2 h-14 rounded-button font-black text-xs uppercase tracking-[0.2em] hover:bg-emerald-700 transition-all shadow-xl shadow-emerald-900/10 active:scale-95"
          >
            Lancer le paiement Mobile
          </button>
          <button
            onClick={onCancel}
            className="w-full text-slate-400 hover:text-slate-600 text-[10px] font-black uppercase tracking-widest transition-colors py-2"
          >
            Retour aux options
          </button>
        </div>
      </div>
    </div>
  );
};

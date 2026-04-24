import React, { useState } from 'react';
import { useStripe, useElements, PaymentElement } from '@stripe/react-stripe-js';
import { motion, AnimatePresence } from 'motion/react';
import { Loader2, CreditCard, ShieldCheck, AlertCircle } from 'lucide-react';

import { formatPrice } from '../lib/utils';

interface CheckoutFormProps {
  amount: number;
  onSuccess: (paymentIntentId: string) => void;
  onCancel: () => void;
}

export const CheckoutForm: React.FC<CheckoutFormProps> = ({ amount, onSuccess, onCancel }) => {
  const stripe = useStripe();
  const elements = useElements();
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();

    if (!stripe || !elements) return;

    setLoading(true);
    setErrorMessage(null);

    const { error: submitError } = await elements.submit();
    if (submitError) {
      setErrorMessage(submitError.message || 'Une erreur est survenue');
      setLoading(false);
      return;
    }

    const { error, paymentIntent } = await stripe.confirmPayment({
      elements,
      redirect: 'if_required',
    });

    if (error) {
      setErrorMessage(error.message || 'Le paiement a échoué');
    } else if (paymentIntent && paymentIntent.status === 'succeeded') {
      onSuccess(paymentIntent.id);
    }

    setLoading(false);
  };

  return (
    <div className="bg-white rounded-2xl shadow-xl border border-slate-200 overflow-hidden max-w-md w-full mx-auto">
      <div className="p-6 border-b border-slate-100 bg-slate-50 flex items-center justify-between">
        <div className="flex items-center gap-3 text-slate-800">
          <CreditCard className="w-5 h-5 text-blue-600" />
          <h2 className="font-semibold text-lg">Paiement Sécurisé</h2>
        </div>
        <div className="text-xl font-bold text-slate-900">{formatPrice(amount)}</div>
      </div>

      <form onSubmit={handleSubmit} className="p-6 space-y-6">
        <PaymentElement />

        <AnimatePresence>
          {errorMessage && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="p-4 bg-red-50 border border-red-100 rounded-xl flex items-start gap-3 text-red-600 text-sm"
            >
              <AlertCircle className="w-5 h-5 shrink-0" />
              <p>{errorMessage}</p>
            </motion.div>
          )}
        </AnimatePresence>

        <div className="flex items-center gap-3 p-4 bg-blue-50/50 rounded-xl text-blue-700 text-xs">
          <ShieldCheck className="w-4 h-4 shrink-0" />
          <p>Tes informations de paiement sont cryptées et traitées en toute sécurité par Stripe.</p>
        </div>

        <div className="flex flex-col gap-3">
          <button
            type="submit"
            disabled={!stripe || loading}
            className="w-full bg-primary text-white flex items-center justify-center gap-2 h-12 rounded-button font-black text-xs uppercase tracking-widest hover:bg-indigo-700 disabled:opacity-50 transition-all shadow-xl shadow-indigo-900/10 active:scale-95"
          >
            {loading ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : (
              `Payer ${formatPrice(amount)}`
            )}
          </button>
          <button
            type="button"
            onClick={onCancel}
            disabled={loading}
            className="w-full text-slate-500 hover:text-slate-700 text-[10px] font-black uppercase tracking-widest transition-colors"
          >
            Annuler
          </button>
        </div>
      </form>
    </div>
  );
};

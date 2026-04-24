import React, { useState, useEffect } from 'react';
import { Smartphone, ShieldCheck, Loader2, CheckCircle2, XCircle } from 'lucide-react';
import { formatPrice } from '../lib/utils';
import { api } from '../services/api';

interface CaurisPayCheckoutProps {
  amount: number;
  userDetails: {
    nom: string;
    prenom: string;
    email: string;
  };
  reservationData: any;
  onSuccess: (merchantRef: string, precessingRef: string) => void;
  onCancel: () => void;
}

export const CaurisPayCheckout: React.FC<CaurisPayCheckoutProps> = ({ 
  amount, 
  userDetails,
  reservationData,
  onSuccess, 
  onCancel 
}) => {
  const [phone, setPhone] = useState('');
  const [operator, setOperator] = useState('BJMTN');
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState<'idle' | 'pending' | 'success' | 'error'>('idle');
  const [error, setError] = useState('');
  const [precessingRef, setPrecessingRef] = useState('');
  const [merchantRef, setMerchantRef] = useState('');

  const operators = [
    { code: 'BJMTN', name: 'MTN Bénin', color: 'bg-[#FFCC00]' },
    { code: 'BJMOOV', name: 'Moov Africa', color: 'bg-[#005CAD]' },
    { code: 'BJCELTIIS', name: 'Celtiis', color: 'bg-[#E30613]' }
  ];

  const handleInitiate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (phone.length < 13) {
      setError('Le numéro doit comporter l\'indicatif (229) et les 10 chiffres (ex: 22901...)');
      return;
    }
    setLoading(true);
    setError('');
    
    try {
      const response = await api.post('/payment/caurispay/initiate', {
        amount,
        phone,
        operatorCode: operator,
        userDetails,
        reservationData
      });

      setPrecessingRef(response.precessingReference);
      setMerchantRef(response.merchantReference);
      setStatus('pending');
    } catch (err: any) {
      setError(err.message || 'Erreur lors de l’initiation du paiement');
      setLoading(false);
    }
  };

  useEffect(() => {
    let interval: any;
    if (status === 'pending' && merchantRef && precessingRef) {
      interval = setInterval(async () => {
        try {
          const check = await api.post('/payment/caurispay/status', {
            merchantReference: merchantRef,
            precessingReference: precessingRef
          });

          if (check.status === 'SUCCESS') {
            setStatus('success');
            clearInterval(interval);
            onSuccess(merchantRef, precessingRef);
          } else if (check.status === 'FAILED' || check.status === 'REJECTED') {
            setStatus('error');
            setError('Le paiement a été rejeté ou a échoué.');
            clearInterval(interval);
            setLoading(false);
          }
        } catch (err) {
          console.error('Status check error:', err);
        }
      }, 5000); // Check every 5 seconds
    }

    return () => clearInterval(interval);
  }, [status, merchantRef, precessingRef, onSuccess]);

  if (status === 'pending') {
    return (
      <div className="bg-white rounded-2xl shadow-xl border border-slate-200 p-8 text-center space-y-6 max-w-md mx-auto">
        <div className="w-20 h-20 bg-indigo-50 text-primary rounded-full flex items-center justify-center mx-auto animate-pulse">
            <Loader2 className="w-10 h-10 animate-spin" />
        </div>
        <div className="space-y-2">
            <h3 className="text-xl font-black text-slate-800 uppercase tracking-tight">Validation en cours</h3>
            <p className="text-sm text-slate-500 font-medium">
                Veuillez confirmer la transaction sur votre téléphone ({phone}).
            </p>
        </div>
        <div className="p-4 bg-amber-50 rounded-xl border border-amber-100">
            <p className="text-[10px] font-black text-amber-700 uppercase tracking-widest text-center">
                Ne fermez pas cette fenêtre tant que le paiement n'est pas validé.
            </p>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-2xl shadow-xl border border-slate-200 overflow-hidden max-w-md w-full mx-auto max-h-[80vh] flex flex-col">
      <div className="p-6 border-b border-slate-100 bg-primary/5 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-3 text-slate-800">
          <Smartphone className="w-5 h-5 text-primary" />
          <h2 className="font-semibold text-lg tracking-tight">Mobile Money (Bénin)</h2>
        </div>
        <div className="text-xl font-bold text-slate-900">{formatPrice(amount)}</div>
      </div>

      <form onSubmit={handleInitiate} className="p-8 space-y-6 overflow-y-auto">
        {error && (
            <div className="p-4 bg-red-50 border border-red-100 rounded-xl text-red-600 text-[10px] font-black uppercase tracking-tight flex items-center gap-2">
                <XCircle className="w-4 h-4" /> {error}
            </div>
        )}

        <div className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-1">Opérateur</label>
            <div className="grid grid-cols-3 gap-2">
                {operators.map((op) => (
                    <button
                        key={op.code}
                        type="button"
                        onClick={() => setOperator(op.code)}
                        className={`p-3 rounded-xl border-2 transition-all flex flex-col items-center gap-2 ${
                            operator === op.code 
                            ? 'border-primary bg-primary/5' 
                            : 'border-slate-100 hover:border-slate-200'
                        }`}
                    >
                        <div className={`w-8 h-8 rounded-lg ${op.color} shadow-sm`} />
                        <span className="text-[8px] font-black uppercase tracking-tight">{op.name}</span>
                    </button>
                ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-1">Numéro de téléphone (avec indicatif + 10 chiffres)</label>
            <input 
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="Ex: 2290197000000"
                className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-primary/20 focus:outline-none font-bold text-sm"
            />
          </div>
        </div>

        <div className="flex items-center gap-3 p-4 bg-primary/5 rounded-xl text-primary text-[10px] font-bold text-left uppercase tracking-tight">
          <ShieldCheck className="w-4 h-4 shrink-0" />
          <p>Paiement sécurisé via CaurisPay Direct API.</p>
        </div>

        <div className="flex flex-col gap-3">
          <button
            type="submit"
            disabled={loading || !phone}
            className="w-full bg-primary text-white flex items-center justify-center gap-2 h-14 rounded-button font-black text-xs uppercase tracking-[0.2em] hover:bg-indigo-700 transition-all shadow-xl shadow-indigo-900/10 active:scale-95 disabled:opacity-50"
          >
            {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : 'Payer maintenant'}
          </button>
          <button
            type="button"
            onClick={onCancel}
            className="w-full text-slate-400 hover:text-slate-600 text-[10px] font-black uppercase tracking-widest transition-colors py-2"
          >
            Annuler
          </button>
        </div>
      </form>
    </div>
  );
};

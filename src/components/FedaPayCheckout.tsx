import React, { useState, useEffect, useRef } from 'react';
import { Smartphone, CreditCard, ShieldCheck, Loader2, CheckCircle2, XCircle } from 'lucide-react';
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
  const [timeLeft, setTimeLeft] = useState<number | null>(null);
  const [phone, setPhone] = useState(userDetails.phone || '');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'mobile' | 'card'>('mobile');
  const [showPhoneInput, setShowPhoneInput] = useState(!userDetails.phone);
  const widgetRef = useRef<any>(null);

  useEffect(() => {
    if (timeLeft === null) return;
    if (timeLeft <= 0) {
      setError("Session expirée. Veuillez relancer le paiement.");
      setLoading(false);
      setTimeLeft(null);

      // Close the FedaPay widget if it exists
      if (widgetRef.current && typeof widgetRef.current.close === 'function') {
        try {
          widgetRef.current.close();
        } catch (e) {
          console.error("Error closing FedaPay widget:", e);
        }
      }
      return;
    }

    const timer = setTimeout(() => {
      setTimeLeft(prev => (prev !== null ? prev - 1 : null));
    }, 1000);

    return () => clearTimeout(timer);
  }, [timeLeft]);

  const startPayment = async () => {
    if (!phone || phone.length < 8) {
      setError("Un numéro de téléphone valide est requis pour continuer.");
      setShowPhoneInput(true);
      return;
    }

    if (paymentMethod === 'card' && (!address || !city)) {
      setError("L'adresse et la ville sont requises pour un paiement par carte.");
      return;
    }

    setLoading(true);
    setError('');
    setTimeLeft(60); // Start 1 minute countdown
    
    console.log(`Starting FedaPay payment for amount: ${amount}, method: ${paymentMethod}`);
    try {
      const response = await api.post('/pay/fedapay-create', {
        amount,
        userDetails: { 
          ...userDetails, 
          phone,
          address,
          city,
          country: 'bj' // Default to Benin for now, could be made dynamic
        },
        reservationData,
        mode: paymentMethod === 'card' ? 'cc' : 'mtn,moov,airtel' // Suggest modes to backend
      });

      if (window.FedaPay) {
        console.log('FedaPay SDK detected. Keys:', Object.keys(window.FedaPay));
        
        // Configuration de base
        const config = {
          public_key: (import.meta as any).env.VITE_FEDAPAY_PUBLIC_KEY || '',
          environment: (import.meta as any).env.VITE_FEDAPAY_PUBLIC_KEY?.startsWith('pk_live_') ? 'live' : 'sandbox',
          transaction: response.token,
          container: '#fedapay-container',
          onComplete: (obj: any) => {
            console.log('FedaPay Transaction Completed:', obj);
            if (obj.transaction && obj.transaction.status === 'approved') {
              setTimeLeft(null);
              onSuccess(obj.transaction.id);
            } else if (obj.reason === 'DIALOG_DISMISSED') {
              setTimeLeft(null);
              setLoading(false);
            }
          }
        };

        // Try different ways to open FedaPay based on JS SDK version
        try {
          if (typeof window.FedaPay.checkout === 'function') {
            const widget = window.FedaPay.checkout(config);
            widgetRef.current = widget;
            widget.open();
          } else if (typeof window.FedaPay.init === 'function') {
            // Some versions use init to get the widget
            const widget = window.FedaPay.init(config);
            widgetRef.current = widget;
            if (widget && typeof widget.open === 'function') {
              widget.open();
            } else {
              // Standard version might just need open if init was called
              console.log('Init called, but no widget returned or no open(). Trying open() directly.');
              if (typeof window.FedaPay.open === 'function') {
                 window.FedaPay.open();
              }
            }
          } else {
            throw new Error("Impossible d'initialiser le widget FedaPay (méthodes manquantes).");
          }
        } catch (sdkErr: any) {
          console.error('SDK Trigger Error:', sdkErr);
          throw new Error('Erreur lors du lancement du widget de paiement : ' + sdkErr.message);
        }
        
      } else {
        throw new Error('FedaPay SDK non chargé. Veuillez vérifier votre connexion internet et recharger la page.');
      }
    } catch (err: any) {
      console.error('Payment Error caught in UI:', err);
      let errMsg = err.message || 'Erreur lors de l’initiation du paiement';
      
      if (errMsg.includes('401')) {
        errMsg = "Erreur 401 : Authentification échouée. Veuillez vérifier la FEDAPAY_SECRET_KEY dans les paramètres du projet.";
      }
      
      setError(errMsg);
      setLoading(false);
    }
  };

  return (
    <div className="bg-white rounded-2xl shadow-xl border border-slate-200 overflow-hidden max-w-md w-full mx-auto p-8 flex flex-col space-y-6">
      <div className="text-center space-y-2">
        <div className="w-16 h-16 bg-primary/10 text-primary rounded-full flex items-center justify-center mx-auto mb-4">
          {paymentMethod === 'mobile' ? <Smartphone className="w-8 h-8" /> : <CreditCard className="w-8 h-8" />}
        </div>
        <h2 className="text-xl font-bold text-slate-900 tracking-tight">Paiement avec FedaPay</h2>
        <p className="text-sm text-slate-500">Mobile Money et Cartes Bancaires. Simple et sécurisé.</p>
      </div>

      <div className="bg-slate-50 p-4 rounded-xl flex items-center justify-between">
        <span className="text-xs font-black text-slate-400 uppercase tracking-widest">Total à payer</span>
        <span className="text-xl font-black text-primary">{formatPrice(amount)}</span>
      </div>

      <div className="flex bg-slate-100 p-1 rounded-xl gap-1">
        <button 
          onClick={() => setPaymentMethod('mobile')}
          className={`flex-1 py-3 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all ${paymentMethod === 'mobile' ? 'bg-white text-primary shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
        >
          Mobile Money
        </button>
        <button 
          onClick={() => setPaymentMethod('card')}
          className={`flex-1 py-3 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all ${paymentMethod === 'card' ? 'bg-white text-primary shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
        >
          Carte Bancaire
        </button>
      </div>

      <div className="space-y-4">
        <div className="flex flex-col gap-2">
          <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-1">Numéro de téléphone</label>
          <div className="relative group">
            <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-slate-400 group-focus-within:text-primary transition-colors">
              <Smartphone className="w-4 h-4" />
            </div>
            <input 
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="Ex: 01 02 03 04 05"
              className="w-full pl-10 pr-4 py-3 bg-white border border-slate-200 rounded-xl text-sm font-bold focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition-all"
            />
          </div>
          <p className="text-[9px] text-slate-400 font-medium px-1">
            {paymentMethod === 'mobile' ? 'Numéro pour recevoir la validation USSD.' : 'Numéro de contact pour le reçu.'}
          </p>
        </div>

        {paymentMethod === 'card' && (
          <div className="grid grid-cols-2 gap-3 animate-in fade-in slide-in-from-top-2 duration-300">
            <div className="flex flex-col gap-2">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-1">Adresse</label>
              <input 
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="Rue, Quartier..."
                className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl text-sm font-bold focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition-all"
              />
            </div>
            <div className="flex flex-col gap-2">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-1">Ville</label>
              <input 
                type="text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="Ex: Cotonou"
                className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl text-sm font-bold focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition-all"
              />
            </div>
          </div>
        )}
      </div>

      {timeLeft !== null && timeLeft > 0 && (
        <div className="flex items-center justify-center gap-2 py-2 px-4 bg-amber-50 border border-amber-100 rounded-xl">
          <div className="relative flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2 w-2 bg-amber-500"></span>
          </div>
          <span className="text-[10px] font-black text-amber-700 uppercase tracking-widest leading-none">
            La session expire dans {timeLeft} secondes
          </span>
        </div>
      )}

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
          onClick={() => {
            setTimeLeft(null);
            onCancel();
          }}
          className="w-full text-slate-400 hover:text-slate-600 text-[10px] font-black uppercase tracking-widest transition-colors py-2"
        >
          Retour aux options
        </button>
      </div>
      
      <div id="fedapay-container"></div>
    </div>
  );
};

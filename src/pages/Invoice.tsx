import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { reservationService } from '../services/reservationService';
import { Reservation } from '../types';
import { Loader2, Printer, Hotel, MapPin, Phone } from 'lucide-react';
import { format, differenceInDays } from 'date-fns';
import { fr } from 'date-fns/locale';
import { formatPrice } from '../lib/utils';

const Invoice: React.FC = () => {
  const { reservationId } = useParams<{ reservationId: string }>();
  const [reservation, setReservation] = useState<Reservation | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchRes = async () => {
      if (!reservationId) return;
      try {
        const res = await reservationService.getUserReservations(''); // This is a bit problematic as it gets all. 
        // Better add a specific getReservationById service.
        const found = res.find(r => r.id === reservationId);
        setReservation(found || null);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchRes();
  }, [reservationId]);

  if (loading) return <div className="p-20 text-center"><Loader2 className="h-8 w-8 animate-spin mx-auto" /></div>;
  if (!reservation) return <div className="p-20 text-center">Facture non trouvée.</div>;

  const days = differenceInDays(new Date(reservation.date_depart), new Date(reservation.date_arrivee));
  const totalDays = days <= 0 ? 1 : days;
  const totalAmount = totalDays * (reservation.chambre_prix || 0);

  return (
    <div className="max-w-4xl mx-auto p-10 bg-white min-h-screen">
      <div className="flex justify-between items-start border-b-2 border-primary pb-10 mb-10">
        <div className="space-y-4">
          <div className="flex items-center gap-2">
            <div className="bg-primary p-2 rounded-lg">
              <Hotel className="h-8 w-8 text-white" />
            </div>
            <span className="text-3xl font-black text-text-main">HôteEase</span>
          </div>
          <div className="text-sm text-text-muted space-y-1">
            <p className="font-bold">HôteEase Booking Bénin</p>
            <p>Cotonou, République du Bénin</p>
            <p>Contact: +229 00 00 00 00</p>
            <p>Email: contact@hoteease.bj</p>
          </div>
        </div>
        <div className="text-right space-y-2">
          <h1 className="text-4xl font-black text-text-main uppercase">Facture</h1>
          <p className="text-sm font-bold text-text-muted">N° INV-{reservation.id?.substring(0, 8)}</p>
          <p className="text-sm text-text-muted">Date: {format(new Date(), 'dd MMMM yyyy', { locale: fr })}</p>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-20 mb-16">
        <div className="space-y-4">
          <h2 className="text-xs font-black text-text-muted uppercase tracking-widest border-b pb-2">Facturé à :</h2>
          <div className="text-sm space-y-1">
            <p className="text-lg font-bold">{reservation.client_prenom} {reservation.client_nom}</p>
            <p className="text-text-muted">Client HôteEase</p>
          </div>
        </div>
        <div className="space-y-4">
          <h2 className="text-xs font-black text-text-muted uppercase tracking-widest border-b pb-2">Établissement :</h2>
          <div className="text-sm space-y-1">
            <p className="text-lg font-bold">{reservation.hotel_nom}</p>
            <div className="flex items-center gap-1 text-text-muted">
              <MapPin className="h-3 w-3" />
              <span>{reservation.hotel_adresse || 'Bénin'}</span>
            </div>
          </div>
        </div>
      </div>

      <table className="w-full mb-16">
        <thead>
          <tr className="bg-bg-base">
            <th className="px-6 py-4 text-left text-xs font-black text-text-muted uppercase tracking-widest">Description</th>
            <th className="px-6 py-4 text-center text-xs font-black text-text-muted uppercase tracking-widest">Prix Unitaire</th>
            <th className="px-6 py-4 text-center text-xs font-black text-text-muted uppercase tracking-widest">Nuits</th>
            <th className="px-6 py-4 text-right text-xs font-black text-text-muted uppercase tracking-widest">Total</th>
          </tr>
        </thead>
        <tbody className="divide-y border-b">
          <tr>
            <td className="px-6 py-8">
              <p className="font-bold text-text-main">{reservation.chambre_type}</p>
              <p className="text-xs text-text-muted">Séjour du {format(new Date(reservation.date_arrivee), 'dd/MM/yyyy')} au {format(new Date(reservation.date_depart), 'dd/MM/yyyy')}</p>
            </td>
            <td className="px-6 py-8 text-center font-medium">{formatPrice(reservation.chambre_prix || 0)}</td>
            <td className="px-6 py-8 text-center font-medium">{totalDays}</td>
            <td className="px-6 py-8 text-right font-bold text-lg">{formatPrice(totalAmount)}</td>
          </tr>
        </tbody>
      </table>

      <div className="flex justify-end mb-20">
        <div className="w-64 space-y-3">
          <div className="flex justify-between text-sm">
            <span className="text-text-muted font-medium">Sous-total :</span>
            <span className="font-bold">{formatPrice(totalAmount)}</span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-text-muted font-medium">TVA (0%) :</span>
            <span className="font-bold">0 XOF</span>
          </div>
          <div className="flex justify-between items-center pt-4 border-t-2 border-text-main">
            <span className="text-lg font-black uppercase">Total :</span>
            <span className="text-2xl font-black text-primary">{formatPrice(totalAmount)}</span>
          </div>
        </div>
      </div>

      <div className="border-t pt-10 text-center space-y-4">
        <p className="text-xs text-text-muted italic">Merci d'avoir choisi HôteEase pour votre séjour au Bénin. À bientôt !</p>
        <div className="flex justify-center gap-6 print:hidden">
            <button 
              onClick={() => window.print()}
              className="flex items-center gap-2 px-8 py-3 bg-primary text-white rounded-button font-black text-xs uppercase tracking-widest hover:bg-indigo-700 transition-all shadow-xl shadow-indigo-900/10"
            >
              <Printer className="h-4 w-4" /> Imprimer la facture
            </button>
            <button 
              onClick={() => window.close()}
              className="flex items-center gap-2 px-8 py-3 border border-border-base text-text-muted rounded-button font-black text-xs uppercase tracking-widest hover:bg-gray-50 transition-all"
            >
              Fermer
            </button>
        </div>
      </div>
    </div>
  );
};

export default Invoice;

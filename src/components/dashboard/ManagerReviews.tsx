import React, { useState, useEffect } from 'react';
import { reviewService } from '../../services/reviewService';
import { Review } from '../../types';
import { Star, MessageSquare, Send, Loader2, Check } from 'lucide-react';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';
import { toast } from 'react-hot-toast';

interface ManagerReviewsProps {
  hotelId: string;
}

const ManagerReviews: React.FC<ManagerReviewsProps> = ({ hotelId }) => {
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [respondingTo, setRespondingTo] = useState<string | null>(null);
  const [response, setResponse] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const fetchReviews = async () => {
    try {
      const data = await reviewService.getHotelReviews(hotelId);
      setReviews(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReviews();
  }, [hotelId]);

  const handleRespond = async (reviewId: string) => {
    if (!response.trim()) return;
    setSubmitting(true);
    try {
      await reviewService.respondToReview(reviewId, response);
      toast.success("Réponse envoyée");
      setRespondingTo(null);
      setResponse('');
      fetchReviews();
    } catch (err) {
      toast.error("Erreur lors de l'envoi");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center py-20">
        <Loader2 className="h-8 w-8 animate-spin text-primary opacity-20" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center bg-white p-6 rounded-3xl border border-border-base shadow-sm">
        <div className="flex items-center gap-4">
          <div className="p-3 bg-primary/5 text-primary rounded-2xl">
            <MessageSquare className="h-5 w-5" />
          </div>
          <div>
            <h3 className="text-sm font-black text-text-main uppercase tracking-tight">Gestion des Avis</h3>
            <p className="text-[10px] text-text-muted font-medium italic">Répondez aux retours de vos clients</p>
          </div>
        </div>
        <div className="text-right">
          <p className="text-[10px] font-black text-text-muted uppercase tracking-widest mb-1">Moyenne</p>
          <p className="text-xl font-black text-text-main">
            {reviews.length > 0 ? (reviews.reduce((acc, r) => acc + (r.note || 0), 0) / reviews.length).toFixed(1) : 'N/A'}/5
          </p>
        </div>
      </div>

      <div className="grid gap-6">
        {reviews.length === 0 ? (
          <div className="bg-white p-20 rounded-[3rem] text-center border-border-base border">
            <p className="text-xs text-text-muted font-black uppercase tracking-widest">Aucun avis pour cet hôtel.</p>
          </div>
        ) : (
          reviews.map((review) => (
            <div key={review.id} className="bg-white border border-border-base rounded-[2.5rem] overflow-hidden flex flex-col shadow-sm">
              <div className="p-8 space-y-6">
                <div className="flex justify-between items-start">
                  <div className="flex items-center gap-4">
                    <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center text-primary font-black text-xs">
                      {review.prenom?.[0]}{review.nom?.[0]}
                    </div>
                    <div>
                      <h4 className="text-sm font-black text-text-main leading-tight">{review.prenom} {review.nom}</h4>
                      <div className="flex items-center gap-1 mt-1">
                        {[1, 2, 3, 4, 5].map((s) => (
                          <Star key={s} className={`h-3 w-3 ${s <= (review.note || 0) ? 'fill-amber-400 text-amber-400' : 'text-gray-200'}`} />
                        ))}
                      </div>
                    </div>
                  </div>
                  <span className="text-[9px] font-black text-text-muted uppercase tracking-widest">
                    {review.created_at ? format(new Date(review.created_at), 'dd MMMM yyyy', { locale: fr }) : ''}
                  </span>
                </div>

                <p className="text-sm text-text-main font-medium leading-relaxed italic">
                  "{review.comment}"
                </p>

                {review.reponse_gerant ? (
                  <div className="bg-emerald-50 rounded-2xl p-6 border border-emerald-100 flex gap-4">
                    <div className="p-2 bg-white rounded-lg text-emerald-600 h-fit shadow-sm">
                      <Check className="h-3 w-3" />
                    </div>
                    <div className="space-y-1">
                      <p className="text-[9px] font-black text-emerald-700 uppercase tracking-widest">Votre réponse</p>
                      <p className="text-xs text-emerald-800 font-medium italic">"{review.reponse_gerant}"</p>
                    </div>
                  </div>
                ) : (
                  <div className="pt-2">
                    {respondingTo === review.id ? (
                      <div className="space-y-3 animate-in slide-in-from-top-2 duration-300">
                        <textarea 
                          autoFocus
                          value={response}
                          onChange={(e) => setResponse(e.target.value)}
                          placeholder="Écrivez votre réponse professionnelle..."
                          className="w-full p-4 bg-gray-50 border border-border-base rounded-2xl text-xs font-medium focus:ring-2 focus:ring-primary/20 outline-none transition-all h-24"
                        />
                        <div className="flex justify-end gap-2">
                          <button 
                            onClick={() => setRespondingTo(null)}
                            className="px-4 py-2 text-[10px] font-black text-text-muted uppercase tracking-widest hover:text-text-main"
                          >
                            Annuler
                          </button>
                          <button 
                            onClick={() => handleRespond(review.id)}
                            disabled={submitting || !response.trim()}
                            className="flex items-center gap-2 px-6 py-2 bg-primary text-white rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-900/10 disabled:opacity-50"
                          >
                            {submitting ? <Loader2 className="h-3 w-3 animate-spin" /> : <><Send className="h-3 w-3" /> Envoyer</>}
                          </button>
                        </div>
                      </div>
                    ) : (
                      <button 
                        onClick={() => setRespondingTo(review.id)}
                        className="text-[10px] font-black text-primary uppercase tracking-widest flex items-center gap-2 hover:translate-x-1 transition-all"
                      >
                        <MessageSquare className="h-3 w-3" /> Répondre à ce commentaire
                      </button>
                    )}
                  </div>
                )}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default ManagerReviews;

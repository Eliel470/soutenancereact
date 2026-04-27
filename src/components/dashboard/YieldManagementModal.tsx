import React, { useState, useEffect } from 'react';
import { yieldService, SpecialPrice } from '../../services/yieldService';
import { Room } from '../../types';
import { formatPrice } from '../../lib/utils';
import { X, Plus, Trash2, Tag, Calendar, Loader2 } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { toast } from 'react-hot-toast';

interface YieldManagementModalProps {
  isOpen: boolean;
  onClose: () => void;
  room: Room;
}

const YieldManagementModal: React.FC<YieldManagementModalProps> = ({ isOpen, onClose, room }) => {
  const [prices, setPrices] = useState<SpecialPrice[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [formData, setFormData] = useState({
    date_debut: '',
    date_fin: '',
    prix_nuit: room.prix,
    priorite: 1
  });

  const fetchPrices = async () => {
    setLoading(true);
    try {
      const data = await yieldService.getRoomPrices(room.id);
      setPrices(data);
    } catch (err) {
      console.error(err);
      toast.error("Erreur lors de la récupération des tarifs");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      fetchPrices();
      setFormData(prev => ({ ...prev, prix_nuit: room.prix }));
    }
  }, [isOpen, room.id]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await yieldService.addPriceRule({
        chambre_id: room.id,
        ...formData
      });
      toast.success("Règle de tarification ajoutée");
      fetchPrices();
      setFormData({
        date_debut: '',
        date_fin: '',
        prix_nuit: room.prix,
        priorite: 1
      });
    } catch (err) {
      console.error(err);
      toast.error("Erreur lors de l'ajout");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: number) => {
    try {
      await yieldService.deletePriceRule(id);
      toast.success("Règle supprimée");
      fetchPrices();
    } catch (err) {
      console.error(err);
      toast.error("Erreur lors de la suppression");
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center p-4">
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-text-main/60 backdrop-blur-sm"
          />
          <motion.div 
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            className="relative w-full max-w-2xl bg-white rounded-[2.5rem] shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
          >
            <div className="px-10 py-8 border-b border-border-base flex justify-between items-center bg-bg-base/50">
              <div className="space-y-1">
                <h2 className="text-xl font-black text-text-main tracking-tight uppercase">Yield Management</h2>
                <p className="text-[10px] text-text-muted font-black uppercase tracking-widest">Chambre {room.numero} - {room.type}</p>
              </div>
              <button onClick={onClose} className="p-2 hover:bg-white rounded-full transition-colors">
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="p-10 overflow-y-auto space-y-10">
              {/* Form to add new rule */}
              <div className="bg-indigo-50/50 border border-indigo-100 rounded-3xl p-6 space-y-6">
                <h3 className="text-xs font-black text-indigo-900 uppercase tracking-widest flex items-center gap-2">
                  <Plus className="h-4 w-4" /> Ajouter une période de tarification
                </h3>
                <form onSubmit={handleSubmit} className="grid md:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-black text-indigo-400 uppercase tracking-widest px-1">Début</label>
                    <input 
                      required
                      type="date"
                      value={formData.date_debut}
                      onChange={(e) => setFormData({...formData, date_debut: e.target.value})}
                      className="w-full px-4 py-2.5 bg-white border border-indigo-100 rounded-xl text-xs font-bold focus:ring-2 focus:ring-indigo-500/20 outline-none"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-black text-indigo-400 uppercase tracking-widest px-1">Fin</label>
                    <input 
                      required
                      type="date"
                      value={formData.date_fin}
                      onChange={(e) => setFormData({...formData, date_fin: e.target.value})}
                      className="w-full px-4 py-2.5 bg-white border border-indigo-100 rounded-xl text-xs font-bold focus:ring-2 focus:ring-indigo-500/20 outline-none"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-black text-indigo-400 uppercase tracking-widest px-1">Prix par nuit (XOF)</label>
                    <input 
                      required
                      type="number"
                      value={formData.prix_nuit}
                      onChange={(e) => setFormData({...formData, prix_nuit: Number(e.target.value)})}
                      className="w-full px-4 py-2.5 bg-white border border-indigo-100 rounded-xl text-xs font-bold focus:ring-2 focus:ring-indigo-500/20 outline-none"
                    />
                  </div>
                  <div className="flex items-end">
                    <button 
                      type="submit"
                      disabled={submitting}
                      className="w-full h-[42px] bg-indigo-600 text-white rounded-xl font-black text-[10px] uppercase tracking-widest hover:bg-indigo-700 transition-all disabled:opacity-50"
                    >
                      {submitting ? <Loader2 className="h-4 w-4 animate-spin mx-auto" /> : "Appliquer le tarif"}
                    </button>
                  </div>
                </form>
              </div>

              {/* List of active rules */}
              <div className="space-y-4">
                <h3 className="text-xs font-black text-text-main uppercase tracking-widest flex items-center gap-2">
                  <Tag className="h-4 w-4 text-primary" /> Tarifs Planifiés
                </h3>
                <div className="space-y-3">
                  {loading ? (
                    <div className="flex justify-center py-10">
                      <Loader2 className="h-6 w-6 animate-spin text-primary opacity-20" />
                    </div>
                  ) : prices.length === 0 ? (
                    <p className="text-xs text-text-muted italic text-center py-6 bg-gray-50 rounded-2xl">
                      Aucune tarification spéciale activée pour cette chambre.
                    </p>
                  ) : (
                    prices.map((p) => (
                      <div key={p.id} className="flex items-center justify-between p-4 bg-white border border-border-base rounded-2xl hover:border-primary/30 transition-all group">
                        <div className="flex items-center gap-4">
                          <div className="p-2 bg-primary/5 rounded-xl text-primary">
                            <Calendar className="h-4 w-4" />
                          </div>
                          <div className="space-y-0.5">
                            <p className="text-xs font-black text-text-main">
                              {new Date(p.date_debut).toLocaleDateString('fr-FR')} - {new Date(p.date_fin).toLocaleDateString('fr-FR')}
                            </p>
                            <p className="text-[10px] font-black text-emerald-600 uppercase tracking-widest">
                              {formatPrice(p.prix_nuit)} / nuit
                            </p>
                          </div>
                        </div>
                        <button 
                          onClick={() => handleDelete(p.id)}
                          className="p-2 text-text-muted hover:text-red-500 rounded-lg hover:bg-red-50 transition-all opacity-0 group-hover:opacity-100"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>

            <div className="p-8 border-t border-border-base bg-gray-50/50">
               <p className="text-[10px] text-text-muted text-center font-medium leading-relaxed italic">
                Note: Les tarifs spéciaux s'appliqueront automatiquement lors des recherches clients incluant ces dates.
                En cas de chevauchement, le tarif avec le prix le plus élevé (ou la priorité la plus haute) sera appliqué.
               </p>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};

export default YieldManagementModal;

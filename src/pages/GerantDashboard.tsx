import React, { useEffect, useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { hotelService } from '../services/hotelService';
import { reservationService } from '../services/reservationService';
import { statsService } from '../services/statsService';
import { Hotel as HotelType, Reservation } from '../types';
import { 
  Building2, 
  Activity,
  Plus, 
  Loader2, 
  Trash2,
  ExternalLink,
  Clock,
  CheckCircle2,
  XCircle,
  X,
  Bed,
  TrendingUp,
  Star,
  Settings2,
  Tag,
  Search,
  ArrowUpDown,
  Calendar as CalendarIcon,
  LayoutList,
  Download,
  Wallet,
  ArrowRightLeft,
  RotateCcw,
  CreditCard,
  FileText,
  MessageSquare,
  Sparkles,
  BrainCircuit,
  MessagesSquare,
  Send,
  Save,
  MessageCircle
} from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';
import { formatPrice, getImageUrl } from '../lib/utils';
import ConfirmationModal from '../components/common/ConfirmationModal';
import { toast } from 'react-hot-toast';
import { motion, AnimatePresence } from 'motion/react';
import ManagerCalendar from '../components/dashboard/ManagerCalendar';
import { paymentService } from '../services/paymentService';
import { Payment } from '../types';
import AdvancedStats from '../components/dashboard/AdvancedStats';
import ManagerReviews from '../components/dashboard/ManagerReviews';
import { api } from '../services/api';

const GerantDashboard: React.FC = () => {
  const { user } = useAuth();
  const [hotels, setHotels] = useState<HotelType[]>([]);
  const [reservations, setReservations] = useState<Reservation[]>([]);
  const [transactions, setTransactions] = useState<Payment[]>([]);
  const [activeTab, setActiveTab] = useState<'hotels' | 'reservations' | 'finances' | 'analytics' | 'communication'>('hotels');
  const [viewMode, setViewMode] = useState<'list' | 'calendar'>('list');
  const [statusFilter, setStatusFilter] = useState<string>('tous');
  const [hotelFilter, setHotelFilter] = useState<string>('tous');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [dateRange, setDateRange] = useState({ start: '', end: '' });

  const isToday = (dateStr: string) => {
    const today = new Date().toISOString().split('T')[0];
    const target = new Date(dateStr).toISOString().split('T')[0];
    return today === target;
  };

  const todayArrivals = reservations.filter(res => res.statut === 'confirmee' && isToday(res.date_arrivee));
  
  // Communication / AI state
  const [selectedHotelForAI, setSelectedHotelForAI] = useState<HotelType | null>(null);
  const [messages, setMessages] = useState<any[]>([]);
  const [aiInstructions, setAiInstructions] = useState('');
  const [isAiConfigLoading, setIsAiConfigLoading] = useState(false);
  const [selectedChat, setSelectedChat] = useState<any>(null);
  const [replyMessage, setReplyMessage] = useState('');
  const [isAiGenerating, setIsAiGenerating] = useState(false);

  // Rejection Modal state
  const [rejectionModal, setRejectionModal] = useState<{
    isOpen: boolean;
    reservationId: string | null;
    reason: string;
  }>({
    isOpen: false,
    reservationId: null,
    reason: ''
  });
  
  // Review management state
  const [isReviewManagementOpen, setIsReviewManagementOpen] = useState(false);
  const [selectedHotelForReviews, setSelectedHotelForReviews] = useState<HotelType | null>(null);

  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    if (hotels.length > 0 && !selectedHotelForAI) {
      setSelectedHotelForAI(hotels[0]);
      setAiInstructions(hotels[0].instructions_ia || '');
    }
  }, [hotels]);

  useEffect(() => {
    if (activeTab === 'communication' && selectedHotelForAI) {
      fetchMessages(selectedHotelForAI.id);
    }
  }, [activeTab, selectedHotelForAI]);

  const fetchMessages = async (hotelId: string) => {
    try {
      const data = await api.get(`/manager/messages/${hotelId}`);
      setMessages(data);
      if (data.length > 0 && !selectedChat) {
         setSelectedChat(data[0]);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleUpdateAiConfig = async () => {
    if (!selectedHotelForAI) return;
    setIsAiConfigLoading(true);
    try {
      await api.put(`/manager/hotels/${selectedHotelForAI.id}/ai-config`, { instructions_ia: aiInstructions });
      toast.success("Consignes IA enregistrées");
      fetchData(); // Refresh hotel data
    } catch (err) {
      toast.error("Erreur mise à jour IA");
    } finally {
      setIsAiConfigLoading(false);
    }
  };

  const handleAiSuggest = async () => {
    if (!selectedChat || !selectedHotelForAI) return;
    setIsAiGenerating(true);
    try {
      const { aiResponse } = await api.post('/manager/messages/ai-reply', {
        guestMessage: selectedChat.content,
        hotelId: selectedHotelForAI.id
      });
      setReplyMessage(aiResponse);
      toast.success("Réponse suggérée par l'IA");
    } catch (err) {
      toast.error("L'IA n'a pas pu générer de réponse");
    } finally {
      setIsAiGenerating(false);
    }
  };

  const handleSendMessage = async () => {
    if (!selectedChat || !replyMessage.trim() || !user || !selectedHotelForAI) return;
    try {
      await api.post('/manager/messages', {
        sender_id: user.id,
        receiver_id: selectedChat.sender_id,
        hotel_id: selectedHotelForAI.id,
        content: replyMessage
      });
      toast.success("Message envoyé !");
      setReplyMessage('');
      fetchMessages(selectedHotelForAI.id);
    } catch (err) {
      toast.error("Erreur envoi message");
    }
  };

  useEffect(() => {
    if (location.hash) {
      const id = location.hash.substring(1);
      
      // Map hash to tabs
      if (id === 'finances' || id === 'finances-management') setActiveTab('finances');
      else if (id === 'reservations-management' || id === 'reservations') setActiveTab('reservations');
      else if (id === 'my-establishments' || id === 'hotels') setActiveTab('hotels');
      else if (id === 'ai-communication' || id === 'communication') setActiveTab('communication');
      else if (id === 'analytics') setActiveTab('analytics');

      setTimeout(() => {
        const element = document.getElementById(id);
        if (element) {
          element.scrollIntoView({ behavior: 'smooth' });
        }
      }, 100);
    }
  }, [location.hash]);

  // Confirmation Modal state
  const [confirmModal, setConfirmModal] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    action: () => Promise<void>;
    isLoading: boolean;
    confirmLabel?: string;
    variant?: 'danger' | 'warning' | 'info';
  }>({
    isOpen: false,
    title: '',
    message: '',
    action: async () => {},
    isLoading: false,
    variant: 'danger'
  });

  const fetchData = async () => {
    if (!user) return;
    setLoading(true);
    try {
      const [managedHotels, hotelReservations, statsData, transData] = await Promise.all([
        hotelService.getManagerHotels(user.id),
        reservationService.getReservationsByManager(user.id),
        statsService.getManagerStats(user.id),
        paymentService.getManagerTransactions(user.id)
      ]);

      setHotels(managedHotels);
      setReservations(hotelReservations);
      setTransactions(transData);
      setStats(statsData);

    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [user]);

  const handleDeleteHotel = (id: string) => {
    setConfirmModal({
      isOpen: true,
      title: "Supprimer l'établissement",
      message: "Voulez-vous vraiment supprimer cet hôtel ? Cette action supprimera également toutes les chambres et les données associées.",
      isLoading: false,
      confirmLabel: "Supprimer",
      variant: 'danger',
      action: async () => {
        setConfirmModal(prev => ({ ...prev, isLoading: true }));
        try {
          await hotelService.deleteHotel(id);
          await fetchData();
          toast.success("Hôtel supprimé avec succès");
          setConfirmModal(prev => ({ ...prev, isOpen: false, isLoading: false }));
        } catch (err) {
          console.error(err);
          toast.error("Erreur lors de la suppression");
          setConfirmModal(prev => ({ ...prev, isLoading: false }));
        }
      }
    });
  };

  const handleUpdateStatus = async (resId: string, status: string, reason?: string) => {
    if (status === 'refusee' && !reason) {
      setRejectionModal({ isOpen: true, reservationId: resId, reason: '' });
      return;
    }

    if (status === 'annulee') {
      const payment = transactions.find(t => t.reservation_id === resId && t.statut === 'paye');
      
      setConfirmModal({
        isOpen: true,
        title: payment ? "Annuler & Rembourser" : "Annuler la réservation",
        message: payment 
          ? `Cette réservation a été payée (${formatPrice(payment.montant)}). Souhaitez-vous annuler la réservation et rembourser le client intégralement ?`
          : "Voulez-vous vraiment annuler cette réservation client ? Le client sera informé de cette annulation.",
        isLoading: false,
        confirmLabel: payment ? "Annuler et Rembourser" : "Annuler la réservation",
        variant: 'warning',
        action: async () => {
          setConfirmModal(prev => ({ ...prev, isLoading: true }));
          try {
            if (payment && user) {
              await paymentService.refundReservation(resId, user.id);
              toast.success("Réservation annulée et client remboursé");
            } else {
              await reservationService.updateReservationStatus(resId, 'annulee');
              toast.success("Réservation annulée");
            }
            await fetchData();
            setConfirmModal(prev => ({ ...prev, isOpen: false, isLoading: false }));
          } catch (err: any) {
            console.error(err);
            toast.error(err.message || "Échec de l'opération");
            setConfirmModal(prev => ({ ...prev, isLoading: false }));
          }
        }
      });
      return;
    }

    try {
      await reservationService.updateReservationStatus(resId, status, reason);
      toast.success("Statut mis à jour");
      setRejectionModal({ isOpen: false, reservationId: null, reason: '' });
      fetchData();
    } catch (err) {
      console.error(err);
      toast.error("Échec de la mise à jour");
    }
  };

  const handleRefund = (resId: string, amount: number) => {
    if (!user) return;
    
    setConfirmModal({
      isOpen: true,
      title: "Procéder au remboursement",
      message: `Voulez-vous vraiment rembourser ${formatPrice(amount)} au client ? Cette action annulera également la réservation et est irréversible.`,
      isLoading: false,
      confirmLabel: "Rembourser maintenant",
      variant: 'warning',
      action: async () => {
        setConfirmModal(prev => ({ ...prev, isLoading: true }));
        try {
          await paymentService.refundReservation(resId, user.id);
          await fetchData();
          toast.success("Remboursement effectué avec succès");
          setConfirmModal(prev => ({ ...prev, isOpen: false, isLoading: false }));
        } catch (err: any) {
          console.error(err);
          toast.error(err.message || "Erreur lors du remboursement");
          setConfirmModal(prev => ({ ...prev, isLoading: false }));
        }
      }
    });
  };

  const openReviewManagement = (hotel: HotelType) => {
    setSelectedHotelForReviews(hotel);
    setIsReviewManagementOpen(true);
  };

  const exportToCSV = () => {
    if (reservations.length === 0) {
      toast.error("Aucune donnée à exporter");
      return;
    }

    const headers = ["ID", "Client", "Email", "Hotel", "Chambre", "Arrivée", "Départ", "Prix Total", "Statut", "Date Création"];
    
    const rows = reservations.map(res => [
      res.id,
      `${res.client_prenom} ${res.client_nom}`,
      (res as any).client_email || 'N/A', // Assuming we might have email in the data
      res.hotel_nom,
      res.chambre_type,
      res.date_arrivee,
      res.date_depart,
      res.chambre_prix, // Using prix for simplicity
      res.statut,
      (res as any).created_at || 'N/A'
    ]);

    const csvContent = [
      headers.join(","),
      ...rows.map(row => row.map(cell => `"${String(cell || '').replace(/"/g, '""')}"`).join(","))
    ].join("\n");

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement("a");
    const url = URL.createObjectURL(blob);
    link.setAttribute("href", url);
    link.setAttribute("download", `reservations_${format(new Date(), 'yyyy-MM-dd')}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success("Fichier CSV téléchargé");
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <Loader2 className="h-10 w-10 animate-spin text-blue-600" />
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 py-12 space-y-12">
      <header className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
        <div className="space-y-1">
          <div className="text-[10px] font-black text-primary uppercase tracking-[0.2em] mb-1">Espace Gérant d'Hôtel</div>
          <h1 className="text-4xl font-black text-text-main tracking-tighter">Mon Dashboard</h1>
          <p className="text-text-muted text-sm font-medium">Gérez vos établissements et vos réservations en un seul endroit.</p>
        </div>
        <div className="flex gap-4">
          {user?.verification_status === 'verified' ? (
            <Link to="/gerant/setup" className="flex items-center gap-2 px-6 py-3 bg-primary text-white rounded-button font-black text-xs uppercase tracking-widest hover:bg-indigo-700 transition-all shadow-xl shadow-indigo-900/20 active:scale-95">
              <Plus className="h-4 w-4" /> Ajouter un Établissement
            </Link>
          ) : (
            <div className="flex items-center gap-2 px-6 py-3 bg-gray-100 text-gray-400 rounded-button font-black text-xs uppercase tracking-widest cursor-not-allowed border border-gray-200">
              <Plus className="h-4 w-4" /> Inscription bloquée
            </div>
          )}
        </div>
      </header>

      {/* Stats Grid */}
      <section id="manager-performance" className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {user?.verification_status === 'pending' && (
          <div className="sm:col-span-2 lg:col-span-4 bg-yellow-50 border border-yellow-200 rounded-2xl p-6 flex flex-col md:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-4 text-yellow-800">
              <div className="bg-yellow-100 p-2 rounded-xl">
                <Clock className="h-6 w-6" />
              </div>
              <div className="space-y-1">
                <h3 className="text-sm font-black uppercase tracking-tight">Vérification en cours</h3>
                <p className="text-xs font-medium opacity-80">Votre numéro IFU ({user.ifu}) est en cours d'examen par nos administrateurs. Vous recevrez un mail dès que vous pourrez publier vos hôtels.</p>
              </div>
            </div>
          </div>
        )}

        {user?.verification_status === 'rejected' && (
          <div className="sm:col-span-2 lg:col-span-4 bg-red-50 border border-red-200 rounded-2xl p-6 flex flex-col md:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-4 text-red-800">
              <div className="bg-red-100 p-2 rounded-xl">
                <XCircle className="h-6 w-6" />
              </div>
              <div className="space-y-1">
                <h3 className="text-sm font-black uppercase tracking-tight">Dossier Rejeté</h3>
                <p className="text-xs font-medium opacity-80">Votre dossier de partenariat n'a pas pu être validé. Veuillez contacter le support pour plus de détails.</p>
              </div>
            </div>
          </div>
        )}

        {[
          { label: "Hôtels Actifs", value: stats?.hotels || 0, icon: Building2, color: "indigo" },
          { label: "Confirmées", value: reservations.filter(r => r.statut === 'confirmee').length, icon: CheckCircle2, color: "emerald" },
          { label: "En attente", value: stats?.pending || 0, icon: Clock, color: "amber" },
          { label: "Revenu Total", value: formatPrice(stats?.revenue || 0), icon: TrendingUp, color: "blue" },
        ].map((stat, i) => (
          <div key={i} className="bg-white p-6 rounded-3xl border border-border-base shadow-sm hover:shadow-md transition-shadow flex items-center justify-between">
            <div className="space-y-1">
              <p className="text-[10px] font-black text-text-muted uppercase tracking-widest">{stat.label}</p>
              <p className="text-2xl font-black text-text-main">{stat.value}</p>
            </div>
            <div className={`p-3 bg-${stat.color}-50 text-${stat.color}-600 rounded-2xl`}>
              <stat.icon className="h-5 w-5" />
            </div>
          </div>
        ))}
      </section>
      
      {/* Tab Navigation */}
      <div className="flex border-b border-border-base gap-8 px-2 overflow-x-auto scrollbar-hide">
        {[
          { id: 'hotels', label: 'Établissements', icon: Building2 },
          { id: 'reservations', label: 'Réservations', icon: Clock },
          { id: 'communication', label: 'Communication & IA', icon: MessagesSquare },
          { id: 'finances', label: 'Finances', icon: Wallet },
          { id: 'analytics', label: 'Analytiques', icon: Activity }
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id as any)}
            className={`flex items-center gap-2 py-4 border-b-2 transition-all font-black text-xs uppercase tracking-widest whitespace-nowrap ${
              activeTab === tab.id 
                ? 'border-primary text-primary' 
                : 'border-transparent text-text-muted hover:text-text-main hover:border-border-base'
            }`}
          >
            <tab.icon className="h-4 w-4" />
            {tab.label}
          </button>
        ))}
      </div>

      <div className="grid lg:grid-cols-3 gap-10">
        {activeTab === 'hotels' && (
          /* Hotels List */
          <section id="my-establishments" className="lg:col-span-3 space-y-6">
            <div className="flex justify-between items-center">
              <h2 className="text-lg font-black text-text-main uppercase tracking-tight flex items-center gap-2">
                <Building2 className="h-5 w-5 text-primary" /> Mes Hôtels
              </h2>
            </div>
            <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-6">
              {hotels.map(hotel => (
                <div key={hotel.id} className="bg-white rounded-3xl border border-border-base group hover:border-primary/30 hover:shadow-md transition-all overflow-hidden flex flex-col">
                  <div className="h-48 relative overflow-hidden">
                    <img 
                      src={getImageUrl(hotel.image, `https://picsum.photos/seed/${hotel.id}/400/300`)} 
                      className="w-full h-full object-cover transition-transform group-hover:scale-110" 
                      alt={hotel.nom} 
                    />
                    <div className="absolute top-4 right-4 flex gap-2">
                       <button 
                        disabled={user?.verification_status !== 'verified'}
                        onClick={() => user?.verification_status === 'verified' && navigate(`/gerant/hotels/${hotel.id}/edit`)}
                        className="p-2 bg-white/90 backdrop-blur-sm rounded-xl text-text-main hover:text-primary transition-all shadow-sm"
                        title="Modifier"
                      >
                        <Settings2 className="h-4 w-4" />
                      </button>
                      <button 
                        onClick={() => openReviewManagement(hotel)}
                        className="p-2 bg-white/90 backdrop-blur-sm rounded-xl text-text-main hover:text-indigo-600 transition-all shadow-sm group/review"
                        title="Gérer les avis"
                      >
                        <MessageSquare className="h-4 w-4 group-hover/review:scale-110 transition-transform" />
                      </button>
                    </div>
                  </div>
                  <div className="p-6 space-y-4 flex-grow">
                     <div className="space-y-1">
                      <div className="flex items-center gap-1">
                        {Array.from({ length: hotel.stars || 3 }).map((_, i) => (
                          <Star key={i} className="h-3 w-3 fill-yellow-400 text-yellow-400" />
                        ))}
                      </div>
                      <h3 className="font-black text-text-main text-lg truncate group-hover:text-primary transition-colors">{hotel.nom}</h3>
                      <p className="text-[10px] text-text-muted font-bold uppercase tracking-tight truncate">{hotel.adresse}</p>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                         <div className="flex flex-col gap-1 p-3 bg-blue-50 rounded-2xl border border-blue-100">
                           <span className="text-[8px] font-black uppercase text-blue-400">Capacité</span>
                           <div className="flex items-center gap-1.5 font-black text-blue-600 text-xs">
                             <Bed className="h-3.5 w-3.5" />
                             {hotel.total_rooms || 0} Ch.
                           </div>
                         </div>
                         {(hotel as any).min_price && (
                           <div className="flex flex-col gap-1 p-3 bg-emerald-50 rounded-2xl border border-emerald-100">
                             <span className="text-[8px] font-black uppercase text-emerald-400">Prix min.</span>
                             <div className="flex items-center gap-1.5 font-black text-emerald-600 text-xs text-nowrap select-none overflow-hidden truncate">
                               <Tag className="h-3.5 w-3.5" />
                               {formatPrice((hotel as any).min_price)}
                             </div>
                           </div>
                         )}
                    </div>
                  </div>
                  
                  <div className="p-6 pt-0 flex gap-2">
                    <button 
                      disabled={user?.verification_status !== 'verified'}
                      onClick={() => navigate(`/gerant/hotels/${hotel.id}/rooms`)}
                      className="flex-grow flex items-center justify-center gap-2 px-5 py-3 bg-primary text-white hover:bg-indigo-700 rounded-xl transition-all text-[10px] font-black uppercase tracking-widest shadow-lg shadow-indigo-900/10 active:scale-95 disabled:opacity-50"
                    >
                      Types de Chambres
                    </button>
                    <button 
                      disabled={user?.verification_status !== 'verified'}
                      onClick={() => handleDeleteHotel(hotel.id)} 
                      className="p-3 hover:bg-red-50 text-red-500 rounded-xl transition-colors border border-transparent hover:border-red-100 disabled:opacity-30"
                      title="Supprimer"
                    >
                      <Trash2 className="h-5 w-5" />
                    </button>
                  </div>
                </div>
              ))}
              {hotels.length === 0 && (
                <div className="col-span-full py-24 border-2 border-dashed border-border-base rounded-3xl text-center">
                  <Building2 className="h-12 w-12 text-text-muted/30 mx-auto mb-4" />
                  <p className="text-text-muted italic text-sm font-medium">Aucun hôtel enregistré.</p>
                </div>
              )}
            </div>
          </section>
        )}

        {activeTab === 'reservations' && (
          /* Recent Reservations */
          <section id="reservations-management" className="lg:col-span-3 space-y-6">
            {todayArrivals.length > 0 && (
              <motion.div 
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                className="p-6 bg-indigo-600 rounded-[2rem] text-white flex flex-col md:flex-row items-center justify-between gap-6 shadow-xl shadow-indigo-200"
              >
                <div className="flex items-center gap-4">
                  <div className="p-3 bg-white/20 rounded-2xl">
                    <Activity className="h-6 w-6 animate-pulse" />
                  </div>
                  <div>
                    <h3 className="text-sm font-black uppercase tracking-tight">C'est le jour J !</h3>
                    <p className="text-[10px] opacity-80 font-medium">{todayArrivals.length} client{todayArrivals.length > 1 ? 's' : ''} arrive{todayArrivals.length > 1 ? 'nt' : ''} aujourd'hui. Préparez l'accueil.</p>
                  </div>
                </div>
                <button 
                  onClick={() => setStatusFilter('confirmee')}
                  className="px-6 py-2 bg-white text-indigo-600 rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-indigo-50 transition-all shadow-lg"
                >
                  Voir les arrivants
                </button>
              </motion.div>
            )}

            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
              <h2 className="text-lg font-black text-text-main uppercase tracking-tight flex items-center gap-2">
                <Clock className="h-5 w-5 text-primary" /> Gestion des Réservations
              </h2>
              
              <div className="flex items-center gap-3 bg-gray-100 p-1 rounded-2xl border border-border-base">
                <button 
                  onClick={() => setViewMode('list')}
                  className={`flex items-center gap-2 px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${
                    viewMode === 'list' ? 'bg-white text-primary shadow-sm' : 'text-text-muted hover:text-text-main'
                  }`}
                >
                  <LayoutList className="h-3.5 w-3.5" /> Liste
                </button>
                <button 
                  onClick={() => setViewMode('calendar')}
                  className={`flex items-center gap-2 px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${
                    viewMode === 'calendar' ? 'bg-white text-primary shadow-sm' : 'text-text-muted hover:text-text-main'
                  }`}
                >
                  <CalendarIcon className="h-3.5 w-3.5" /> Calendrier
                </button>
              </div>
            </div>

            {viewMode === 'calendar' ? (
              <ManagerCalendar reservations={reservations} />
            ) : (
              <>
                <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
                  <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
                    <div className="relative flex-grow md:w-64">
                      <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-text-muted" />
                      <input 
                        type="text" 
                        placeholder="Rechercher un client..." 
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="w-full pl-10 pr-4 py-2 bg-white border border-border-base rounded-xl text-xs font-bold focus:ring-2 focus:ring-primary/10 outline-none transition-all"
                      />
                    </div>
                    <div className="flex items-center gap-2 bg-white border border-border-base rounded-xl px-2 py-1">
                      <input 
                        type="date" 
                        value={dateRange.start}
                        onChange={(e) => setDateRange(prev => ({ ...prev, start: e.target.value }))}
                        className="bg-transparent border-none text-[10px] font-black uppercase outline-none"
                      />
                      <span className="text-text-muted text-[10px]">au</span>
                      <input 
                        type="date" 
                        value={dateRange.end}
                        onChange={(e) => setDateRange(prev => ({ ...prev, end: e.target.value }))}
                        className="bg-transparent border-none text-[10px] font-black uppercase outline-none"
                      />
                    </div>
                    {hotels.length > 1 && (
                      <select 
                        value={hotelFilter}
                        onChange={(e) => setHotelFilter(e.target.value)}
                        className="p-2 bg-white border border-border-base rounded-xl text-[10px] font-black uppercase tracking-widest outline-none focus:ring-2 focus:ring-primary/10"
                      >
                        <option value="tous">Tous les hôtels</option>
                        {hotels.map(h => <option key={h.id} value={h.nom}>{h.nom}</option>)}
                      </select>
                    )}
                    <button 
                      onClick={() => setSortOrder(prev => prev === 'asc' ? 'desc' : 'asc')}
                      className="p-2 bg-white border border-border-base rounded-xl hover:bg-gray-50 text-text-muted transition-all"
                      title="Trier par date"
                    >
                      <ArrowUpDown className="h-4 w-4" />
                    </button>
                    <button 
                      onClick={exportToCSV}
                      className="flex items-center gap-2 p-2 bg-indigo-50 text-indigo-600 border border-indigo-100 rounded-xl hover:bg-indigo-600 hover:text-white transition-all text-[10px] font-black uppercase tracking-widest px-4"
                      title="Exporter en CSV"
                    >
                      <Download className="h-3.5 w-3.5" /> Exporter
                    </button>
                  </div>

                  <div className="flex bg-gray-100 p-1 rounded-2xl border border-border-base w-fit overflow-x-auto">
                    {[
                      { id: 'tous', label: 'Tous' },
                      { id: 'en_attente', label: 'En attente' },
                      { id: 'confirmee', label: 'Confirmées' },
                      { id: 'annulee', label: 'Annulées' }
                    ].map((filter) => (
                      <button
                        key={filter.id}
                        onClick={() => setStatusFilter(filter.id)}
                        className={`px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all whitespace-nowrap ${
                          statusFilter === filter.id 
                            ? 'bg-white text-primary shadow-sm' 
                            : 'text-text-muted hover:text-text-main'
                        }`}
                      >
                        {filter.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="bg-white rounded-3xl border border-border-base overflow-hidden shadow-sm">
                  <table className="w-full text-left">
                    <thead>
                      <tr className="bg-bg-base border-b border-border-base">
                        <th className="px-6 py-4 text-[10px] font-black text-text-muted uppercase tracking-widest">Client</th>
                        <th className="px-6 py-4 text-[10px] font-black text-text-muted uppercase tracking-widest">Hôtel / Chambre</th>
                        <th className="px-6 py-4 text-[10px] font-black text-text-muted uppercase tracking-widest">Séjour</th>
                        <th className="px-6 py-4 text-[10px] font-black text-text-muted uppercase tracking-widest">Statut</th>
                        <th className="px-6 py-4 text-[10px] font-black text-text-muted uppercase tracking-widest text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border-base">
                      {reservations
                        .filter(res => {
                          const matchesStatus = statusFilter === 'tous' || res.statut === statusFilter;
                          const matchesHotel = hotelFilter === 'tous' || res.hotel_nom === hotelFilter;
                          const name = `${res.client_prenom} ${res.client_nom}`.toLowerCase();
                          const matchesSearch = name.includes(searchQuery.toLowerCase()) || res.hotel_nom?.toLowerCase().includes(searchQuery.toLowerCase());
                          
                          let matchesDate = true;
                          if (dateRange.start) matchesDate = matchesDate && res.date_arrivee >= dateRange.start;
                          if (dateRange.end) matchesDate = matchesDate && res.date_arrivee <= dateRange.end;

                          return matchesStatus && matchesHotel && matchesSearch && matchesDate;
                        })
                        .sort((a, b) => {
                          const dateA = new Date(a.date_arrivee).getTime();
                          const dateB = new Date(b.date_arrivee).getTime();
                          return sortOrder === 'asc' ? dateA - dateB : dateB - dateA;
                        })
                        .map(res => (
                        <tr key={res.id} className="hover:bg-gray-50/50 transition-colors">
                          <td className="px-6 py-4">
                            <div className="flex flex-col">
                              <span className="text-sm font-bold text-text-main">{res.client_prenom} {res.client_nom}</span>
                              <span className="text-[10px] text-text-muted font-bold lowercase tracking-tight">ID: {res.id.substring(0, 8)}</span>
                            </div>
                          </td>
                          <td className="px-6 py-4">
                             <div className="flex flex-col">
                              <span className="text-xs font-bold text-text-main uppercase tracking-tight">{res.hotel_nom}</span>
                              <span className="text-[10px] text-primary font-black uppercase">{res.chambre_type}</span>
                            </div>
                          </td>
                          <td className="px-6 py-4">
                            <div className="text-xs font-bold text-text-main">
                              {format(new Date(res.date_arrivee), 'dd MMM', { locale: fr })} - {format(new Date(res.date_depart), 'dd MMM', { locale: fr })}
                            </div>
                          </td>
                        <td className="px-6 py-4">
                            <span className={`px-3 py-1 rounded-full text-[9px] font-black uppercase tracking-widest ${
                              res.statut === 'confirmee' ? 'bg-green-50 text-green-600' :
                              res.statut === 'en_cours' ? 'bg-blue-50 text-blue-600' :
                              res.statut === 'terminee' ? 'bg-gray-100 text-gray-600' :
                              res.statut === 'annulee' ? 'bg-red-50 text-red-600' :
                              'bg-yellow-50 text-yellow-600'
                            }`}>
                              {res.statut === 'en_cours' ? 'Check-in' : 
                               res.statut === 'terminee' ? 'Terminée' : 
                               res.statut === 'en_attente' ? 'Attente' : res.statut}
                            </span>
                          </td>
                          <td className="px-6 py-4 text-right">
                            <div className="flex justify-end gap-2">
                              {res.statut === 'en_attente' && (
                                <>
                                  <button 
                                    onClick={() => handleUpdateStatus(res.id, 'confirmee')}
                                    className="p-1.5 bg-green-50 text-green-600 rounded-lg hover:bg-green-100 transition-colors border border-green-100"
                                    title="Confirmer"
                                  >
                                    <CheckCircle2 className="h-4 w-4" />
                                  </button>
                                  <button 
                                    onClick={() => handleUpdateStatus(res.id, 'refusee')}
                                    className="p-1.5 bg-red-50 text-red-600 rounded-lg hover:bg-red-100 transition-colors border border-red-100"
                                    title="Refuser (rejet manager)"
                                  >
                                    <XCircle className="h-4 w-4" />
                                  </button>
                                  <button 
                                    onClick={() => handleUpdateStatus(res.id, 'annulee')}
                                    className="p-1.5 bg-orange-50 text-orange-600 rounded-lg hover:bg-orange-100 transition-colors border border-orange-100"
                                    title="Annuler (demande client/admin)"
                                  >
                                    <ArrowRightLeft className="h-4 w-4" />
                                  </button>
                                </>
                              )}
                              {res.statut === 'confirmee' && (
                                <div className="flex gap-2">
                                  <button 
                                    onClick={() => handleUpdateStatus(res.id, 'en_cours')}
                                    className="flex items-center gap-2 px-3 py-1.5 bg-blue-600 text-white rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-blue-700 transition-all shadow-sm"
                                  >
                                    Arrivée
                                  </button>
                                  {transactions.find(t => t.reservation_id === res.id && t.statut === 'paye') && (
                                    <button 
                                      onClick={() => handleRefund(res.id, transactions.find(t => t.reservation_id === res.id)?.montant || 0)}
                                      className="p-1.5 bg-red-50 text-red-500 rounded-lg hover:bg-red-100 transition-colors border border-red-100"
                                      title="Rembourser & Annuler"
                                    >
                                      <RotateCcw className="h-4 w-4" />
                                    </button>
                                  )}
                                </div>
                              )}
                              {res.statut === 'en_cours' && (
                                <button 
                                  onClick={() => handleUpdateStatus(res.id, 'terminee')}
                                  className="flex items-center gap-2 px-3 py-1.5 bg-emerald-600 text-white rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-emerald-700 transition-all shadow-sm"
                                >
                                  Départ
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </section>
        )}

        {activeTab === 'finances' && (
          /* Finances View */
          <section id="finances-management" className="lg:col-span-3 space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
              <div className="bg-emerald-50 border border-emerald-100 p-6 rounded-[32px] space-y-2">
                <div className="flex items-center gap-2 text-emerald-600">
                  <Wallet className="h-4 w-4" />
                  <span className="text-[10px] font-black uppercase tracking-widest">Total Encaissé</span>
                </div>
                <p className="text-3xl font-black text-emerald-700">
                  {formatPrice(transactions.filter(t => t.statut === 'paye').reduce((acc, t) => acc + Number(t.montant), 0))}
                </p>
                <p className="text-[9px] text-emerald-600/70 font-medium italic">Fonds déposés par vos clients et confirmés.</p>
              </div>

              <div className="bg-amber-50 border border-amber-100 p-6 rounded-[32px] space-y-2">
                <div className="flex items-center gap-2 text-amber-600">
                  <Clock className="h-4 w-4" />
                  <span className="text-[10px] font-black uppercase tracking-widest">En attente de versement</span>
                </div>
                <p className="text-3xl font-black text-amber-700">
                  {formatPrice(transactions.filter(t => t.statut === 'en_attente').reduce((acc, t) => acc + Number(t.montant), 0))}
                </p>
                <p className="text-[9px] text-amber-600/70 font-medium italic">Paiements en cours de traitement par l'opérateur.</p>
              </div>

              <div className="bg-red-50 border border-red-100 p-6 rounded-[32px] space-y-2">
                <div className="flex items-center gap-2 text-red-600">
                  <RotateCcw className="h-4 w-4" />
                  <span className="text-[10px] font-black uppercase tracking-widest">Remboursements</span>
                </div>
                <p className="text-3xl font-black text-red-700">
                  {formatPrice(transactions.filter(t => t.statut === 'rembourse').reduce((acc, t) => acc + Number(t.montant), 0))}
                </p>
                <p className="text-[9px] text-red-600/70 font-medium italic">Fonds retournés suite à des annulations.</p>
              </div>
            </div>

            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6 pt-4">
              <div className="space-y-1">
                <h3 className="text-sm font-black text-text-main uppercase tracking-tight flex items-center gap-2">
                  <FileText className="h-4 w-4 text-primary" /> Historique des Transactions
                </h3>
              </div>
              
              <button 
                onClick={fetchData}
                className="flex items-center gap-2 px-4 py-2 bg-white border border-border-base rounded-xl hover:bg-gray-50 transition-all text-[10px] font-black uppercase tracking-widest text-text-muted hover:text-primary"
              >
                <RotateCcw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} /> Actualiser les flux
              </button>
            </div>

            <div className="bg-white rounded-3xl border border-border-base overflow-hidden shadow-sm">
                <table className="w-full text-left">
                  <thead>
                    <tr className="bg-bg-base border-b border-border-base">
                      <th className="px-6 py-4 text-[10px] font-black text-text-muted uppercase tracking-widest">Transaction / Date</th>
                      <th className="px-6 py-4 text-[10px] font-black text-text-muted uppercase tracking-widest">Client / Détails</th>
                      <th className="px-6 py-4 text-[10px] font-black text-text-muted uppercase tracking-widest">Montant</th>
                      <th className="px-6 py-4 text-[10px] font-black text-text-muted uppercase tracking-widest">Méthode</th>
                      <th className="px-6 py-4 text-[10px] font-black text-text-muted uppercase tracking-widest">Statut</th>
                      <th className="px-6 py-4 text-[10px] font-black text-text-muted uppercase tracking-widest text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border-base">
                    {transactions.map(payment => (
                      <tr key={payment.id} className="hover:bg-gray-50/50 transition-colors">
                        <td className="px-6 py-4">
                           <div className="flex flex-col">
                            <span className="text-xs font-black text-text-main uppercase tracking-tight">#{payment.transaction_id?.substring(0, 12)}</span>
                            <span className="text-[10px] text-text-muted font-bold">
                              {format(new Date(payment.created_at), "dd MMMM yyyy 'à' HH:mm", { locale: fr })}
                            </span>
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex flex-col">
                            <span className="text-sm font-bold text-text-main">{payment.client_prenom} {payment.client_nom}</span>
                            <span className="text-[10px] text-text-muted font-bold uppercase tracking-tight truncate max-w-[200px]">
                              {payment.hotel_nom}
                            </span>
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <span className={`text-sm font-black ${payment.statut === 'rembourse' ? 'text-red-500 line-through opacity-50' : 'text-emerald-600'}`}>
                            {formatPrice(payment.montant)}
                          </span>
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-2">
                             {payment.methode === 'mobile_money' ? (
                               <div className="flex items-center gap-1 text-amber-600 font-bold text-[10px] bg-amber-50 px-2 py-0.5 rounded-lg border border-amber-100 uppercase">
                                 <CreditCard className="h-3 w-3" /> Mobile
                               </div>
                             ) : (
                               <div className="flex items-center gap-1 text-blue-600 font-bold text-[10px] bg-blue-50 px-2 py-0.5 rounded-lg border border-blue-100 uppercase">
                                 <CreditCard className="h-3 w-3" /> Carte
                               </div>
                             )}
                          </div>
                        </td>
                        <td className="px-6 py-4">
                           <span className={`px-3 py-1 rounded-full text-[9px] font-black uppercase tracking-widest ${
                              payment.statut === 'paye' ? 'bg-emerald-50 text-emerald-600' :
                              payment.statut === 'rembourse' ? 'bg-red-50 text-red-600' :
                              'bg-yellow-50 text-yellow-600'
                            }`}>
                              {payment.statut === 'paye' ? 'Encaissé' : 
                               payment.statut === 'rembourse' ? 'Remboursé' : 
                               payment.statut}
                            </span>
                        </td>
                        <td className="px-6 py-4 text-right">
                           <div className="flex justify-end gap-2">
                             <Link 
                               to={`/invoice/${payment.reservation_id}`}
                               target="_blank"
                               className="p-2 bg-gray-50 text-text-muted hover:text-primary rounded-xl transition-all border border-border-base"
                               title="Voir la facture"
                             >
                               <FileText className="h-4 w-4" />
                             </Link>
                             {payment.statut === 'paye' && (
                               <button
                                 onClick={() => handleRefund(payment.reservation_id, payment.montant)}
                                 className="flex items-center gap-2 px-4 py-2 bg-white border-2 border-red-100 text-red-500 hover:bg-red-50 rounded-xl transition-all text-[10px] font-black uppercase tracking-widest"
                               >
                                 <RotateCcw className="h-3.5 w-3.5" />
                                 Rembourser
                               </button>
                             )}
                           </div>
                        </td>
                      </tr>
                    ))}
                    {transactions.length === 0 && (
                       <tr>
                        <td colSpan={6} className="py-24 text-center text-text-muted italic text-sm font-medium uppercase tracking-widest bg-gray-50/30">
                          Aucune transaction enregistrée.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
            </div>
          </section>
        )}

        {activeTab === 'analytics' && user && (
          <div className="lg:col-span-3">
            <AdvancedStats managerId={user.id} />
          </div>
        )}

        {activeTab === 'communication' && (
          <section id="ai-communication" className="lg:col-span-3 space-y-10 animate-in fade-in slide-in-from-bottom-4 duration-500">
            {/* Header with AI Toggle/Settings */}
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-8">
              <div className="space-y-1">
                <h2 className="text-xl font-black text-text-main uppercase tracking-tight flex items-center gap-3">
                  <BrainCircuit className="h-6 w-6 text-primary" /> Assistant IA & Messagerie
                </h2>
                <p className="text-xs text-text-muted font-medium italic">Automatisez vos réponses et gagnez du temps avec l'IA GuestHouse.</p>
              </div>

              <div className="flex bg-white p-2 rounded-2xl border border-border-base shadow-sm">
                <select 
                  className="bg-transparent border-none text-[10px] font-black uppercase tracking-widest outline-none px-4"
                  value={selectedHotelForAI?.id}
                  onChange={(e) => {
                    const hotel = hotels.find(h => h.id === e.target.value);
                    if (hotel) {
                      setSelectedHotelForAI(hotel);
                      setAiInstructions(hotel.instructions_ia || '');
                    }
                  }}
                >
                  {hotels.map(h => (
                    <option key={h.id} value={h.id}>{h.nom}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid lg:grid-cols-12 gap-10">
              {/* Left Column: AI Configuration */}
              <div className="lg:col-span-4 space-y-8">
                <div className="bg-white rounded-[40px] border border-border-base p-8 shadow-sm space-y-8">
                   <div className="flex items-center gap-3">
                    <div className="p-2.5 bg-primary/10 text-primary rounded-xl">
                      <Sparkles className="h-5 w-5" />
                    </div>
                    <div className="space-y-0.5">
                      <h3 className="text-sm font-black uppercase tracking-tight">Configuration IA</h3>
                      <p className="text-[10px] text-text-muted font-bold uppercase tracking-widest leading-none">Personnalisez votre assistant</p>
                    </div>
                  </div>

                  <div className="space-y-4">
                    <label className="text-[10px] font-black text-text-muted uppercase tracking-widest px-2">Consignes de l'Assistant</label>
                    <textarea 
                      value={aiInstructions}
                      onChange={(e) => setAiInstructions(e.target.value)}
                      placeholder="Ex: 'Sois très poli, rappelle que le check-in est à 14h, propose toujours une assistance pour les bagages...'"
                      className="w-full h-48 bg-bg-base/50 border border-border-base rounded-[2.5rem] p-6 text-sm font-medium focus:ring-2 focus:ring-primary/10 outline-none transition-all resize-none"
                    />
                    <p className="text-[9px] text-text-muted italic px-2">Plus vos consignes sont précises, plus l'IA sera efficace pour vous aider.</p>
                  </div>

                  <button 
                    onClick={handleUpdateAiConfig}
                    disabled={isAiConfigLoading}
                    className="w-full flex items-center justify-center gap-3 px-6 py-4 bg-primary text-white rounded-button font-black text-[10px] uppercase tracking-[0.2em] hover:bg-primary/90 transition-all shadow-xl shadow-primary/20"
                  >
                    {isAiConfigLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                    Enregistrer les consignes
                  </button>
                </div>

                <div className="p-8 bg-indigo-900 rounded-[40px] text-white space-y-4 shadow-xl shadow-indigo-900/10">
                   <h4 className="font-black text-sm uppercase tracking-tight text-indigo-200">Conseils d'expert</h4>
                   <p className="text-xs font-medium opacity-80 leading-relaxed">
                     L'IA utilise automatiquement la description de votre hôtel et sa localisation pour répondre. Utilisez cet espace pour vos règles spécifiques (animaux, parking, codes d'entrée).
                   </p>
                </div>
              </div>

              {/* Right Column: Messenger */}
              <div className="lg:col-span-8 flex flex-col h-[700px] bg-white rounded-[40px] border border-border-base shadow-sm overflow-hidden">
                <div className="grid grid-cols-12 h-full">
                  {/* Chat List */}
                  <div className="col-span-4 border-r border-border-base flex flex-col">
                    <div className="p-6 border-b border-border-base">
                      <h3 className="text-xs font-black uppercase tracking-widest text-text-muted">Conversations</h3>
                    </div>
                    <div className="flex-1 overflow-y-auto">
                      {messages.map((msg, idx) => (
                        <button 
                          key={idx}
                          onClick={() => setSelectedChat(msg)}
                          className={`w-full p-6 text-left border-b border-border-base/50 flex flex-col gap-1 transition-colors ${selectedChat?.id === msg.id ? 'bg-primary/5 border-l-4 border-l-primary' : 'hover:bg-gray-50'}`}
                        >
                          <div className="flex justify-between items-center">
                            <span className="text-xs font-black text-text-main uppercase tracking-tight">{msg.prenom} {msg.nom}</span>
                            <span className="text-[9px] text-text-muted font-bold">{format(new Date(msg.created_at), 'dd/MM')}</span>
                          </div>
                          <p className="text-[10px] text-text-muted truncate font-medium">{msg.content}</p>
                        </button>
                      ))}
                      {messages.length === 0 && (
                        <div className="p-10 text-center space-y-4">
                          <MessageCircle className="h-8 w-8 text-text-muted/30 mx-auto" />
                          <p className="text-[10px] text-text-muted font-black uppercase tracking-widest">Aucun message</p>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Chat Preview & Reply */}
                  <div className="col-span-8 flex flex-col bg-bg-base/20">
                    {selectedChat ? (
                      <div className="flex flex-col h-full">
                        {/* Selected Chat Header */}
                        <div className="p-6 bg-white border-b border-border-base flex justify-between items-center">
                           <div className="flex items-center gap-3">
                             <div className="w-10 h-10 rounded-full bg-indigo-100 flex items-center justify-center text-primary font-black uppercase text-xs">
                               {selectedChat.prenom[0]}
                             </div>
                             <div>
                               <h4 className="text-xs font-black text-text-main uppercase tracking-tight">{selectedChat.prenom} {selectedChat.nom}</h4>
                               <p className="text-[9px] text-emerald-500 font-bold uppercase tracking-widest">Client • En ligne</p>
                             </div>
                           </div>
                        </div>

                        {/* Messages Area */}
                        <div className="flex-1 p-8 overflow-y-auto space-y-6">
                           <div className="flex flex-col gap-2 max-w-[80%]">
                             <div className="bg-white border border-border-base p-5 rounded-[2rem] rounded-tl-none shadow-sm text-sm font-medium text-text-main">
                               {selectedChat.content}
                             </div>
                             <span className="text-[9px] text-text-muted font-black uppercase tracking-widest ml-1">
                               Envoyé le {format(new Date(selectedChat.created_at), 'dd MMM à HH:mm', { locale: fr })}
                             </span>
                           </div>
                        </div>

                        {/* Reply Area with AI Button */}
                        <div className="p-8 bg-white border-t border-border-base space-y-4">
                           <div className="flex gap-4">
                             <div className="flex-1 relative">
                               <textarea 
                                 value={replyMessage}
                                 onChange={(e) => setReplyMessage(e.target.value)}
                                 placeholder="Écrivez votre réponse ici..."
                                 className="w-full bg-bg-base/50 border border-border-base rounded-[2rem] px-6 py-4 text-sm font-medium focus:ring-2 focus:ring-primary/10 outline-none transition-all resize-none h-32"
                               />
                               <button 
                                 onClick={handleAiSuggest}
                                 disabled={isAiGenerating}
                                 className="absolute bottom-4 right-4 flex items-center gap-2 px-3 py-1.5 bg-indigo-900 text-white rounded-xl text-[9px] font-black uppercase tracking-widest hover:scale-105 transition-transform"
                               >
                                 {isAiGenerating ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5 text-yellow-400" />}
                                 {isAiGenerating ? 'Réflexion...' : 'Aider avec l\'IA'}
                               </button>
                             </div>
                           </div>
                           <div className="flex justify-between items-center">
                             <p className="text-[9px] text-text-muted italic">Utilisez l'IA pour générer une réponse polie et complète.</p>
                             <button 
                               onClick={handleSendMessage}
                               disabled={!replyMessage.trim()}
                               className="flex items-center gap-2 px-8 py-3 bg-primary text-white rounded-button font-black text-xs uppercase tracking-widest shadow-lg shadow-primary/20 disabled:opacity-50"
                             >
                               Envoyer <Send className="h-4 w-4" />
                             </button>
                           </div>
                        </div>
                      </div>
                    ) : (
                      <div className="flex-1 flex flex-col items-center justify-center text-center p-20 space-y-6">
                        <div className="p-8 bg-indigo-50 rounded-full">
                          <MessagesSquare className="h-16 w-16 text-primary/20" />
                        </div>
                        <div className="space-y-2">
                           <h3 className="text-xl font-black text-text-main uppercase tracking-tight">Votre Hub de Messagerie</h3>
                           <p className="text-sm text-text-muted font-medium max-w-sm">Sélectionnez une conversation pour contacter vos clients et utiliser l'assistant intelligent.</p>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </section>
        )}
      </div>

      {/* Rejection Modal */}
      <AnimatePresence>
        {rejectionModal.isOpen && (
          <div className="fixed inset-0 z-[110] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-text-main/60 backdrop-blur-sm"
              onClick={() => setRejectionModal({ ...rejectionModal, isOpen: false })}
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative w-full max-w-lg bg-white rounded-[2.5rem] shadow-2xl overflow-hidden"
            >
              <div className="px-10 py-8 border-b border-border-base flex justify-between items-center bg-red-600 text-white">
                <div>
                  <h2 className="text-xl font-black uppercase tracking-tight">Motif de Rejet</h2>
                  <p className="text-[10px] opacity-70 font-black uppercase tracking-widest">Pourquoi refusez-vous cette réservation ?</p>
                </div>
                <button 
                  onClick={() => setRejectionModal({ ...rejectionModal, isOpen: false })}
                  className="p-2 hover:bg-white/10 rounded-full transition-colors"
                >
                  <X className="h-6 w-6" />
                </button>
              </div>
              
              <div className="p-10 space-y-6">
                <div className="space-y-4">
                  <label className="text-[10px] font-black text-text-muted uppercase tracking-widest px-2">Explication pour le client</label>
                  <textarea 
                    value={rejectionModal.reason}
                    onChange={(e) => setRejectionModal({ ...rejectionModal, reason: e.target.value })}
                    placeholder="Ex: L'établissement est complet ce jour-là, problème technique..."
                    className="w-full h-40 bg-bg-base/50 border border-border-base rounded-[2rem] p-6 text-sm font-medium focus:ring-2 focus:ring-red-500/10 outline-none transition-all resize-none"
                  />
                  <p className="text-[9px] text-text-muted italic px-2">Ce motif sera envoyé par email au client.</p>
                </div>

                <div className="flex gap-4">
                   <button 
                    onClick={() => setRejectionModal({ ...rejectionModal, isOpen: false })}
                    className="flex-1 px-6 py-4 bg-gray-100 text-text-muted rounded-button font-black text-xs uppercase tracking-widest hover:bg-gray-200 transition-all"
                  >
                    Retour
                  </button>
                  <button 
                    onClick={() => {
                      if (rejectionModal.reservationId) {
                        handleUpdateStatus(rejectionModal.reservationId, 'refusee', rejectionModal.reason);
                      }
                    }}
                    disabled={!rejectionModal.reason.trim()}
                    className="flex-2 px-6 py-4 bg-red-600 text-white rounded-button font-black text-xs uppercase tracking-widest shadow-xl shadow-red-600/20 hover:bg-red-700 transition-all disabled:opacity-50"
                  >
                    Confirmer le Rejet
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Review Management Modal */}
      <AnimatePresence>
        {isReviewManagementOpen && selectedHotelForReviews && (
          <div className="fixed inset-0 z-[110] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-text-main/60 backdrop-blur-sm"
              onClick={() => setIsReviewManagementOpen(false)}
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative w-full max-w-3xl bg-white rounded-[2.5rem] shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
            >
              <div className="px-10 py-8 border-b border-border-base flex justify-between items-center">
                <div>
                  <h2 className="text-xl font-black text-text-main uppercase tracking-tight">Réputation & Avis</h2>
                  <p className="text-[10px] text-text-muted font-black uppercase tracking-widest">{selectedHotelForReviews.nom}</p>
                </div>
                <button onClick={() => setIsReviewManagementOpen(false)} className="p-2 hover:bg-gray-100 rounded-full">
                  <X className="h-6 w-6 text-text-muted shadow-sm" />
                </button>
              </div>
              <div className="p-10 overflow-y-auto bg-bg-base/30">
                <ManagerReviews hotelId={selectedHotelForReviews.id} />
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <ConfirmationModal 
        isOpen={confirmModal.isOpen}
        onClose={() => setConfirmModal(prev => ({ ...prev, isOpen: false }))}
        onConfirm={confirmModal.action}
        isLoading={confirmModal.isLoading}
        title={confirmModal.title}
        message={confirmModal.message}
        confirmLabel={confirmModal.confirmLabel}
        variant={confirmModal.variant}
      />
    </div>
  );
};

export default GerantDashboard;

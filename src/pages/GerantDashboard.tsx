import React, { useEffect, useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { hotelService } from '../services/hotelService';
import { reservationService } from '../services/reservationService';
import { statsService } from '../services/statsService';
import { Hotel as HotelType, Reservation } from '../types';
import { 
  Building2, 
  Plus, 
  Loader2, 
  Trash2,
  ExternalLink,
  Clock,
  CheckCircle2,
  XCircle,
  Bed,
  TrendingUp,
  Star,
  Settings2,
  Tag,
  Search,
  ArrowUpDown,
  Calendar as CalendarIcon,
  LayoutList,
  Download
} from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';
import { formatPrice, getImageUrl } from '../lib/utils';
import ConfirmationModal from '../components/common/ConfirmationModal';
import { toast } from 'react-hot-toast';
import ManagerCalendar from '../components/dashboard/ManagerCalendar';

const GerantDashboard: React.FC = () => {
  const { user } = useAuth();
  const [hotels, setHotels] = useState<HotelType[]>([]);
  const [reservations, setReservations] = useState<Reservation[]>([]);
  const [viewMode, setViewMode] = useState<'list' | 'calendar'>('list');
  const [statusFilter, setStatusFilter] = useState<string>('tous');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    if (location.hash) {
      const id = location.hash.substring(1);
      const element = document.getElementById(id);
      if (element) {
        element.scrollIntoView({ behavior: 'smooth' });
      }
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
      const [managedHotels, hotelReservations, statsData] = await Promise.all([
        hotelService.getManagerHotels(user.id),
        reservationService.getReservationsByManager(user.id),
        statsService.getManagerStats(user.id)
      ]);

      setHotels(managedHotels);
      setReservations(hotelReservations);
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

  const handleUpdateStatus = async (resId: string, status: string) => {
    if (status === 'annulee') {
      setConfirmModal({
        isOpen: true,
        title: "Annuler la réservation",
        message: "Voulez-vous vraiment annuler cette réservation client ? Le client sera informé de cette annulation.",
        isLoading: false,
        confirmLabel: "Annuler la réservation",
        variant: 'warning',
        action: async () => {
          setConfirmModal(prev => ({ ...prev, isLoading: true }));
          try {
            await reservationService.updateReservationStatus(resId, 'annulee');
            await fetchData();
            toast.success("Réservation annulée");
            setConfirmModal(prev => ({ ...prev, isOpen: false, isLoading: false }));
          } catch (err) {
            console.error(err);
            toast.error("Échec de l'annulation");
            setConfirmModal(prev => ({ ...prev, isLoading: false }));
          }
        }
      });
      return;
    }

    try {
      await reservationService.updateReservationStatus(resId, status);
      toast.success("Statut mis à jour");
      fetchData();
    } catch (err) {
      console.error(err);
      toast.error("Échec de la mise à jour");
    }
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
          { label: "Réservations", value: stats?.reservations || 0, icon: Clock, color: "emerald" },
          { label: "En attente", value: stats?.pending || 0, icon: Clock, color: "amber" },
          { label: "Revenu Estimé", value: formatPrice(stats?.revenue || 0), icon: TrendingUp, color: "blue" },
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

      <div className="grid lg:grid-cols-3 gap-10">
        {/* Hotels List */}
        <section id="my-establishments" className="lg:col-span-1 space-y-6">
          <h2 className="text-lg font-black text-text-main uppercase tracking-tight flex items-center gap-2">
            <Building2 className="h-5 w-5 text-primary" /> Mes Hôtels
          </h2>
          <div className="space-y-4">
            {hotels.map(hotel => (
              <div key={hotel.id} className="bg-white rounded-3xl border border-border-base flex items-center justify-between group hover:border-primary/30 hover:shadow-md transition-all overflow-hidden">
            <div 
              onClick={() => user?.verification_status === 'verified' && navigate(`/gerant/hotels/${hotel.id}/edit`)} 
              className={`flex items-center gap-4 p-5 flex-grow group/link ${user?.verification_status === 'verified' ? 'cursor-pointer' : 'cursor-not-allowed opacity-75'}`}
            >
                  <div className="w-14 h-14 bg-gray-50 rounded-2xl overflow-hidden shrink-0 border border-border-base transition-transform group-hover/link:scale-105">
                    <img 
                      src={getImageUrl(hotel.image, `https://picsum.photos/seed/${hotel.id}/200/200`)} 
                      className="w-full h-full object-cover" 
                      alt={hotel.nom} 
                    />
                  </div>
                  <div className="space-y-1">
                    <h3 className="font-bold text-text-main text-base group-hover/link:text-primary transition-colors">{hotel.nom}</h3>
                    <div className="flex flex-wrap items-center gap-3">
                       <p className="text-[10px] text-text-muted font-bold uppercase tracking-tight">{hotel.adresse}</p>
                       <div className="flex items-center gap-2">
                         <div className="flex items-center gap-1 text-blue-500 font-black text-[10px] bg-blue-50 px-2 py-0.5 rounded-lg border border-blue-100">
                           <Bed className="h-3 w-3" />
                           {hotel.total_rooms || 0} Ch.
                         </div>
                         {(hotel as any).min_price && (
                           <div className="flex items-center gap-1 text-emerald-500 font-black text-[10px] bg-emerald-50 px-2 py-0.5 rounded-lg border border-emerald-100">
                             <Tag className="h-3 w-3" />
                             Dès {formatPrice((hotel as any).min_price)}
                           </div>
                         )}
                       </div>
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2 pr-5">
                  <button 
                    disabled={user?.verification_status !== 'verified'}
                    onClick={() => navigate(`/gerant/hotels/${hotel.id}/rooms`)}
                    className="flex items-center gap-2 px-5 py-2.5 bg-emerald-600 text-white hover:bg-emerald-700 rounded-xl transition-all text-[10px] font-black uppercase tracking-widest shadow-lg shadow-emerald-900/10 active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed disabled:grayscale"
                  >
                    <Bed className="h-4 w-4" />
                    Chambres & Types
                  </button>
                  <button 
                    disabled={user?.verification_status !== 'verified'}
                    onClick={() => navigate(`/hotels/${hotel.id}`)}
                    className="p-3 hover:bg-indigo-50 text-text-muted hover:text-primary rounded-2xl transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
                    title="Voir l'hôtel"
                  >
                    <ExternalLink className="h-5 w-5" />
                  </button>
                  <button 
                    disabled={user?.verification_status !== 'verified'}
                    onClick={() => handleDeleteHotel(hotel.id)} 
                    className="p-3 hover:bg-red-50 text-text-muted hover:text-red-500 rounded-2xl transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
                    title="Supprimer"
                  >
                    <Trash2 className="h-5 w-5" />
                  </button>
                </div>
              </div>
            ))}
            {hotels.length === 0 && (
              <div className="p-10 border-2 border-dashed border-border-base rounded-3xl text-center text-text-muted italic text-sm">
                Aucun hôtel enregistré.
              </div>
            )}
          </div>
        </section>

        {/* Recent Reservations */}
        <section id="reservations-management" className="lg:col-span-2 space-y-6">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
            <h2 className="text-lg font-black text-text-main uppercase tracking-tight flex items-center gap-2">
              <Clock className="h-5 w-5 text-primary" /> Réservations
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
                      <th className="px-6 py-4 text-[10px] font-black text-text-muted uppercase tracking-widest">Séjour</th>
                      <th className="px-6 py-4 text-[10px] font-black text-text-muted uppercase tracking-widest">Statut</th>
                      <th className="px-6 py-4 text-[10px] font-black text-text-muted uppercase tracking-widest text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border-base">
                    {reservations
                      .filter(res => {
                        const matchesStatus = statusFilter === 'tous' || res.statut === statusFilter;
                        const name = `${res.client_prenom} ${res.client_nom}`.toLowerCase();
                        const matchesSearch = name.includes(searchQuery.toLowerCase()) || res.hotel_nom?.toLowerCase().includes(searchQuery.toLowerCase());
                        return matchesStatus && matchesSearch;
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
                            <span className="text-[10px] text-text-muted font-bold uppercase">{res.hotel_nom}</span>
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
                            res.statut === 'annulee' ? 'bg-red-50 text-red-600' :
                            'bg-yellow-50 text-yellow-600'
                          }`}>
                            {res.statut}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-right">
                          {res.statut === 'en_attente' && (
                            <div className="flex justify-end gap-2">
                              <button 
                                onClick={() => handleUpdateStatus(res.id, 'confirmee')}
                                className="p-1.5 bg-green-50 text-green-600 rounded-lg hover:bg-green-100 transition-colors"
                                title="Confirmer"
                              >
                                <CheckCircle2 className="h-4 w-4" />
                              </button>
                              <button 
                                onClick={() => handleUpdateStatus(res.id, 'annulee')}
                                className="p-1.5 bg-red-50 text-red-600 rounded-lg hover:bg-red-100 transition-colors"
                                title="Annuler"
                              >
                                <XCircle className="h-4 w-4" />
                              </button>
                            </div>
                          )}
                        </td>
                      </tr>
                    ))}
                    {reservations.filter(res => {
                        const matchesStatus = statusFilter === 'tous' || res.statut === statusFilter;
                        const name = `${res.client_prenom} ${res.client_nom}`.toLowerCase();
                        const matchesSearch = name.includes(searchQuery.toLowerCase()) || res.hotel_nom?.toLowerCase().includes(searchQuery.toLowerCase());
                        return matchesStatus && matchesSearch;
                      }).length === 0 && (
                      <tr>
                        <td colSpan={4} className="py-24 text-center text-text-muted italic text-sm font-medium uppercase tracking-widest bg-gray-50/30">
                          {statusFilter === 'tous' 
                            ? "Aucune réservation trouvée." 
                            : `Aucune réservation "${statusFilter.replace('_', ' ')}".`}
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </section>
      </div>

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

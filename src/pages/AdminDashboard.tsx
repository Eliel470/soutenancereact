import React, { useEffect, useState } from 'react';
import { UserProfile, UserRole, Hotel as HotelType, Review } from '../types';
import { userService } from '../services/userService';
import { statsService } from '../services/statsService';
import { hotelService } from '../services/hotelService';
import { reviewService } from '../services/reviewService';
import { 
  Users, 
  ShieldAlert, 
  MessageSquare,
  BarChart3,
  Star,
  Hotel,
  TrendingUp,
  Eye,
  MessageCircle,
  X,
  EyeOff,
  CheckCircle,
  Loader2,
  CalendarDays,
  FileText,
  Download,
  ExternalLink,
  Wallet2,
  Settings,
  LayoutDashboard,
  ShieldCheck,
  FileCheck
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { formatPrice, getImageUrl } from '../lib/utils';
import { api } from '../services/api';
import { Link } from 'react-router-dom';
import { format, parseISO } from 'date-fns';
import { fr } from 'date-fns/locale';
import { useLocation } from 'react-router-dom';
import ConfirmationModal from '../components/common/ConfirmationModal';
import { toast } from 'react-hot-toast';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer, 
  AreaChart, 
  Area, 
  Legend,
  PieChart,
  Pie,
  Cell
} from 'recharts';

const AdminDashboard: React.FC = () => {
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [hotels, setHotels] = useState<HotelType[]>([]);
  const [reservations, setReservations] = useState<any[]>([]);
  const [payouts, setPayouts] = useState<any[]>([]);
  const [siteSettings, setSiteSettings] = useState<any[]>([]);
  const [stats, setStats] = useState<any>(null);

  // User Role confirmation state
  const [roleModal, setRoleModal] = useState<{
    isOpen: boolean;
    userId: string;
    userName: string;
    currentRole: UserRole;
    selectedRole: UserRole;
    isLoading: boolean;
  }>({
    isOpen: false,
    userId: '',
    userName: '',
    currentRole: 'client',
    selectedRole: 'client',
    isLoading: false
  });

  const [monthlyStats, setMonthlyStats] = useState<any[]>([]);
  const [distributionData, setDistributionData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const location = useLocation();

  // Verification Modal state
  const [verifyModal, setVerifyModal] = useState<{
    isOpen: boolean;
    user: UserProfile | null;
    isLoading: boolean;
    processingId: string | null;
  }>({
    isOpen: false,
    user: null,
    isLoading: false,
    processingId: null
  });

  // User details view modal
  const [viewingUser, setViewingUser] = useState<UserProfile | null>(null);

  // KYC Preview Modal
  const [kycPreview, setKycPreview] = useState<{
    isOpen: boolean;
    url: string;
    title: string;
  }>({
    isOpen: false,
    url: '',
    title: ''
  });

  useEffect(() => {
    if (location.hash) {
      const id = location.hash.substring(1);
      const element = document.getElementById(id);
      if (element) {
        element.scrollIntoView({ behavior: 'smooth' });
      }
    }
  }, [location.hash]);

  // Moderation Modal
  const [isModModalOpen, setIsModModalOpen] = useState(false);
  const [modHotel, setModHotel] = useState<HotelType | null>(null);
  const [hotelReviews, setHotelReviews] = useState<Review[]>([]);
  const [loadingReviews, setLoadingReviews] = useState(false);

  const fetchData = async () => {
    setLoading(true);
    console.log('[AdminDashboard] Fetching all data...');
    try {
      // Helper to fetch data safely without breaking the whole page if one fails
      const safeFetch = async (promise: Promise<any>, fallback: any, name: string) => {
        try {
          return await promise;
        } catch (err) {
          console.error(`[AdminDashboard] Error fetching ${name}:`, err);
          return fallback;
        }
      };

      const [
        allUsers, 
        statsData, 
        allHotels, 
        mStats, 
        distStats, 
        allReservations, 
        payoutData, 
        settingsData
      ] = await Promise.all([
        safeFetch(userService.getAllUsers(), [], 'users'),
        safeFetch(statsService.getAdminStats(), null, 'stats'),
        safeFetch(hotelService.getHotelsAdmin(), [], 'hotels'),
        safeFetch(statsService.getMonthlyAdminStats(), [], 'monthlyStats'),
        safeFetch(statsService.getDistributionStats(), null, 'distribution'),
        safeFetch(api.get('/admin/reservations'), [], 'reservations'),
        safeFetch(api.get('/admin/payouts'), [], 'payouts'),
        safeFetch(api.get('/admin/settings'), [], 'settings')
      ]);

      console.log('[AdminDashboard] Data loaded:', { 
        users: allUsers.length, 
        hotels: allHotels.length, 
        reservations: allReservations.length 
      });

      setUsers(allUsers);
      setStats(statsData);
      setHotels(allHotels);
      setMonthlyStats(mStats);
      setDistributionData(distStats);
      setReservations(allReservations);
      setPayouts(payoutData);
      setSiteSettings(settingsData);
    } catch (err) {
      console.error('[AdminDashboard] Global fetch error:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleUpdateRole = (user: UserProfile) => {
    setRoleModal({
      isOpen: true,
      userId: user.id,
      userName: `${user.prenom} ${user.nom}`,
      currentRole: user.role,
      selectedRole: user.role, // Default to current role
      isLoading: false
    });
  };

  const confirmUpdateRole = async () => {
    if (roleModal.selectedRole === roleModal.currentRole) {
      setRoleModal(prev => ({ ...prev, isOpen: false }));
      return;
    }

    try {
      setRoleModal(prev => ({ ...prev, isLoading: true }));
      await userService.updateUserRole(roleModal.userId, roleModal.selectedRole);
      await fetchData();
      toast.success("Rôle mis à jour");
      setRoleModal(prev => ({ ...prev, isOpen: false, isLoading: false }));
    } catch (err) {
      console.error(err);
      toast.error("Échec de la mise à jour");
      setRoleModal(prev => ({ ...prev, isLoading: false }));
    }
  };

  const handleVerifyUser = async (userId: string, status: 'verified' | 'rejected') => {
    try {
      setVerifyModal(prev => ({ ...prev, isLoading: true, processingId: userId }));
      await userService.verifyUser(userId, status);
      await fetchData();
      toast.success(status === 'verified' ? "Partenaire approuvé !" : "Partenaire rejeté");
      setVerifyModal({ isOpen: false, user: null, isLoading: false, processingId: null });
      if (viewingUser?.id === userId) setViewingUser(null);
    } catch (err) {
      console.error(err);
      toast.error("Erreur lors de la validation");
      setVerifyModal(prev => ({ ...prev, isLoading: false, processingId: null }));
    }
  };

  const exportUserProfilePDF = async (user: UserProfile) => {
    try {
      const { jsPDF } = await import('jspdf');
      const doc = new jsPDF();
      
      // Helper function to load image as base64
      const getBase64ImageFromURL = (url: string): Promise<string> => {
        return new Promise((resolve, reject) => {
          const img = new Image();
          img.setAttribute('crossOrigin', 'anonymous');
          img.onload = () => {
            const canvas = document.createElement('canvas');
            canvas.width = img.width;
            canvas.height = img.height;
            const ctx = canvas.getContext('2d');
            ctx?.drawImage(img, 0, 0);
            const dataURL = canvas.toDataURL('image/jpeg');
            resolve(dataURL);
          };
          img.onerror = (error) => reject(error);
          img.src = url;
        });
      };

      // Header
      doc.setFillColor(79, 70, 229);
      doc.rect(0, 0, 210, 40, 'F');
      
      doc.setTextColor(255, 255, 255);
      doc.setFontSize(22);
      doc.text("DOSSIER PARTENAIRE - GUESTHOUSE", 105, 20, { align: 'center' });
      doc.setFontSize(10);
      doc.text(`Généré le : ${format(new Date(), 'dd/MM/yyyy HH:mm')}`, 105, 30, { align: 'center' });
      
      // User Info
      doc.setTextColor(0, 0, 0);
      doc.setFontSize(14);
      doc.text("INFORMATIONS PERSONNELLES", 20, 55);
      doc.setDrawColor(79, 70, 229);
      doc.line(20, 57, 190, 57);
      
      doc.setFontSize(11);
      let y = 65;
      doc.text(`Prénom : ${user.prenom}`, 25, y);
      doc.text(`Nom : ${user.nom}`, 25, y + 10);
      doc.text(`Email : ${user.email}`, 25, y + 20);
      doc.text(`Téléphone : ${user.phone || 'Non renseigné'}`, 25, y + 30);
      doc.text(`Numéro IFU : ${user.ifu || 'Non renseigné'}`, 25, y + 40);
      doc.text(`Status : ${user.verification_status}`, 25, y + 50);
      doc.text(`Date d'inscription : ${user.created_at ? format(new Date(user.created_at), 'dd/MM/yyyy') : 'N/A'}`, 25, y + 60);

      y += 85;
      doc.setFontSize(14);
      doc.text("IMAGES DE VÉRIFICATION", 20, y);
      doc.line(20, y + 2, 190, y + 2);
      
      y += 15;

      // Add Recto
      if (user.kyc_doc_recto) {
        try {
          const imgData = await getBase64ImageFromURL(getImageUrl(user.kyc_doc_recto));
          doc.setFontSize(9);
          doc.text("RECTO :", 25, y);
          doc.addImage(imgData, 'JPEG', 25, y + 5, 80, 50);
        } catch (e) {
          doc.text("Impossible de charger l'image Recto", 25, y + 5);
        }
      }

      // Add Verso
      if (user.kyc_doc_verso) {
        try {
          const imgData = await getBase64ImageFromURL(getImageUrl(user.kyc_doc_verso));
          doc.setFontSize(9);
          doc.text("VERSO :", 115, y);
          doc.addImage(imgData, 'JPEG', 115, y + 5, 80, 50);
        } catch (e) {
          doc.text("Impossible de charger l'image Verso", 115, y + 5);
        }
      }
      
      // Footer
      doc.setFontSize(8);
      doc.text("Document confidentiel généré par GuestHouse Administration", 105, 285, { align: 'center' });
      
      doc.save(`Dossier_Partenaire_${user.nom}_${user.prenom}.pdf`);
      toast.success("Dossier complet téléchargé");
    } catch (err) {
      console.error(err);
      toast.error("Erreur lors de la génération du PDF");
    }
  };

  const openModeration = async (hotel: HotelType) => {
    setModHotel(hotel);
    setIsModModalOpen(true);
    setLoadingReviews(true);
    try {
      const reviews = await reviewService.getHotelReviewsForAdmin(hotel.id);
      setHotelReviews(reviews);
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingReviews(false);
    }
  };

  const handleUpdateHotelStatus = async (hotelId: string, status: string) => {
    try {
      await api.put(`/admin/hotels/${hotelId}/status`, { status });
      await fetchData();
      toast.success(`Statut de l'hôtel mis à jour : ${status}`);
    } catch (err) {
      console.error(err);
      toast.error("Erreur lors de la mise à jour du statut");
    }
  };

  const toggleVisibility = async (reviewId: string, currentVisible: boolean) => {
    try {
      await reviewService.updateVisibility(reviewId, !currentVisible);
      setHotelReviews(prev => prev.map(r => r.id === reviewId ? { ...r, visible: !currentVisible ? 1 : 0 } : r));
    } catch (err) {
      console.error(err);
    }
  };

  const handleUpdateSetting = async (key: string, value: string) => {
    try {
      await api.put(`/admin/settings/${key}`, { value });
      await fetchData();
      toast.success("Paramètre mis à jour");
    } catch (err) {
      console.error(err);
      toast.error("Erreur mise à jour");
    }
  };

  const dashboardStats = stats ? [
    { label: "Utilisateurs", value: stats.users, icon: Users, color: "blue" },
    { label: "Hôtels", value: stats.hotels, icon: Hotel, color: "indigo" },
    { label: "Revenu Total", value: formatPrice(stats.revenue), icon: TrendingUp, color: "green" },
  ] : [];

  const formatMonth = (monthStr: string) => {
    try {
      return format(parseISO(monthStr + '-01'), 'MMM yy', { locale: fr });
    } catch {
      return monthStr;
    }
  };

  if (loading) return (
    <div className="flex flex-col items-center justify-center p-40 space-y-6">
      <Loader2 className="h-12 w-12 animate-spin text-blue-600" />
      <p className="text-gray-400 font-black uppercase tracking-widest text-xs">Initialisation du Centre d'Administration...</p>
    </div>
  );

  return (
    <div className="max-w-7xl mx-auto px-4 py-12">
      <main className="space-y-24">
        {/* Header section (re-introduced or simplified since mobile header was removed) */}
        <header className="flex items-center gap-4">
          <div className="p-3 bg-blue-50 text-blue-600 rounded-2xl border border-blue-100">
            <ShieldAlert className="h-6 w-6" />
          </div>
          <div className="space-y-1">
            <div className="text-[10px] font-black text-blue-600 uppercase tracking-[0.4em]">Administration</div>
            <h1 className="text-4xl font-black text-gray-900 tracking-tighter leading-none uppercase">Panel de Pilotage</h1>
          </div>
        </header>

        {/* Vue d'ensemble (Stats) */}
        <section id="stats" className="space-y-16">
          <div className="grid md:grid-cols-3 gap-8">
            {dashboardStats.length > 0 ? dashboardStats.map((stat, i) => (
              <motion.div 
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.1 }}
                key={i} 
                className="bg-white p-8 rounded-[40px] border border-gray-100 shadow-sm flex items-center justify-between group hover:shadow-xl hover:border-blue-100 transition-all cursor-default"
              >
                <div className="space-y-1">
                  <div className="text-3xl font-black text-gray-900 transition-transform group-hover:scale-105">{stat.value}</div>
                  <div className="text-gray-400 font-black uppercase text-[10px] tracking-widest">{stat.label}</div>
                </div>
                <div className={`p-4 rounded-3xl group-hover:rotate-12 transition-transform ${
                  stat.color === 'blue' ? 'bg-blue-50 text-blue-600' :
                  stat.color === 'indigo' ? 'bg-indigo-50 text-indigo-600' :
                  'bg-emerald-50 text-emerald-600'
                }`}>
                  <stat.icon className="h-8 w-8" />
                </div>
              </motion.div>
            )) : (
              // Placeholder if stats are null or empty
              [1, 2, 3].map((_, i) => (
                <div key={i} className="bg-gray-50 h-32 rounded-[40px] animate-pulse border border-gray-100" />
              ))
            )}
          </div>
        </section>

      {/* Charts Section */}
      <section id="performance-analysis" className="space-y-8">
        <div className="flex justify-between items-center">
          <h2 className="text-2xl font-black flex items-center gap-3 uppercase tracking-tight">
            <BarChart3 className="h-6 w-6 text-indigo-600" /> Analyses de Performances
          </h2>
          <div className="text-[10px] font-black text-gray-400 uppercase tracking-widest flex items-center gap-2">
            <CalendarDays className="h-4 w-4" /> 12 derniers mois
          </div>
        </div>

        <div className="grid lg:grid-cols-2 gap-10">
          {/* Revenue Chart */}
          <div className="bg-white p-10 rounded-[48px] border border-gray-100 shadow-sm hover:shadow-lg transition-all space-y-8">
            <header className="flex justify-between items-start">
              <div className="space-y-1">
                <h3 className="text-lg font-black text-gray-900 uppercase tracking-tight">Évolution du Revenu</h3>
                <p className="text-xs text-gray-400 font-medium">Croissance mensuelle du chiffre d'affaires consolidé.</p>
              </div>
              <TrendingUp className="h-5 w-5 text-green-500" />
            </header>
            <div className="h-[300px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={monthlyStats} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="colorRev" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#4F46E5" stopOpacity={0.1}/>
                      <stop offset="95%" stopColor="#4F46E5" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F1F5F9" />
                  <XAxis 
                    dataKey="month" 
                    tickFormatter={formatMonth}
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 10, fontWeight: 700, fill: '#94A3B8' }}
                  />
                  <YAxis 
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 10, fontWeight: 700, fill: '#94A3B8' }}
                    tickFormatter={(val) => `${val / 1000}k`}
                  />
                  <Tooltip 
                    contentStyle={{ borderRadius: '24px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)', padding: '16px' }}
                    labelFormatter={formatMonth}
                    formatter={(value: number) => [formatPrice(value), 'Revenu']}
                  />
                  <Area type="monotone" dataKey="revenue" stroke="#4F46E5" strokeWidth={4} fillOpacity={1} fill="url(#colorRev)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Bookings Chart */}
          <div className="bg-white p-10 rounded-[48px] border border-gray-100 shadow-sm hover:shadow-lg transition-all space-y-8">
            <header className="flex justify-between items-start">
              <div className="space-y-1">
                <h3 className="text-lg font-black text-gray-900 uppercase tracking-tight">Volume de Réservations</h3>
                <p className="text-xs text-gray-400 font-medium">Nombre de séjours confirmés par période mensuelle.</p>
              </div>
              <CalendarDays className="h-5 w-5 text-blue-500" />
            </header>
            <div className="h-[300px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={monthlyStats} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F1F5F9" />
                  <XAxis 
                    dataKey="month" 
                    tickFormatter={formatMonth}
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 10, fontWeight: 700, fill: '#94A3B8' }}
                  />
                  <YAxis 
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 10, fontWeight: 700, fill: '#94A3B8' }}
                  />
                  <Tooltip 
                    cursor={{ fill: '#F8FAFC' }}
                    contentStyle={{ borderRadius: '24px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)', padding: '16px' }}
                    labelFormatter={formatMonth}
                    formatter={(value: number) => [value, 'Réservations']}
                  />
                  <Bar dataKey="bookings" fill="#10B981" radius={[8, 8, 0, 0]} barSize={24} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {distributionData && (
          <div className="grid lg:grid-cols-2 gap-10">
            {/* Roles Distribution */}
            <div className="bg-white p-10 rounded-[48px] border border-gray-100 shadow-sm space-y-6">
              <h3 className="text-lg font-black text-gray-900 uppercase tracking-tight">Distribution des Rôles</h3>
              <div className="h-[250px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={distributionData.roles}
                      cx="50%"
                      cy="50%"
                      innerRadius={60}
                      outerRadius={80}
                      paddingAngle={5}
                      dataKey="count"
                      nameKey="role"
                    >
                      {distributionData.roles.map((entry: any, index: number) => (
                        <Cell key={`cell-${index}`} fill={['#4F46E5', '#10B981', '#F59E0B'][index % 3]} />
                      ))}
                    </Pie>
                    <Tooltip 
                       contentStyle={{ borderRadius: '20px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                    />
                    <Legend iconType="circle" />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Stars Distribution */}
            <div className="bg-white p-10 rounded-[48px] border border-gray-100 shadow-sm space-y-6">
              <h3 className="text-lg font-black text-gray-900 uppercase tracking-tight">Établissements par Étoiles</h3>
              <div className="h-[250px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart layout="vertical" data={distributionData.stars} margin={{ left: 20 }}>
                    <XAxis type="number" hide />
                    <YAxis dataKey="stars" type="category" tickFormatter={(val) => `${val} ★`} axisLine={false} tickLine={false} />
                    <Tooltip cursor={{ fill: 'transparent' }} />
                    <Bar dataKey="count" fill="#6366F1" radius={[0, 8, 8, 0]} barSize={20} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        )}
      </section>

      <div className="grid lg:grid-cols-1 gap-16">
        {/* Partner Validation Selection */}
        <section id="partner-validation" className="space-y-8">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
            <div className="space-y-1">
              <h2 className="text-xl font-black text-text-main tracking-tight flex items-center gap-3">
                <CheckCircle className="h-6 w-6 text-amber-500" /> Validation des Partenaires
              </h2>
              <p className="text-[10px] text-text-muted font-bold uppercase tracking-widest">Gérants inscrits en attente de vérification IFU</p>
            </div>
          </div>

          <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-6">
            {users.filter(u => u.role === 'gerant' && u.verification_status === 'pending').length > 0 ? (
              users.filter(u => u.role === 'gerant' && u.verification_status === 'pending').map(u => (
                <div key={u.id} className="bg-white p-6 rounded-[32px] border border-amber-100 shadow-sm hover:shadow-md transition-all space-y-4">
                  {/* ... same content ... */}
                  <div className="flex items-center gap-4">
                    <div className="h-12 w-12 bg-amber-50 text-amber-600 flex items-center justify-center rounded-2xl font-black text-xs">
                      {u.prenom?.[0]}{u.nom?.[0]}
                    </div>
                    <div>
                      <div className="font-bold text-gray-900">{u.prenom} {u.nom}</div>
                      <div className="text-[10px] text-text-muted font-medium truncate max-w-[150px]">{u.email}</div>
                    </div>
                  </div>
                  
                  <div className="bg-gray-50 p-4 rounded-2xl space-y-2">
                    <div className="flex justify-between items-center text-[10px] font-black uppercase tracking-widest text-text-muted">
                      <span>Numéro IFU</span>
                      <span className="text-text-main">{u.ifu || 'Non fourni'}</span>
                    </div>
                    <div className="flex justify-between items-center text-[10px] font-black uppercase tracking-widest text-text-muted">
                      <span>Téléphone</span>
                      <span className="text-text-main">{u.phone || 'Non fourni'}</span>
                    </div>
                    
                    <div className="pt-2 border-t border-gray-100 grid grid-cols-2 gap-2">
                      <div className="space-y-1">
                        <span className="text-[9px] font-black uppercase tracking-widest text-text-muted block">Recto</span>
                        {u.kyc_doc_recto ? (
                          <button 
                            onClick={() => setKycPreview({ isOpen: true, url: getImageUrl(u.kyc_doc_recto!), title: 'KYC - Recto' })}
                            className="w-full aspect-video bg-gray-100 rounded-lg overflow-hidden border border-border-base group relative"
                          >
                            <img src={getImageUrl(u.kyc_doc_recto)} className="w-full h-full object-cover group-hover:scale-110 transition-transform" />
                            <div className="absolute inset-0 bg-black/20 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                              <Eye className="h-4 w-4 text-white" />
                            </div>
                          </button>
                        ) : (
                          <div className="w-full aspect-video bg-gray-100 rounded-lg flex items-center justify-center text-[8px] font-bold text-gray-400">Non fourni</div>
                        )}
                      </div>
                      <div className="space-y-1">
                        <span className="text-[9px] font-black uppercase tracking-widest text-text-muted block">Verso</span>
                        {u.kyc_doc_verso ? (
                          <button 
                            onClick={() => setKycPreview({ isOpen: true, url: getImageUrl(u.kyc_doc_verso!), title: 'KYC - Verso' })}
                            className="w-full aspect-video bg-gray-100 rounded-lg overflow-hidden border border-border-base group relative"
                          >
                            <img src={getImageUrl(u.kyc_doc_verso)} className="w-full h-full object-cover group-hover:scale-110 transition-transform" />
                            <div className="absolute inset-0 bg-black/20 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                              <Eye className="h-4 w-4 text-white" />
                            </div>
                          </button>
                        ) : (
                          <div className="w-full aspect-video bg-gray-100 rounded-lg flex items-center justify-center text-[8px] font-bold text-gray-400">Non fourni</div>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex gap-2">
                    <button 
                      onClick={() => setViewingUser(u)}
                      className="px-3 bg-indigo-50 text-indigo-600 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-indigo-600 hover:text-white transition-all active:scale-95"
                    >
                      <Eye className="h-3.5 w-3.5" />
                    </button>
                    <button 
                      onClick={() => handleVerifyUser(u.id, 'verified')}
                      disabled={verifyModal.isLoading && verifyModal.processingId === u.id}
                      className="flex-1 bg-emerald-500 text-white py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-emerald-600 transition-all active:scale-95 disabled:opacity-50 flex items-center justify-center gap-2"
                    >
                      {verifyModal.isLoading && verifyModal.processingId === u.id ? <Loader2 className="h-3 w-3 animate-spin" /> : 'Approuver'}
                    </button>
                    <button 
                      onClick={() => setVerifyModal({ isOpen: true, user: u, isLoading: false, processingId: u.id })}
                      className="px-4 bg-red-50 text-red-600 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-red-600 hover:text-white transition-all active:scale-95"
                    >
                      Rejeter
                    </button>
                  </div>
                </div>
              ))
            ) : (
              <div className="col-span-full py-12 bg-white rounded-[32px] border border-dashed border-gray-200 flex flex-col items-center justify-center text-gray-400 space-y-2">
                <CheckCircle className="h-8 w-8 opacity-20" />
                <p className="text-[10px] font-black uppercase tracking-widest">Aucune demande en attente</p>
              </div>
            )}
          </div>
        </section>

        {/* Reservations Management */}
        <section id="reservations-management" className="space-y-8">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
            <div className="space-y-1">
              <h2 className="text-xl font-black text-text-main tracking-tight flex items-center gap-3">
                <CalendarDays className="h-6 w-6 text-emerald-600" /> Gestion des Réservations
              </h2>
              <p className="text-[10px] text-text-muted font-bold uppercase tracking-widest">Suivi en temps réel de toutes les réservations du système</p>
            </div>
            <div className="text-[10px] font-black text-gray-400 bg-gray-50 border border-gray-100 px-4 py-2 rounded-full uppercase tracking-widest">{reservations.length} réservations totales</div>
          </div>

          <div className="bg-white rounded-[40px] border border-border-base overflow-hidden shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead>
                  <tr className="bg-gray-50/50 border-b border-border-base">
                    <th className="px-8 py-5 text-[10px] font-black text-text-muted uppercase tracking-[0.2em]">Client</th>
                    <th className="px-8 py-5 text-[10px] font-black text-text-muted uppercase tracking-[0.2em]">Établissement</th>
                    <th className="px-8 py-5 text-[10px] font-black text-text-muted uppercase tracking-[0.2em]">Séjour</th>
                    <th className="px-8 py-5 text-[10px] font-black text-text-muted uppercase tracking-[0.2em] text-center">Statut</th>
                    <th className="px-8 py-5 text-[10px] font-black text-text-muted uppercase tracking-[0.2em] text-right">Montant</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border-base">
                  {reservations.slice(0, 10).map((res: any) => (
                    <tr key={res.id} className="hover:bg-emerald-50/10 transition-colors group">
                      <td className="px-8 py-5">
                        <div className="flex flex-col">
                          <span className="font-bold text-gray-900">{res.client_prenom} {res.client_nom}</span>
                          <span className="text-[10px] text-text-muted">{res.client_email}</span>
                        </div>
                      </td>
                      <td className="px-8 py-5">
                        <div className="flex flex-col">
                          <span className="font-bold text-gray-900">{res.hotel_nom}</span>
                          <span className="text-[10px] text-primary uppercase font-black tracking-tighter">{res.chambre_type}</span>
                        </div>
                      </td>
                      <td className="px-8 py-5">
                        <div className="flex items-center gap-2 text-[11px] font-bold text-gray-900">
                          {res.date_arrivee && res.date_depart ? (
                            <>
                              <span>{format(new Date(res.date_arrivee), 'dd MMM', { locale: fr })}</span>
                              <div className="h-px w-3 bg-gray-300" />
                              <span>{format(new Date(res.date_depart), 'dd MMM', { locale: fr })}</span>
                            </>
                          ) : 'N/A'}
                        </div>
                      </td>
                      <td className="px-8 py-5 text-center">
                        <span className={`px-3 py-1 rounded-full text-[9px] font-black uppercase tracking-widest border ${
                          res.statut === 'confirmee' ? 'bg-emerald-50 text-emerald-600 border-emerald-100' :
                          res.statut === 'en_attente' ? 'bg-amber-50 text-amber-600 border-amber-100' :
                          'bg-red-50 text-red-600 border-red-100'
                        }`}>
                          {res.statut === 'confirmee' ? 'Confirmé' : res.statut === 'en_attente' ? 'En Attente' : 'Annulé'}
                        </span>
                      </td>
                      <td className="px-8 py-5 text-right">
                        <span className="font-black text-gray-900">{formatPrice(res.prix_total || 0)}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {reservations.length > 10 && (
              <div className="p-4 bg-gray-50/50 border-t border-border-base text-center">
                <button className="text-[10px] font-black text-primary uppercase tracking-widest hover:underline">Voir les {reservations.length - 10} autres réservations</button>
              </div>
            )}
          </div>
        </section>

        {/* Finance & Commissions Management */}
        <section id="finance-management" className="space-y-8">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
            <div className="space-y-1">
              <h2 className="text-xl font-black text-text-main tracking-tight flex items-center gap-3">
                <Wallet2 className="h-6 w-6 text-indigo-600" /> Finances & Commissions
              </h2>
              <p className="text-[10px] text-text-muted font-bold uppercase tracking-widest">Suivi des revenus, commissions et sommes dues aux partenaires</p>
            </div>
            <div className="text-[10px] font-black text-indigo-400 bg-indigo-50 border border-indigo-100 px-4 py-2 rounded-full uppercase tracking-widest">Taux commission: 15%</div>
          </div>

          <div className="bg-white rounded-[40px] border border-border-base overflow-hidden shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead>
                  <tr className="bg-gray-50/50 border-b border-border-base">
                    <th className="px-8 py-5 text-[10px] font-black text-text-muted uppercase tracking-[0.2em]">Hôtel / Gérant</th>
                    <th className="px-8 py-5 text-[10px] font-black text-text-muted uppercase tracking-[0.2em]">Réservations</th>
                    <th className="px-8 py-5 text-[10px] font-black text-text-muted uppercase tracking-[0.2em] text-right">Volume Total</th>
                    <th className="px-8 py-5 text-[10px] font-black text-text-muted uppercase tracking-[0.2em] text-right text-indigo-600">Commission Platforme</th>
                    <th className="px-8 py-5 text-[10px] font-black text-text-muted uppercase tracking-[0.2em] text-right text-emerald-600">Dû au partenaire</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border-base">
                  {payouts.map((pay: any) => (
                    <tr key={pay.hotel_id} className="hover:bg-indigo-50/10 transition-colors group">
                      <td className="px-8 py-5">
                        <div className="flex flex-col">
                          <span className="font-bold text-gray-900">{pay.hotel_nom}</span>
                          <span className="text-[10px] text-text-muted">{pay.gerant_prenom} {pay.gerant_nom}</span>
                        </div>
                      </td>
                      <td className="px-8 py-5">
                         <span className="font-bold text-gray-900">{pay.total_bookings}</span>
                      </td>
                      <td className="px-8 py-5 text-right font-black text-gray-900">
                          {formatPrice(pay.total_revenue || 0)}
                      </td>
                      <td className="px-8 py-5 text-right font-black text-indigo-600">
                          {formatPrice(pay.commission_due || 0)}
                      </td>
                      <td className="px-8 py-5 text-right font-black text-emerald-600">
                          {formatPrice(pay.payable_to_manager || 0)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        {/* User Management */}
        <section id="user-roles" className="space-y-8">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
            <div className="space-y-1">
              <h2 className="text-xl font-black text-text-main tracking-tight flex items-center gap-3">
                <Users className="h-6 w-6 text-blue-600" /> Gestion des Rôles
              </h2>
              <p className="text-[10px] text-text-muted font-bold uppercase tracking-widest">Contrôlez les accès et permissions des utilisateurs</p>
            </div>
            <div className="text-[10px] font-black text-gray-400 bg-gray-50 border border-gray-100 px-4 py-2 rounded-full uppercase tracking-widest">{users.length} comptes enregistrés</div>
          </div>
          
          <div className="bg-white rounded-[40px] border border-border-base overflow-hidden shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead>
                  <tr className="bg-gray-50/50 border-b border-border-base">
                    <th className="px-8 py-5 text-[10px] font-black text-text-muted uppercase tracking-[0.2em]">Utilisateur</th>
                    <th className="px-8 py-5 text-[10px] font-black text-text-muted uppercase tracking-[0.2em] text-center">Vérification</th>
                    <th className="px-8 py-5 text-[10px] font-black text-text-muted uppercase tracking-[0.2em] text-center">Rôle Actuel</th>
                    <th className="px-8 py-5 text-[10px] font-black text-text-muted uppercase tracking-[0.2em] text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border-base">
                  {users.map(u => (
                    <tr key={u.id} className="hover:bg-blue-50/10 transition-colors group">
                      <td className="px-8 py-5">
                        <div className="flex items-center gap-4">
                          <div className="h-10 w-10 bg-blue-100 text-blue-600 flex items-center justify-center rounded-xl font-black text-[10px] uppercase shadow-sm group-hover:scale-110 transition-transform">
                            {u.prenom?.[0]}{u.nom?.[0]}
                          </div>
                          <div>
                            <div className="font-bold text-gray-900 group-hover:text-blue-600 transition-colors">{u.prenom} {u.nom}</div>
                            <div className="text-[10px] text-text-muted font-medium lowercase tracking-tighter">{u.email}</div>
                            {u.ifu && <div className="text-[9px] text-primary font-black uppercase mt-1">IFU: {u.ifu}</div>}
                          </div>
                        </div>
                      </td>
                      <td className="px-8 py-5 text-center">
                        <span className={`px-3 py-1 rounded-full text-[9px] font-black uppercase tracking-widest border ${
                          u.verification_status === 'verified' ? 'bg-emerald-50 text-emerald-600 border-emerald-100' :
                          u.verification_status === 'pending' ? 'bg-amber-50 text-amber-600 border-amber-100' :
                          'bg-red-50 text-red-600 border-red-100'
                        }`}>
                          {u.verification_status === 'pending' ? 'En Attente' : u.verification_status === 'verified' ? 'Vérifié' : 'Rejeté'}
                        </span>
                      </td>
                      <td className="px-8 py-5 text-center">
                        <span className={`px-4 py-1.5 rounded-full text-[9px] font-black uppercase tracking-[0.1em] border ${
                          u.role === 'admin' ? 'bg-red-50 text-red-600 border-red-100' :
                          u.role === 'gerant' ? 'bg-indigo-50 text-indigo-600 border-indigo-100' :
                          'bg-emerald-50 text-emerald-600 border-emerald-100'
                        }`}>
                          {u.role}
                        </span>
                      </td>
                      <td className="px-8 py-5 text-right space-x-2">
                        {u.role === 'gerant' && u.verification_status !== 'verified' && (
                          <button 
                            onClick={() => handleVerifyUser(u.id, 'verified')}
                            className="bg-emerald-500 text-white p-2 rounded-xl text-[10px] font-black uppercase hover:bg-emerald-600 transition-all shadow-sm"
                            title="Confirmer l'identité"
                          >
                            <ShieldCheck className="h-4 w-4" />
                          </button>
                        )}
                        <button 
                          onClick={() => handleUpdateRole(u)}
                          className="bg-white border border-border-base text-text-main px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-gray-900 hover:text-white hover:border-gray-900 transition-all shadow-sm active:scale-95"
                        >
                          Changer le Rôle
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        {/* Hotel & Reviews Management */}
        <section id="hotel-management" className="space-y-8">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
            <div className="space-y-1">
              <h2 className="text-xl font-black text-text-main tracking-tight flex items-center gap-3">
                <Hotel className="h-6 w-6 text-indigo-600" /> Gestion des Établissements
              </h2>
              <p className="text-[10px] text-text-muted font-bold uppercase tracking-widest">Surveillance de la qualité et modération des avis</p>
            </div>
            <div className="text-[10px] font-black text-gray-400 bg-gray-50 border border-gray-100 px-4 py-2 rounded-full uppercase tracking-widest">{hotels.length} établissements actifs</div>
          </div>

          <div className="bg-white rounded-[40px] border border-border-base overflow-hidden shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead>
                  <tr className="bg-gray-50/50 border-b border-border-base">
                    <th className="px-8 py-5 text-[10px] font-black text-text-muted uppercase tracking-[0.2em]">Hôtel</th>
                    <th className="px-8 py-5 text-[10px] font-black text-text-muted uppercase tracking-[0.2em]">Propriétaire</th>
                    <th className="px-8 py-5 text-[10px] font-black text-text-muted uppercase tracking-[0.2em] text-center">Statut</th>
                    <th className="px-8 py-5 text-[10px] font-black text-text-muted uppercase tracking-[0.2em] text-center">Note Moy.</th>
                    <th className="px-8 py-5 text-[10px] font-black text-text-muted uppercase tracking-[0.2em] text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border-base">
                  {hotels.map(h => (
                    <tr key={h.id} className="hover:bg-indigo-50/10 transition-colors group">
                      <td className="px-8 py-5">
                        <div className="flex items-center gap-4">
                          <div className="h-12 w-14 bg-gray-100 rounded-2xl overflow-hidden shrink-0 shadow-sm transition-transform group-hover:scale-105">
                            <img 
                              src={getImageUrl(h.image, `https://picsum.photos/seed/${h.id}/100/100`)} 
                              className="w-full h-full object-cover" 
                              alt={h.nom} 
                            />
                          </div>
                          <div>
                            <div className="font-bold text-gray-900 group-hover:text-indigo-600 transition-colors line-clamp-1">{h.nom}</div>
                            <div className="text-[9px] text-text-muted font-black uppercase tracking-tighter">{h.adresse.split(',')[0]}</div>
                          </div>
                        </div>
                      </td>
                      <td className="px-8 py-5">
                        <div className="flex flex-col">
                          <span className="text-sm font-bold text-gray-900">{h.gerant_prenom} {h.gerant_nom}</span>
                          <span className="text-[10px] text-primary font-black mt-1">{h.gerant_phone}</span>
                        </div>
                      </td>
                      <td className="px-8 py-5 text-center">
                        <div className="flex flex-col items-center">
                          <span className={`px-3 py-1 rounded-full text-[9px] font-black uppercase tracking-widest border ${
                            h.statut === 'approuve' ? 'bg-emerald-50 text-emerald-600 border-emerald-100' :
                            h.statut === 'en_attente' ? 'bg-amber-50 text-amber-600 border-amber-100' :
                            'bg-red-50 text-red-600 border-red-100'
                          }`}>
                            {h.statut === 'en_attente' ? 'En Attente' : h.statut === 'approuve' ? 'Approuvé' : 'Suspendu'}
                          </span>
                        </div>
                      </td>
                      <td className="px-8 py-5 text-center">
                        <div className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-amber-50 rounded-xl text-amber-600 font-black text-xs border border-amber-100 shadow-sm">
                           <Star className="h-3.5 w-3.5 fill-current" />
                           {h.avg_rating ? h.avg_rating.toFixed(1) : 'N/A'}
                        </div>
                      </td>
                      <td className="px-8 py-5 text-right flex items-center justify-end gap-2">
                        {h.statut === 'en_attente' && (
                          <button 
                            onClick={() => handleUpdateHotelStatus(h.id, 'approuve')}
                            className="bg-emerald-500 text-white p-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-emerald-600 transition-all shadow-sm active:scale-95"
                            title="Approuver l'hôtel"
                          >
                            <CheckCircle className="h-4 w-4" />
                          </button>
                        )}
                        {h.statut === 'approuve' ? (
                           <button 
                            onClick={() => handleUpdateHotelStatus(h.id, 'suspendu')}
                            className="bg-red-50 text-red-600 p-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-red-600 hover:text-white transition-all shadow-sm active:scale-95"
                            title="Suspendre l'hôtel"
                           >
                              <EyeOff className="h-4 w-4" />
                           </button>
                        ) : (
                          h.statut === 'suspendu' && (
                            <button 
                              onClick={() => handleUpdateHotelStatus(h.id, 'approuve')}
                              className="bg-emerald-50 text-emerald-600 p-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-emerald-600 hover:text-white transition-all shadow-sm active:scale-95"
                              title="Réactiver l'hôtel"
                            >
                              <Eye className="h-4 w-4" />
                            </button>
                          )
                        )}
                        <button 
                          onClick={() => openModeration(h)}
                          className="inline-flex items-center gap-2.5 bg-indigo-50 text-indigo-600 p-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-indigo-600 hover:text-white transition-all shadow-sm active:scale-95"
                          title="Modérer les Avis"
                        >
                          <MessageCircle className="h-4 w-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        {/* Site Settings Management */}
        <section id="site-settings" className="space-y-8">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
            <div className="space-y-1">
              <h2 className="text-xl font-black text-text-main tracking-tight flex items-center gap-3">
                <Settings className="h-6 w-6 text-gray-700" /> Configuration de la Plateforme
              </h2>
              <p className="text-[10px] text-text-muted font-bold uppercase tracking-widest">Paramètres globaux du site et variables système</p>
            </div>
          </div>

          <div className="grid md:grid-cols-2 gap-8">
            {siteSettings.map((s: any) => (
              <div key={s.key} className="bg-white p-8 rounded-[40px] border border-border-base shadow-sm hover:shadow-md transition-all space-y-6">
                <div className="flex justify-between items-start">
                  <div className="space-y-1">
                    <div className="text-[10px] font-black text-gray-400 uppercase tracking-widest">{s.key}</div>
                    <h3 className="text-sm font-black text-text-main uppercase tracking-tight">{s.description || 'Paramètre système'}</h3>
                  </div>
                </div>
                
                <div className="flex gap-4">
                  <input 
                    type="text" 
                    defaultValue={s.value}
                    onBlur={(e) => handleUpdateSetting(s.key, e.target.value)}
                    className="flex-1 bg-gray-50 border border-border-base px-6 py-3 rounded-2xl text-sm font-bold text-text-main focus:ring-2 focus:ring-primary focus:border-transparent outline-none transition-all"
                  />
                </div>
                
                <div className="flex items-center gap-2 text-[9px] font-black text-text-muted uppercase tracking-widest">
                  <div className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                  Dernière mise à jour : {s.updated_at ? format(new Date(s.updated_at), 'dd/MM/yyyy HH:mm') : 'Initiale'}
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </main>

      {/* Moderation Modal */}
      <AnimatePresence>
        {isModModalOpen && modHotel && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
            <motion.div 
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="bg-white w-full max-w-2xl rounded-[40px] overflow-hidden shadow-2xl flex flex-col max-h-[80vh]"
            >
              <div className="p-8 border-b border-border-base flex justify-between items-center bg-gray-50/50">
                <div className="space-y-1">
                  <h3 className="text-xl font-black text-text-main tracking-tight uppercase">Modération : {modHotel.nom}</h3>
                  <p className="text-xs text-text-muted font-medium">Gérez la visibilité des avis clients pour cet établissement.</p>
                </div>
                <button onClick={() => setIsModModalOpen(false)} className="p-2 hover:bg-white rounded-full transition-colors border border-transparent hover:border-border-base shadow-sm">
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-8 space-y-6">
                {loadingReviews ? (
                  <div className="flex flex-col items-center justify-center py-20 space-y-4">
                    <Loader2 className="h-8 w-8 animate-spin text-primary" />
                    <p className="text-xs font-bold text-text-muted uppercase tracking-widest">Chargement des avis...</p>
                  </div>
                ) : hotelReviews.length === 0 ? (
                  <div className="text-center py-20 italic text-text-muted">Aucun avis pour cet hôtel.</div>
                ) : (
                  hotelReviews.map((review) => (
                    <div key={review.id} className={`p-6 rounded-3xl border transition-all ${review.visible ? 'bg-white border-border-base' : 'bg-red-50/30 border-red-100 opacity-75'}`}>
                      <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
                        <div className="space-y-4 flex-1">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-3">
                              <div className="h-8 w-8 bg-indigo-50 rounded-lg flex items-center justify-center text-primary font-black text-[10px]">
                                {review.prenom[0]}
                              </div>
                              <div>
                                <div className="text-sm font-black text-text-main">{review.prenom} {review.nom}</div>
                                <div className="text-[10px] text-text-muted font-bold uppercase">
                                  Posté le {format(new Date(review.created_at || ''), 'dd MMM yyyy', { locale: fr })}
                                </div>
                              </div>
                            </div>
                            <div className="flex items-center gap-1 text-amber-500 bg-amber-50 px-2 py-0.5 rounded-md border border-amber-100">
                              <Star className="h-3 w-3 fill-current" />
                              <span className="text-xs font-black">{review.note}</span>
                            </div>
                          </div>
                          <p className="text-sm text-text-main leading-relaxed font-medium">"{review.commentaire}"</p>
                        </div>
                        <div className="shrink-0 flex md:flex-col gap-2">
                          <button 
                            onClick={() => toggleVisibility(review.id, !!review.visible)}
                            className={`flex items-center justify-center gap-2 px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${
                              review.visible 
                                ? 'bg-red-50 text-red-600 hover:bg-red-100 border border-red-100' 
                                : 'bg-emerald-50 text-emerald-600 hover:bg-emerald-100 border border-emerald-100'
                            }`}
                          >
                            {review.visible ? (
                              <><EyeOff className="h-3 w-3" /> Masquer</>
                            ) : (
                              <><Eye className="h-3 w-3" /> Afficher</>
                            )}
                          </button>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Role Selection Modal */}
      <AnimatePresence>
        {roleModal.isOpen && (
          <div className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="bg-white w-full max-w-md rounded-[40px] p-8 shadow-2xl relative space-y-6"
            >
              <div className="text-center space-y-2">
                <div className="p-4 bg-amber-50 text-amber-600 rounded-full w-fit mx-auto">
                  <ShieldAlert className="h-8 w-8" />
                </div>
                <h3 className="text-2xl font-black text-text-main uppercase tracking-tight">Changer le Rôle</h3>
                <p className="text-sm text-text-muted font-medium italic">Assignez un nouveau statut à {roleModal.userName}</p>
              </div>

              <div className="grid gap-3">
                {(['admin', 'gerant', 'client'] as UserRole[]).map((role) => (
                  <button
                    key={role}
                    onClick={() => setRoleModal(prev => ({ ...prev, selectedRole: role }))}
                    className={`flex items-center justify-between px-6 py-4 rounded-2xl border-2 transition-all ${
                      roleModal.selectedRole === role 
                      ? 'border-primary bg-primary/5 text-primary' 
                      : 'border-border-base hover:border-gray-300 text-text-muted'
                    }`}
                  >
                    <span className="font-black uppercase tracking-widest text-[10px]">
                      {role === 'admin' ? 'Coordinateur (Admin)' : role === 'gerant' ? 'Partenaire Hôtelier (Gérant)' : 'Explorateur (Client)'}
                    </span>
                    {roleModal.selectedRole === role && <CheckCircle className="h-5 w-5 text-primary" />}
                    {roleModal.currentRole === role && roleModal.selectedRole !== role && (
                      <span className="text-[8px] font-black uppercase text-gray-400 bg-gray-100 px-2 py-0.5 rounded-md">Actuel</span>
                    )}
                  </button>
                ))}
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  onClick={() => setRoleModal(prev => ({ ...prev, isOpen: false }))}
                  className="flex-1 px-6 py-4 rounded-2xl border border-border-base text-xs font-black uppercase tracking-widest text-text-muted hover:bg-gray-50 transition-all font-sans"
                >
                  Annuler
                </button>
                <button
                  onClick={confirmUpdateRole}
                  disabled={roleModal.isLoading || (roleModal.selectedRole === roleModal.currentRole)}
                  className="flex-1 px-6 py-4 rounded-2xl bg-primary text-white text-xs font-black uppercase tracking-widest shadow-lg shadow-indigo-900/20 active:scale-95 disabled:opacity-50 flex items-center justify-center gap-2 font-sans"
                >
                  {roleModal.isLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Confirmer'}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Reject Reason Modal */}
      <AnimatePresence>
        {verifyModal.isOpen && verifyModal.user && (
          <div className="fixed inset-0 z-[120] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="bg-white w-full max-w-md rounded-[40px] p-8 shadow-2xl relative space-y-6"
            >
              <div className="text-center space-y-2">
                <div className="p-4 bg-red-50 text-red-600 rounded-full w-fit mx-auto">
                  <X className="h-8 w-8" />
                </div>
                <h3 className="text-2xl font-black text-text-main uppercase tracking-tight">Rejeter le Partenaire</h3>
                <p className="text-sm text-text-muted font-medium">Êtes-vous sûr de vouloir rejeter la demande de {verifyModal.user.prenom} {verifyModal.user.nom} ?</p>
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  onClick={() => setVerifyModal({ isOpen: false, user: null, isLoading: false })}
                  className="flex-1 px-6 py-4 rounded-2xl border border-border-base text-xs font-black uppercase tracking-widest text-text-muted hover:bg-gray-50 transition-all"
                >
                  Annuler
                </button>
                <button
                  onClick={() => handleVerifyUser(verifyModal.user!.id, 'rejected')}
                  disabled={verifyModal.isLoading}
                  className="flex-1 px-6 py-4 rounded-2xl bg-red-600 text-white text-xs font-black uppercase tracking-widest shadow-lg shadow-red-900/20 active:scale-95 disabled:opacity-50"
                >
                  Confirmer le rejet
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* User Details View Modal */}
      <AnimatePresence>
        {viewingUser && (
          <div className="fixed inset-0 z-[140] flex items-center justify-center p-4 bg-black/70 backdrop-blur-md">
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="bg-white w-full max-w-4xl rounded-[48px] overflow-hidden shadow-2xl flex flex-col max-h-[90vh]"
            >
              <div className="p-8 md:p-10 border-b border-border-base bg-gray-50/50 flex justify-between items-start">
                <div className="flex gap-6 items-center">
                   <div className="h-20 w-20 bg-primary/10 text-primary flex items-center justify-center rounded-[32px] font-black text-2xl shadow-inner uppercase">
                     {viewingUser.prenom[0]}{viewingUser.nom[0]}
                   </div>
                   <div className="space-y-1">
                     <div className="text-[10px] font-black text-primary uppercase tracking-[0.3em]">Profil Partenaire</div>
                     <h3 className="text-3xl font-black text-text-main tracking-tighter uppercase leading-none">{viewingUser.prenom} {viewingUser.nom}</h3>
                     <p className="text-sm text-text-muted font-medium">{viewingUser.email}</p>
                   </div>
                </div>
                <div className="flex items-center gap-3">
                  <button 
                    onClick={() => exportUserProfilePDF(viewingUser)}
                    className="flex items-center gap-2 bg-text-main text-white px-6 py-3 rounded-2xl text-[10px] font-black uppercase tracking-widest hover:bg-black transition-all shadow-lg active:scale-95"
                  >
                    <Download className="h-4 w-4" /> Télécharger le Dossier
                  </button>
                  <button 
                    onClick={() => setViewingUser(null)}
                    className="p-3 bg-white border border-border-base rounded-full hover:bg-gray-50 transition-all shadow-sm"
                  >
                    <X className="h-6 w-6" />
                  </button>
                </div>
              </div>

              <div className="flex-1 overflow-y-auto p-10 space-y-12">
                <div className="grid md:grid-cols-2 gap-12">
                  <div className="space-y-8">
                    <div className="space-y-4">
                       <h4 className="text-xs font-black text-text-muted uppercase tracking-[0.2em] px-1">Informations de contact</h4>
                       <div className="bg-bg-base p-6 rounded-3xl border border-border-base space-y-4">
                          <div className="flex justify-between items-center group">
                            <span className="text-[10px] font-black text-text-muted uppercase tracking-widest">Email</span>
                            <span className="text-[11px] font-bold text-text-main">{viewingUser.email}</span>
                          </div>
                          <div className="flex justify-between items-center">
                            <span className="text-[10px] font-black text-text-muted uppercase tracking-widest">Téléphone</span>
                            <span className="text-[11px] font-bold text-text-main">{viewingUser.phone || 'Non fourni'}</span>
                          </div>
                          <div className="flex justify-between items-center">
                            <span className="text-[10px] font-black text-text-muted uppercase tracking-widest">Numéro IFU</span>
                            <span className="text-[11px] font-bold text-text-main">{viewingUser.ifu || 'Non fourni'}</span>
                          </div>
                       </div>
                    </div>

                    <div className="space-y-4">
                       <h4 className="text-xs font-black text-text-muted uppercase tracking-[0.2em] px-1">Statistiques & Activité</h4>
                       <div className="bg-bg-base p-6 rounded-3xl border border-border-base grid grid-cols-2 gap-4">
                          <div className="p-4 bg-white rounded-2xl border border-border-base shadow-sm">
                             <div className="text-2xl font-black text-primary">0</div>
                             <div className="text-[8px] font-black text-text-muted uppercase tracking-widest">Hôtels gérés</div>
                          </div>
                          <div className="p-4 bg-white rounded-2xl border border-border-base shadow-sm">
                             <div className="text-2xl font-black text-indigo-600">0</div>
                             <div className="text-[8px] font-black text-text-muted uppercase tracking-widest">Réservations</div>
                          </div>
                       </div>
                    </div>
                  </div>

                  <div className="space-y-8">
                    <h4 className="text-xs font-black text-text-muted uppercase tracking-[0.2em] px-1">Documents de Vérification</h4>
                    <div className="grid gap-6">
                      <div className="space-y-2">
                        <span className="text-[9px] font-black uppercase text-text-muted tracking-widest ml-1">Pièce d'Identité - Recto</span>
                        {viewingUser.kyc_doc_recto ? (
                          <div 
                            className="aspect-video bg-gray-100 rounded-3xl overflow-hidden border-2 border-border-base group relative cursor-zoom-in"
                            onClick={() => setKycPreview({ isOpen: true, url: getImageUrl(viewingUser.kyc_doc_recto!), title: 'KYC - Recto' })}
                          >
                            <img src={getImageUrl(viewingUser.kyc_doc_recto)} className="w-full h-full object-cover transition-transform group-hover:scale-105" />
                            <div className="absolute inset-0 bg-black/10 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                               <Eye className="h-8 w-8 text-white" />
                            </div>
                          </div>
                        ) : (
                          <div className="aspect-video bg-gray-50 rounded-3xl border-2 border-dashed border-border-base flex items-center justify-center text-text-muted text-[10px] font-bold uppercase">Non fourni</div>
                        )}
                      </div>
                      <div className="space-y-2">
                        <span className="text-[9px] font-black uppercase text-text-muted tracking-widest ml-1">Pièce d'Identité - Verso</span>
                        {viewingUser.kyc_doc_verso ? (
                          <div 
                            className="aspect-video bg-gray-100 rounded-3xl overflow-hidden border-2 border-border-base group relative cursor-zoom-in"
                            onClick={() => setKycPreview({ isOpen: true, url: getImageUrl(viewingUser.kyc_doc_verso!), title: 'KYC - Verso' })}
                          >
                            <img src={getImageUrl(viewingUser.kyc_doc_verso)} className="w-full h-full object-cover transition-transform group-hover:scale-105" />
                            <div className="absolute inset-0 bg-black/10 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                               <Eye className="h-8 w-8 text-white" />
                            </div>
                          </div>
                        ) : (
                          <div className="aspect-video bg-gray-50 rounded-3xl border-2 border-dashed border-border-base flex items-center justify-center text-text-muted text-[10px] font-bold uppercase">Non fourni</div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="pt-10 border-t border-border-base flex justify-end gap-4">
                  <button 
                    onClick={() => setVerifyModal({ isOpen: true, user: viewingUser, isLoading: false, processingId: viewingUser.id })}
                    className="px-8 py-4 bg-red-50 text-red-600 rounded-2xl text-[10px] font-black uppercase tracking-widest hover:bg-red-600 hover:text-white transition-all shadow-sm"
                  >
                    Rejeter la demande
                  </button>
                  <button 
                    onClick={() => handleVerifyUser(viewingUser.id, 'verified')}
                    disabled={verifyModal.isLoading}
                    className="px-12 py-4 bg-emerald-500 text-white rounded-2xl text-[10px] font-black uppercase tracking-widest hover:bg-emerald-600 transition-all shadow-lg active:scale-95 disabled:opacity-50 flex items-center gap-3"
                  >
                    {verifyModal.isLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <><CheckCircle className="h-4 w-4" /> Approuver le Partenaire</>}
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* KYC Preview Large Modal */}
      <AnimatePresence>
        {kycPreview.isOpen && (
          <div className="fixed inset-0 z-[150] flex items-center justify-center p-4 md:p-10 bg-black/90 backdrop-blur-md">
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="relative w-full max-w-5xl h-full flex flex-col"
            >
              <div className="flex justify-between items-center mb-4 text-white">
                <h3 className="text-xl font-black uppercase tracking-tight">{kycPreview.title}</h3>
                <div className="flex items-center gap-4">
                  <a 
                    href={kycPreview.url} 
                    download 
                    className="flex items-center gap-2 bg-white/10 hover:bg-white/20 px-4 py-2 rounded-xl text-xs font-black uppercase transition-all"
                  >
                    <Download className="h-4 w-4" /> Télécharger
                  </a>
                  <button 
                    onClick={() => setKycPreview(prev => ({ ...prev, isOpen: false }))}
                    className="p-3 bg-white/10 hover:bg-white/20 rounded-full transition-all"
                  >
                    <X className="h-6 w-6" />
                  </button>
                </div>
              </div>
              <div className="flex-1 rounded-[32px] overflow-hidden border border-white/10 bg-white/5 flex items-center justify-center">
                <img 
                  src={kycPreview.url} 
                  className="max-w-full max-h-full object-contain"
                  alt="KYC Preview"
                />
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default AdminDashboard;

import React, { useEffect, useState } from 'react';
import { UserProfile, UserRole, Hotel as HotelType, Review } from '../types';
import { userService } from '../services/userService';
import { statsService } from '../services/statsService';
import { hotelService } from '../services/hotelService';
import { reviewService } from '../services/reviewService';
import { 
  Users, 
  ShieldAlert, 
  MessageSquare,   BarChart3,
  Star,
  Hotel,
  TrendingUp,
  Eye,
  MessageCircle,
  X,
  EyeOff,
  CheckCircle,
  Loader2,
  CalendarDays
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { formatPrice, getImageUrl } from '../lib/utils';
import { Link } from 'react-router-dom';
import { format, parseISO } from 'date-fns';
import { fr } from 'date-fns/locale';
import ConfirmationModal from '../components/common/ConfirmationModal';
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
  const [stats, setStats] = useState<any>(null);

  // User Role confirmation state
  const [roleConfirm, setRoleConfirm] = useState<{
    isOpen: boolean;
    userId: string;
    nextRole: UserRole;
    isLoading: boolean;
  }>({
    isOpen: false,
    userId: '',
    nextRole: 'client',
    isLoading: false
  });

  const [monthlyStats, setMonthlyStats] = useState<any[]>([]);
  const [distributionData, setDistributionData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  // Moderation Modal
  const [isModModalOpen, setIsModModalOpen] = useState(false);
  const [modHotel, setModHotel] = useState<HotelType | null>(null);
  const [hotelReviews, setHotelReviews] = useState<Review[]>([]);
  const [loadingReviews, setLoadingReviews] = useState(false);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [allUsers, statsData, allHotels, mStats, distStats] = await Promise.all([
        userService.getAllUsers(),
        statsService.getAdminStats(),
        hotelService.getHotels(),
        statsService.getMonthlyAdminStats(),
        statsService.getDistributionStats()
      ]);
      setUsers(allUsers);
      setStats(statsData);
      setHotels(allHotels);
      setMonthlyStats(mStats);
      setDistributionData(distStats);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleUpdateRole = (userId: string, currentRole: UserRole) => {
    const roles: UserRole[] = ['admin', 'gerant', 'client'];
    const nextRole = roles[(roles.indexOf(currentRole) + 1) % roles.length];
    
    setRoleConfirm({
      isOpen: true,
      userId,
      nextRole,
      isLoading: false
    });
  };

  const confirmUpdateRole = async () => {
    try {
      setRoleConfirm(prev => ({ ...prev, isLoading: true }));
      await userService.updateUserRole(roleConfirm.userId, roleConfirm.nextRole);
      await fetchData();
      setRoleConfirm(prev => ({ ...prev, isOpen: false, isLoading: false }));
    } catch (err) {
      console.error(err);
      setRoleConfirm(prev => ({ ...prev, isLoading: false }));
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

  const toggleVisibility = async (reviewId: string, currentVisible: boolean) => {
    try {
      await reviewService.updateVisibility(reviewId, !currentVisible);
      setHotelReviews(prev => prev.map(r => r.id === reviewId ? { ...r, visible: !currentVisible ? 1 : 0 } : r));
    } catch (err) {
      console.error(err);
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
    <div className="max-w-7xl mx-auto px-4 py-12 space-y-16">
      <div className="space-y-4">
        <div className="flex items-center gap-3">
          <div className="p-3 bg-blue-50 text-blue-600 rounded-2xl border border-blue-100">
            <ShieldAlert className="h-6 w-6" />
          </div>
          <div className="space-y-1">
            <div className="text-[10px] font-black text-blue-600 uppercase tracking-[0.4em]">Administration</div>
            <h1 className="text-4xl font-black text-gray-900 tracking-tighter leading-none uppercase">Tableau de Bord</h1>
          </div>
        </div>
        <p className="text-gray-500 font-medium italic border-l-4 border-blue-100 pl-4">Supervision globale et analyses stratégiques de la plateforme GuestHouse.</p>
      </div>

      {/* Main Stats Cards */}
      <div className="grid md:grid-cols-3 gap-8">
        {dashboardStats.map((stat, i) => (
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
            <div className={`p-4 bg-${stat.color}-50 text-${stat.color}-600 rounded-3xl group-hover:rotate-12 transition-transform`}>
              <stat.icon className="h-8 w-8" />
            </div>
          </motion.div>
        ))}
      </div>

      {/* Charts Section */}
      <section className="space-y-8">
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
        {/* User Management */}
        <section className="space-y-6">
          <div className="flex justify-between items-center">
            <h2 className="text-2xl font-bold flex items-center gap-3">
              <Users className="h-6 w-6 text-blue-600" /> Gestion des Rôles
            </h2>
            <div className="text-xs font-bold text-gray-400 uppercase">{users.length} comptes</div>
          </div>
          <div className="bg-white rounded-[32px] border border-gray-100 overflow-hidden shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-gray-50 border-b border-gray-100">
                    <th className="px-6 py-4 text-xs font-bold text-gray-400 uppercase pt-6">Utilisateur</th>
                    <th className="px-6 py-4 text-xs font-bold text-gray-400 uppercase pt-6 text-center">Rôle Actuel</th>
                    <th className="px-6 py-4 text-xs font-bold text-gray-400 uppercase pt-6 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {users.map(u => (
                    <tr key={u.id} className="hover:bg-gray-50/50 transition-colors">
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <div className="h-10 w-10 bg-blue-50 flex items-center justify-center rounded-xl text-blue-600 font-bold">
                            {u.nom?.[0]}
                          </div>
                          <div>
                            <div className="font-bold text-gray-900">{u.prenom} {u.nom}</div>
                            <div className="text-xs text-gray-400">{u.email}</div>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 text-center">
                        <span className={`px-4 py-1 rounded-full text-[10px] font-black uppercase tracking-widest ${
                          u.role === 'admin' ? 'bg-red-50 text-red-600' :
                          u.role === 'gerant' ? 'bg-indigo-50 text-indigo-600' :
                          'bg-green-50 text-green-600'
                        }`}>
                          {u.role}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <button 
                          onClick={() => handleUpdateRole(u.id, u.role)}
                          className="bg-gray-900 text-white px-5 py-2 rounded-xl text-xs font-bold hover:bg-blue-600 transition-colors"
                        >
                          Changer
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
        <section className="space-y-6">
          <div className="flex justify-between items-center">
            <h2 className="text-2xl font-bold flex items-center gap-3">
              <Hotel className="h-6 w-6 text-indigo-600" /> Gestion des Établissements
            </h2>
            <div className="text-xs font-bold text-gray-400 uppercase">{hotels.length} hôtels</div>
          </div>
          <div className="bg-white rounded-[32px] border border-gray-100 overflow-hidden shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-gray-50 border-b border-gray-100">
                    <th className="px-6 py-4 text-xs font-bold text-gray-400 uppercase pt-6">Hôtel</th>
                    <th className="px-6 py-4 text-xs font-bold text-gray-400 uppercase pt-6 text-center">Avis</th>
                    <th className="px-6 py-4 text-xs font-bold text-gray-400 uppercase pt-6 text-center">Note Moy.</th>
                    <th className="px-6 py-4 text-xs font-bold text-gray-400 uppercase pt-6 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {hotels.map(h => (
                    <tr key={h.id} className="hover:bg-gray-50/50 transition-colors">
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <div className="h-10 w-12 bg-gray-100 rounded-xl overflow-hidden shrink-0">
                            <img 
                              src={getImageUrl(h.image, `https://picsum.photos/seed/${h.id}/100/100`)} 
                              className="w-full h-full object-cover" 
                              alt={h.nom} 
                            />
                          </div>
                          <div>
                            <div className="font-bold text-gray-900 line-clamp-1">{h.nom}</div>
                            <div className="text-[10px] text-gray-400 font-bold uppercase">{h.adresse.split(',')[0]}</div>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 text-center">
                        <div className="flex flex-col items-center">
                           <span className="font-black text-text-main text-sm">{h.total_reviews || 0}</span>
                           <span className="text-[9px] text-text-muted font-bold uppercase tracking-tighter">commentaires</span>
                        </div>
                      </td>
                      <td className="px-6 py-4 text-center">
                        <div className="inline-flex items-center gap-1 px-2 py-1 bg-amber-50 rounded-lg text-amber-600 font-black text-xs border border-amber-100">
                           <Star className="h-3 w-3 fill-current" />
                           {h.avg_rating ? h.avg_rating.toFixed(1) : 'N/A'}
                        </div>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <button 
                          onClick={() => openModeration(h)}
                          className="inline-flex items-center gap-2 bg-indigo-50 text-indigo-600 px-4 py-2 rounded-xl text-xs font-black uppercase tracking-widest hover:bg-indigo-600 hover:text-white transition-all shadow-sm"
                        >
                          <ShieldAlert className="h-4 w-4" /> Modérer Avis
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      </div>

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

      <ConfirmationModal
        isOpen={roleConfirm.isOpen}
        onClose={() => setRoleConfirm(prev => ({ ...prev, isOpen: false }))}
        onConfirm={confirmUpdateRole}
        isLoading={roleConfirm.isLoading}
        variant="warning"
        title="Changement de Privilèges"
        message={`Voulez-vous vraiment changer le rôle de cet utilisateur vers "${roleConfirm.nextRole.toUpperCase()}" ? Cette action modifiera ses accès aux outils d'administration.`}
        confirmLabel={`Passer en ${roleConfirm.nextRole}`}
      />
    </div>
  );
};

export default AdminDashboard;

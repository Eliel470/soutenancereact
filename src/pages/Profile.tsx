import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { userService } from '../services/userService';
import { 
  User, 
  Phone, 
  Mail, 
  Lock, 
  Save, 
  Loader2, 
  ShieldCheck, 
  Info,
  CheckCircle2,
  Key,
  Eye,
  X,
  FileText,
  Building2
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';
import { getImageUrl } from '../lib/utils';
import { Award, TrendingUp, Calendar, Zap } from 'lucide-react';

const Profile: React.FC = () => {
  const { user, refreshUser } = useAuth();
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState('');
  const [error, setError] = useState('');

  // Info Form
  const [formData, setFormData] = useState({
    nom: '',
    prenom: '',
    email: '',
    phone: '',
    ifu: ''
  });

  // Password Form
  const [passwordData, setPasswordData] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
  });

  // KYC Preview state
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
    if (user) {
      setFormData({
        nom: user.nom || '',
        prenom: user.prenom || '',
        email: user.email || '',
        phone: user.phone || '',
        ifu: user.ifu || ''
      });

      // Fetch Stats
      userService.getUserStats(user.id).then(setStats).catch(console.error);
    }
  }, [user]);

  const getLoyaltyLevel = (stays: number) => {
    if (stays >= 11) return { name: 'Ambassadeur HôteEase', color: 'text-amber-500', bg: 'bg-amber-50', icon: Zap, label: 'Or' };
    if (stays >= 6) return { name: 'Explorateur Élite', color: 'text-slate-500', bg: 'bg-slate-50', icon: Award, label: 'Argent' };
    if (stays >= 2) return { name: 'Voyageur Passionné', color: 'text-orange-600', bg: 'bg-orange-50', icon: TrendingUp, label: 'Bronze' };
    return { name: 'Voyageur Novice', color: 'text-primary', bg: 'bg-indigo-50', icon: Calendar, label: 'Bienvenue' };
  };

  const loyalty = getLoyaltyLevel(stats?.finished_stays || 0);

  const handleInfoSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setSuccess('');
    setError('');
    try {
      await userService.updateProfile(formData);
      await refreshUser(); // Update global auth state
      setSuccess('Profil mis à jour avec succès !');
    } catch (err: any) {
      setError(err.message || 'Erreur lors de la mise à jour.');
    } finally {
      setLoading(false);
    }
  };

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (passwordData.newPassword !== passwordData.confirmPassword) {
      setError('Les nouveaux mots de passe ne correspondent pas.');
      return;
    }
    setLoading(true);
    setSuccess('');
    setError('');
    try {
      await userService.updatePassword({
        currentPassword: passwordData.currentPassword,
        newPassword: passwordData.newPassword
      });
      setSuccess('Mot de passe modifié avec succès !');
      setPasswordData({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch (err: any) {
      setError(err.message || 'Erreur lors de la modification du mot de passe.');
    } finally {
      setLoading(false);
    }
  };

  if (!user) return <div className="p-20 text-center">Veuillez vous connecter.</div>;

  return (
    <div className="max-w-7xl mx-auto px-4 py-16 space-y-16">
      <header className="space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-indigo-50 text-primary rounded-2xl border border-indigo-100">
              <User className="h-6 w-6" />
            </div>
            <div className="space-y-1">
              <div className="text-[10px] font-black text-primary uppercase tracking-[0.4em]">Espace Personnel</div>
              <h1 className="text-4xl font-black text-text-main tracking-tighter">Mon Compte</h1>
            </div>
          </div>

          {/* Loyalty Badge Component */}
          {user.role === 'client' && (
            <motion.div 
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              className={`flex items-center gap-4 p-4 ${loyalty.bg} rounded-[2rem] border border-current/10 shadow-sm`}
            >
              <div className={`p-3 rounded-2xl bg-white shadow-sm ${loyalty.color}`}>
                <loyalty.icon className="h-6 w-6" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className={`text-[9px] font-black uppercase tracking-widest ${loyalty.color}`}>Statut {loyalty.label}</span>
                  <div className="h-1 w-1 rounded-full bg-current opacity-20" />
                  <span className="text-[9px] font-bold text-text-muted uppercase tracking-widest">{stats?.finished_stays || 0} séjours</span>
                </div>
                <h3 className="text-lg font-black text-text-main leading-tight">{loyalty.name}</h3>
              </div>
            </motion.div>
          )}
        </div>
        <p className="text-text-muted text-sm font-medium border-l-4 border-primary/20 pl-4">
          Gérez vos informations personnelles et la sécurité de votre accès.
        </p>
      </header>

      {success && (
        <div className="p-6 rounded-[2rem] flex items-center gap-4 border bg-emerald-50 text-emerald-600 border-emerald-100 transition-all notranslate" translate="no">
          <CheckCircle2 className="h-5 w-5" />
          <p className="text-sm font-bold"><span>{success}</span></p>
        </div>
      )}

      {error && (
        <div className="p-6 rounded-[2rem] flex items-center gap-4 border bg-red-50 text-red-600 border-red-100 transition-all notranslate" translate="no">
          <Info className="h-5 w-5" />
          <p className="text-sm font-bold"><span>{error}</span></p>
        </div>
      )}

      <div className="grid lg:grid-cols-3 gap-12">
        {/* Left Col: Info form */}
        <section className="lg:col-span-2 space-y-10">
          <div className="bg-white p-10 rounded-[3rem] border border-border-base shadow-sm space-y-10">
            <div className="flex items-center gap-4">
              <h2 className="text-2xl font-black text-text-main tracking-tight uppercase">Informations Personnelles</h2>
              <div className="h-px flex-grow bg-border-base" />
            </div>
            
            {/* KYC Documents for Gerants */}
            {user.role === 'gerant' && (
              <div className="pt-10 border-t border-border-base space-y-8">
                <div className="flex items-center gap-3">
                  <ShieldCheck className="h-5 w-5 text-primary" />
                  <h3 className="text-lg font-black text-text-main tracking-tight uppercase">Documents de Vérification</h3>
                </div>

                <div className="grid md:grid-cols-2 gap-8">
                  <div className="space-y-4">
                    <label className="text-[10px] font-black text-text-muted uppercase tracking-widest px-1">Document Recto</label>
                    {user.kyc_doc_recto ? (
                      <div 
                        className="group relative aspect-video bg-bg-base rounded-2xl overflow-hidden border border-border-base cursor-pointer"
                        onClick={() => setKycPreview({ isOpen: true, url: getImageUrl(user.kyc_doc_recto!), title: 'KYC - Recto' })}
                      >
                        <img src={getImageUrl(user.kyc_doc_recto)} className="w-full h-full object-cover group-hover:scale-105 transition-transform" />
                        <div className="absolute inset-0 bg-black/20 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                          <Eye className="h-6 w-6 text-white" />
                        </div>
                      </div>
                    ) : (
                      <div className="aspect-video bg-bg-base rounded-2xl border-2 border-dashed border-border-base flex items-center justify-center text-text-muted text-xs italic">Non fourni</div>
                    )}
                  </div>
                  <div className="space-y-4">
                    <label className="text-[10px] font-black text-text-muted uppercase tracking-widest px-1">Document Verso</label>
                    {user.kyc_doc_verso ? (
                      <div 
                        className="group relative aspect-video bg-bg-base rounded-2xl overflow-hidden border border-border-base cursor-pointer"
                        onClick={() => setKycPreview({ isOpen: true, url: getImageUrl(user.kyc_doc_verso!), title: 'KYC - Verso' })}
                      >
                        <img src={getImageUrl(user.kyc_doc_verso)} className="w-full h-full object-cover group-hover:scale-105 transition-transform" />
                        <div className="absolute inset-0 bg-black/20 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                          <Eye className="h-6 w-6 text-white" />
                        </div>
                      </div>
                    ) : (
                      <div className="aspect-video bg-bg-base rounded-2xl border-2 border-dashed border-border-base flex items-center justify-center text-text-muted text-xs italic">Non fourni</div>
                    )}
                  </div>
                </div>

                {user.kyc_doc && (
                   <div className="space-y-4">
                    <label className="text-[10px] font-black text-text-muted uppercase tracking-widest px-1">Autre Document</label>
                    <div 
                      className="group relative h-20 bg-bg-base rounded-2xl overflow-hidden border border-border-base cursor-pointer flex items-center px-4 gap-4"
                      onClick={() => setKycPreview({ isOpen: true, url: getImageUrl(user.kyc_doc!), title: 'KYC - Document' })}
                    >
                      <div className="p-3 bg-primary/10 text-primary rounded-xl">
                        <FileText className="h-5 w-5" />
                      </div>
                      <div className="flex-1">
                        <div className="text-xs font-bold text-text-main">Document de vérification additionnel</div>
                        <div className="text-[10px] text-text-muted uppercase font-black tracking-widest">Cliquer pour agrandir</div>
                      </div>
                      <Eye className="h-4 w-4 text-text-muted/40 group-hover:text-primary transition-colors" />
                    </div>
                  </div>
                )}
                
                {user.verification_status === 'rejected' && (
                  <div className="p-4 bg-red-50 border border-red-100 rounded-xl text-red-600 text-[11px] font-bold">
                    Votre dossier a été rejeté. Veuillez contacter l'administration pour plus d'informations.
                  </div>
                )}
              </div>
            )}

            <form onSubmit={handleInfoSubmit} className="space-y-8">
              <div className="grid md:grid-cols-2 gap-8">
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-text-muted uppercase tracking-widest px-1">Prénom</label>
                  <div className="relative">
                    <User className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-text-muted/40" />
                    <input 
                      type="text" 
                      required
                      value={formData.prenom}
                      onChange={(e) => setFormData({...formData, prenom: e.target.value})}
                      className="w-full pl-12 pr-6 py-4 bg-bg-base border border-border-base rounded-2xl font-bold text-sm outline-none focus:ring-2 focus:ring-primary/10 focus:border-primary transition-all transition-colors"
                      placeholder="Votre prénom"
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-text-muted uppercase tracking-widest px-1">Nom</label>
                  <div className="relative">
                    <User className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-text-muted/40" />
                    <input 
                      type="text" 
                      required
                      value={formData.nom}
                      onChange={(e) => setFormData({...formData, nom: e.target.value})}
                      className="w-full pl-12 pr-6 py-4 bg-bg-base border border-border-base rounded-2xl font-bold text-sm outline-none focus:ring-2 focus:ring-primary/10 focus:border-primary transition-all transition-colors"
                      placeholder="Votre nom"
                    />
                  </div>
                </div>
              </div>

              <div className="grid md:grid-cols-2 gap-8">
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-text-muted uppercase tracking-widest px-1">Email</label>
                  <div className="relative">
                    <Mail className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-text-muted/40" />
                    <input 
                      type="email" 
                      required
                      disabled
                      value={formData.email}
                      className="w-full pl-12 pr-6 py-4 bg-bg-base/50 border border-border-base rounded-2xl font-bold text-sm outline-none cursor-not-allowed opacity-60"
                      placeholder="Email (non modifiable)"
                    />
                  </div>
                  <p className="text-[9px] text-text-muted font-medium px-1 italic">Contactez le support pour changer votre email.</p>
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-text-muted uppercase tracking-widest px-1">Téléphone</label>
                  <div className="relative">
                    <Phone className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-text-muted/40" />
                    <input 
                      type="tel" 
                      value={formData.phone}
                      onChange={(e) => setFormData({...formData, phone: e.target.value})}
                      className="w-full pl-12 pr-6 py-4 bg-bg-base border border-border-base rounded-2xl font-bold text-sm outline-none focus:ring-2 focus:ring-primary/10 focus:border-primary transition-all transition-colors"
                      placeholder="+229 ..."
                    />
                  </div>
                </div>

                {user.role === 'gerant' && (
                  <div className="space-y-2">
                    <label className="text-[10px] font-black text-text-muted uppercase tracking-widest px-1">Numéro IFU</label>
                    <div className="relative">
                      <Building2 className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-text-muted/40" />
                      <input 
                        type="text" 
                        value={formData.ifu}
                        onChange={(e) => setFormData({...formData, ifu: e.target.value})}
                        className="w-full pl-12 pr-6 py-4 bg-bg-base border border-border-base rounded-2xl font-bold text-sm outline-none focus:ring-2 focus:ring-primary/10 focus:border-primary transition-all transition-colors"
                        placeholder="1234567890123"
                      />
                    </div>
                  </div>
                )}
              </div>

              <div className="pt-4">
                <button 
                  type="submit"
                  disabled={loading}
                  className="bg-primary text-white px-10 py-4 rounded-button font-black text-xs uppercase tracking-[0.2em] hover:bg-indigo-700 transition-all flex items-center gap-3 shadow-xl shadow-indigo-900/10 active:scale-95 disabled:opacity-50"
                >
                  {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                  Mettre à jour mon profil
                </button>
              </div>
            </form>
          </div>
        </section>

        {/* Right Col: Password & Status */}
        <div className="space-y-10">
          {/* Security Card */}
          <div className="bg-white p-8 rounded-[3rem] border border-border-base shadow-sm space-y-8">
            <div className="flex items-center gap-3">
              <Lock className="h-5 w-5 text-amber-500" />
              <h2 className="text-xl font-black text-text-main tracking-tight uppercase">Sécurité</h2>
            </div>

            <form onSubmit={handlePasswordSubmit} className="space-y-6">
              <div className="space-y-2">
                <label className="text-[10px] font-black text-text-muted uppercase tracking-widest">Ancien Mot de Passe</label>
                <input 
                  type="password" 
                  required
                  value={passwordData.currentPassword}
                  onChange={(e) => setPasswordData({...passwordData, currentPassword: e.target.value})}
                  className="w-full p-4 bg-bg-base border border-border-base rounded-2xl font-bold text-sm outline-none focus:border-amber-500 transition-colors"
                />
              </div>
              <div className="space-y-2">
                <label className="text-[10px] font-black text-text-muted uppercase tracking-widest">Nouveau Mot de Passe</label>
                <input 
                  type="password" 
                  required
                  value={passwordData.newPassword}
                  onChange={(e) => setPasswordData({...passwordData, newPassword: e.target.value})}
                  className="w-full p-4 bg-bg-base border border-border-base rounded-2xl font-bold text-sm outline-none focus:border-amber-500 transition-colors"
                />
              </div>
              <div className="space-y-2">
                <label className="text-[10px] font-black text-text-muted uppercase tracking-widest">Confirmation</label>
                <input 
                  type="password" 
                  required
                  value={passwordData.confirmPassword}
                  onChange={(e) => setPasswordData({...passwordData, confirmPassword: e.target.value})}
                  className="w-full p-4 bg-bg-base border border-border-base rounded-2xl font-bold text-sm outline-none focus:border-amber-500 transition-colors"
                />
              </div>

              <button 
                type="submit"
                disabled={loading}
                className="w-full bg-text-main text-white py-4 rounded-button font-black text-[10px] uppercase tracking-widest hover:bg-black transition-all flex items-center justify-center gap-3 active:scale-95 disabled:opacity-50"
              >
                {loading ? <Loader2 className="h-3 w-3 animate-spin" /> : <Key className="h-3 w-3" />}
                Changer le mot de passe
              </button>
            </form>
          </div>

          {/* Role Status */}
          <div className="bg-bg-base p-8 rounded-[3rem] border border-border-base space-y-6">
            <div className="flex items-center gap-3">
              <ShieldCheck className="h-5 w-5 text-indigo-500" />
              <h2 className="text-xl font-black text-text-main tracking-tight uppercase">Statut du Compte</h2>
            </div>
            
            <div className="space-y-4">
              <div className="flex justify-between items-center bg-white p-4 rounded-2xl border border-border-base notranslate" translate="no">
                <span className="text-[10px] font-black text-text-muted uppercase tracking-widest">Rôle Actuel</span>
                <span className="px-3 py-1 bg-indigo-50 text-primary text-[10px] font-black uppercase tracking-widest rounded-lg border border-indigo-100">
                  <span>{user.role}</span>
                </span>
              </div>
              {user.role === 'gerant' && (
                <div className="flex justify-between items-center bg-white p-4 rounded-2xl border border-border-base">
                  <span className="text-[10px] font-black text-text-muted uppercase tracking-widest">Vérification</span>
                  <span className={`px-3 py-1 text-[10px] font-black uppercase tracking-widest rounded-lg border ${
                    user.verification_status === 'verified' ? 'bg-emerald-50 text-emerald-600 border-emerald-100' :
                    user.verification_status === 'rejected' ? 'bg-red-50 text-red-600 border-red-100' :
                    'bg-yellow-50 text-yellow-600 border-yellow-100'
                  }`}>
                    {user.verification_status === 'verified' ? 'Vérifié' : 
                     user.verification_status === 'rejected' ? 'Rejeté' : 'En attente'}
                  </span>
                </div>
              )}
              <div className="flex justify-between items-center bg-white p-4 rounded-2xl border border-border-base">
                <span className="text-[10px] font-black text-text-muted uppercase tracking-widest">Membre depuis</span>
                <span className="text-[10px] font-bold text-text-main">
                   {format(new Date(), 'MMMM yyyy', { locale: fr })}
                </span>
              </div>
            </div>

            <div className="p-4 bg-indigo-50/50 rounded-2xl border border-dashed border-primary/20 text-[10px] text-primary font-bold italic leading-relaxed">
              En tant que {user.role}, vous avez accès à toutes les fonctionnalités {user.role === 'client' ? 'de réservation' : user.role === 'gerant' ? 'de gestion d\'établissements' : 'd\'administration'} de HôteEase.
            </div>
          </div>
        </div>
      </div>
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
                <button 
                  onClick={() => setKycPreview(prev => ({ ...prev, isOpen: false }))}
                  className="p-3 bg-white/10 hover:bg-white/20 rounded-full transition-all"
                >
                  <X className="h-6 w-6" />
                </button>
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

export default Profile;

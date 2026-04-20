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
  Key
} from 'lucide-react';
import { motion } from 'motion/react';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';

const Profile: React.FC = () => {
  const { user, refreshUser } = useAuth(); // We'll use refreshUser to refresh the local user state after update
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState('');
  const [error, setError] = useState('');

  // Info Form
  const [formData, setFormData] = useState({
    nom: '',
    prenom: '',
    email: '',
    phone: ''
  });

  // Password Form
  const [passwordData, setPasswordData] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
  });

  useEffect(() => {
    if (user) {
      setFormData({
        nom: user.nom || '',
        prenom: user.prenom || '',
        email: user.email || '',
        phone: user.phone || ''
      });
    }
  }, [user]);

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
        <div className="flex items-center gap-3">
          <div className="p-3 bg-indigo-50 text-primary rounded-2xl border border-indigo-100">
            <User className="h-6 w-6" />
          </div>
          <div className="space-y-1">
            <div className="text-[10px] font-black text-primary uppercase tracking-[0.4em]">Espace Personnel</div>
            <h1 className="text-4xl font-black text-text-main tracking-tighter">Mon Compte</h1>
          </div>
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
    </div>
  );
};

export default Profile;

import React from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { Hotel, User, LogOut, LayoutDashboard, Search, CalendarCheck2, Heart } from 'lucide-react';
import { NotificationCenter } from '../NotificationCenter';

export const Navbar: React.FC = () => {
  const { user, profile, isAdmin, isGerant, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [deferredPrompt, setDeferredPrompt] = React.useState<any>(null);

  React.useEffect(() => {
    window.addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault();
      setDeferredPrompt(e);
    });
  }, []);

  const handleInstallClick = async () => {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') {
      setDeferredPrompt(null);
    }
  };

  const handleLogout = async () => {
    try {
      await logout();
      navigate('/');
    } catch (error) {
      console.error('Erreur lors de la déconnexion:', error);
    }
  };

  return (
    <nav className="bg-white border-b border-border-base sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16 items-center">
          <div className="flex items-center gap-8">
            <Link to="/" className="flex items-center gap-2 group">
              <div className="bg-primary p-2 rounded-lg transition-transform group-hover:scale-110">
                <Hotel className="h-6 w-6 text-white" />
              </div>
              <span className="text-xl font-extrabold text-text-main">
                HôteEase
              </span>
            </Link>

            <div className="hidden md:flex items-center gap-6 text-sm font-medium">
              <Link to="/hotels" className="text-text-muted hover:text-primary flex items-center gap-1 transition-colors">
                <Search className="h-4 w-4" /> Parcourir
              </Link>
              {user && (
                <>
                  {user.role === 'client' && (
                    <>
                      <Link to="/my-reservations" className="text-text-muted hover:text-primary flex items-center gap-1 transition-colors">
                        <CalendarCheck2 className="h-4 w-4" /> Mes Voyages
                      </Link>
                      <Link to="/favorites" className="text-text-muted hover:text-primary flex items-center gap-1 transition-colors">
                        <Heart className="h-4 w-4" /> Mes Favoris
                      </Link>
                    </>
                  )}
                  <Link to="/profile" className="text-text-muted hover:text-primary flex items-center gap-1 transition-colors">
                    <User className="h-4 w-4" /> Mon Profil
                  </Link>
                </>
              )}
              {(isAdmin || isGerant) && (
                <Link 
                  to={isAdmin ? "/admin/dashboard" : "/gerant/dashboard"} 
                  className="text-text-muted hover:text-primary flex items-center gap-1 transition-colors text-[11px] font-black uppercase tracking-widest"
                >
                  <LayoutDashboard className="h-4 w-4" /> Tableau de Bord
                </Link>
              )}
            </div>
          </div>

          <div className="flex items-center gap-3">
            {deferredPrompt && (
              <button
                onClick={handleInstallClick}
                className="hidden md:flex items-center gap-2 px-3 py-1.5 bg-blue-50 text-blue-600 rounded-full text-[10px] font-black uppercase tracking-widest hover:bg-blue-100 transition-colors"
              >
                Installer l'App
              </button>
            )}
            {!user && (
              <Link
                to="/register?role=gerant"
                className="hidden lg:flex items-center gap-2 px-4 py-2 border border-primary text-primary rounded-button text-sm font-bold hover:bg-primary hover:text-white transition-all whitespace-nowrap"
              >
                Ajouter mon établissement
              </Link>
            )}
            {user ? (
              <div className="flex items-center gap-4">
                <NotificationCenter />
                <div className="user-pill hidden sm:flex items-center gap-3 bg-white px-3 py-1.5 rounded-full border border-border-base transition-shadow hover:shadow-sm notranslate" translate="no">
                  <div className="user-avatar w-8 h-8 bg-primary rounded-full flex items-center justify-center text-white font-black text-xs uppercase shadow-sm">
                    {(user.prenom || profile?.prenom || 'U').substring(0, 1)}
                    {(user.nom || profile?.nom || '').substring(0, 1)}
                  </div>
                  <div className="flex flex-col">
                    <span className="text-xs font-black text-text-main leading-none uppercase tracking-wide">
                      <span>{user.prenom || profile?.prenom || 'Prénom'} {user.nom || profile?.nom || 'Nom'}</span>
                    </span>
                    <span className="text-[10px] text-text-muted font-bold uppercase tracking-tighter mt-1">
                      <span>{user.role || profile?.role || 'Client'}</span>
                    </span>
                  </div>
                </div>
                <button
                  onClick={handleLogout}
                  className="p-2 text-text-muted hover:text-red-600 hover:bg-red-50 rounded-full transition-colors"
                  title="Déconnexion"
                >
                  <LogOut className="h-5 w-5" />
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-3">
                <Link
                  to="/login"
                  state={{ from: location.pathname }}
                  className="text-text-muted px-4 py-2 rounded-button text-sm font-bold hover:text-primary transition-colors"
                >
                  Connexion
                </Link>
                <Link
                  to="/register"
                  state={{ from: location.pathname }}
                  className="bg-primary text-white px-6 py-2 rounded-button text-sm font-bold hover:bg-indigo-700 transition-all shadow-sm active:scale-95"
                >
                  S'inscrire
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
};

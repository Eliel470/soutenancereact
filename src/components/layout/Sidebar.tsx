import React from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { 
  Hotel, 
  LayoutDashboard, 
  User, 
  LogOut, 
  PlusCircle, 
  Bed, 
  Settings,
  ChevronLeft,
  Search,
  CalendarCheck2,
  Building2,
  X,
  TrendingUp,
  ShieldAlert,
  CheckCircle,
  FileCheck,
  Wallet2
} from 'lucide-react';
import { motion } from 'motion/react';

interface SidebarProps {
  onClose?: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ onClose }) => {
  const { user, isAdmin, isGerant, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const handleLogout = async () => {
    try {
      await logout();
      if (onClose) onClose();
      navigate('/');
    } catch (error) {
      console.error('Logout failed:', error);
    }
  };

  const menuItems = [
    {
      title: 'Dashboard',
      icon: LayoutDashboard,
      path: isAdmin ? '/admin/dashboard' : '/gerant/dashboard',
      roles: ['admin', 'gerant']
    },
    {
      title: 'Performance',
      icon: TrendingUp,
      path: isAdmin ? '/admin/dashboard#performance-analysis' : '/gerant/dashboard#manager-performance',
      roles: ['admin', 'gerant']
    },
    {
      title: 'Réservations',
      icon: CalendarCheck2,
      path: isAdmin ? '/admin/dashboard#reservations-management' : '/gerant/dashboard#reservations-management',
      roles: ['admin', 'gerant']
    },
    {
      title: 'Finances',
      icon: Wallet2,
      path: isAdmin ? '/admin/dashboard#finance-management' : '/gerant/dashboard#finances',
      roles: ['admin', 'gerant']
    },
    {
      title: 'Établissements',
      icon: isAdmin ? Building2 : Hotel,
      path: isAdmin ? '/admin/dashboard#hotel-management' : '/gerant/dashboard#my-establishments',
      roles: ['admin', 'gerant']
    },
    {
      title: 'Validation Gérants',
      icon: CheckCircle,
      path: '/admin/dashboard#partner-validation',
      roles: ['admin']
    },
    {
      title: 'Gestion Rôles',
      icon: ShieldAlert,
      path: '/admin/dashboard#user-roles',
      roles: ['admin']
    },
    {
      title: 'Finances',
      icon: Wallet2,
      path: '/admin/dashboard#finance-management',
      roles: ['admin']
    },
    {
      title: 'Configuration',
      icon: Settings,
      path: '/admin/dashboard#site-settings',
      roles: ['admin']
    },
    {
      title: 'Ajout Hôtel',
      icon: PlusCircle,
      path: '/gerant/setup',
      roles: ['gerant'],
      isDisabled: (u: any) => u?.role === 'gerant' && u?.verification_status !== 'verified'
    },
    {
      title: 'Exploration',
      icon: Search,
      path: '/',
      roles: ['admin', 'gerant']
    },
    {
      title: 'Mon Profil',
      icon: User,
      path: '/profile',
      roles: ['admin', 'gerant']
    }
  ];

  const isActive = (path: string, matchStarting?: string) => {
    if (matchStarting) {
      return location.pathname.startsWith(matchStarting);
    }
    return location.pathname === path;
  };

  const SidebarContent = (
    <div className="flex flex-col h-full bg-white border-r border-border-base shrink-0">
      <div className="p-6 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-2 group" onClick={onClose}>
          <div className="bg-primary p-2 rounded-xl transition-transform group-hover:rotate-12">
            <Hotel className="h-5 w-5 text-white" />
          </div>
          <span className="text-lg font-black text-text-main tracking-tight italic">
            HôteEase
          </span>
        </Link>
        {onClose && (
          <button onClick={onClose} className="lg:hidden p-1.5 hover:bg-bg-base rounded-lg">
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      <nav className="flex-grow px-3 space-y-1 mt-2 overflow-y-auto scrollbar-hide">
        {menuItems.map((item: any) => {
          if (item.roles && !item.roles.includes(user?.role || '')) return null;

          const disabled = item.isDisabled?.(user);
          if (disabled && item.roles?.includes('gerant') && item.title === 'Ajout Hôtel') {
             // We'll still render it but greyed out? Or just hide it?
             // User says "ne devrait pas marché", so let's make it look disabled.
          }

          const active = isActive(item.path, item.matchStarting);

          if (disabled) {
            return (
              <div
                key={item.path}
                className="flex items-center gap-3 px-4 py-2.5 rounded-xl text-[9px] font-bold uppercase tracking-widest text-gray-300 cursor-not-allowed opacity-60"
                title="Vérification requise"
              >
                <item.icon className="h-3.5 w-3.5 text-gray-300" />
                {item.title}
              </div>
            );
          }

          return (
            <Link
              key={item.path}
              to={item.path}
              onClick={onClose}
              className={`flex items-center gap-3 px-4 py-2.5 rounded-xl text-[9px] font-bold uppercase tracking-widest transition-all ${
                active 
                  ? 'bg-primary/10 text-primary shadow-sm' 
                  : 'text-text-muted hover:bg-bg-base hover:text-text-main'
              }`}
            >
              <item.icon className={`h-3.5 w-3.5 ${active ? 'text-primary' : 'text-text-muted/60'}`} />
              {item.title}
              {active && (
                <motion.div 
                  layoutId="active-nav"
                  className="ml-auto w-1 h-5 bg-primary rounded-full shadow-[0_0_8px_rgba(79,70,229,0.4)]"
                />
              )}
            </Link>
          );
        })}
      </nav>

      <div className="p-5 border-t border-border-base bg-bg-base/30 shrink-0">
        <div className="user-pill mb-4 flex items-center gap-2.5 bg-white p-2.5 rounded-xl border border-border-base">
          <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center text-white font-black text-[10px] uppercase">
            {user?.prenom?.[0]}{user?.nom?.[0]}
          </div>
          <div className="flex flex-col overflow-hidden">
            <span className="text-[9px] font-black text-text-main truncate uppercase tracking-tight">
              {user?.prenom} {user?.nom}
            </span>
            <span className="text-[8px] text-text-muted font-bold uppercase tracking-widest leading-none mt-0.5">
              {user?.role === 'admin' ? 'Coordinateur' : 'Partenaire Hôtelier'}
            </span>
          </div>
        </div>

        <button
          onClick={handleLogout}
          className="w-full flex items-center gap-2.5 px-4 py-3 text-[10px] font-black text-red-500 uppercase tracking-[0.15em] hover:bg-red-50 rounded-xl transition-all"
        >
          <LogOut className="h-4 w-4" />
          Déconnexion
        </button>
      </div>
    </div>
  );

  return SidebarContent;
};

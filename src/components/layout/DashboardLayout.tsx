import React, { useState } from 'react';
import { Sidebar } from './Sidebar';
import { Navbar } from './Navbar';
import { Footer } from './Footer';
import { useLocation } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useAuth } from '../../contexts/AuthContext';

interface DashboardLayoutProps {
  children: React.ReactNode;
}

export const DashboardLayout: React.FC<DashboardLayoutProps> = ({ children }) => {
  const { user } = useAuth();
  const location = useLocation();
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  
  const isDashboardRole = user?.role === 'admin' || user?.role === 'gerant';
  const isDashboard = location.pathname.startsWith('/admin') || 
                     location.pathname.startsWith('/gerant') ||
                     (isDashboardRole && (
                       location.pathname.startsWith('/hotels') || 
                       location.pathname.startsWith('/profile') ||
                       location.pathname.startsWith('/my-reservations')
                     ));

  if (!isDashboard) {
    return (
      <div className="min-h-screen bg-bg-base flex flex-col font-sans">
        <Navbar />
        <main className="flex-grow">
          {children}
        </main>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-bg-base flex font-sans">
      {/* Desktop Sidebar */}
      <div className="hidden lg:block w-52 shrink-0 h-screen sticky top-0">
        <Sidebar />
      </div>

      {/* Mobile Sidebar Overlay */}
      <AnimatePresence>
        {isSidebarOpen && (
          <>
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsSidebarOpen(false)}
              className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[60] lg:hidden"
            />
            <motion.div 
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              className="fixed inset-y-0 left-0 w-64 bg-white z-[70] lg:hidden shadow-2xl"
            >
              <Sidebar onClose={() => setIsSidebarOpen(false)} />
            </motion.div>
          </>
        )}
      </AnimatePresence>

      <div className="flex-grow flex flex-col min-w-0">
        <header className="h-16 bg-white border-b border-border-base flex items-center justify-between px-6 sticky top-0 z-40 lg:hidden shrink-0">
            <span className="text-xl font-extrabold text-text-main tracking-tight italic">HôteEase</span>
            <button 
              onClick={() => setIsSidebarOpen(!isSidebarOpen)}
              className="p-2 hover:bg-bg-base rounded-xl transition-colors"
            >
              {isSidebarOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
            </button>
        </header>
        <main className="p-4 md:p-8 lg:p-10 flex-grow">
          {children}
        </main>
        <footer className="px-4 md:px-8 lg:px-10 py-6 border-t border-border-base text-[10px] font-black text-text-muted uppercase tracking-widest flex flex-col sm:flex-row justify-between items-center gap-4 shrink-0">
          <span className="text-center sm:text-left">&copy; 2026 HôteEase / Soutenance SIL</span>
          <div className="flex items-center gap-4">
             <span className="hidden sm:inline">GASA-UATM</span>
             <span className="text-primary font-black">v1.0</span>
          </div>
        </footer>
      </div>
    </div>
  );
};

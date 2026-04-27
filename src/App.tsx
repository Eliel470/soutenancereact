import React from 'react';
import { 
  BrowserRouter as Router, 
  Routes, 
  Route 
} from 'react-router-dom';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { Navbar } from './components/layout/Navbar';
import { Sidebar } from './components/layout/Sidebar';
import { DashboardLayout } from './components/layout/DashboardLayout';
import { ProtectedRoute } from './components/auth/ProtectedRoute';

// Pages
import Home from './pages/Home';
import HotelList from './pages/HotelList';
import HotelDetails from './pages/HotelDetails';
import GerantDashboard from './pages/GerantDashboard';
import AdminDashboard from './pages/AdminDashboard';
import Login from './pages/Login';
import Register from './pages/Register';
import CreateHotel from './pages/CreateHotel';
import EditHotel from './pages/EditHotel';
import ManageRooms from './pages/ManageRooms';
import Profile from './pages/Profile';
import Invoice from './pages/Invoice';
import ForgotPassword from './pages/ForgotPassword';
import ResetPassword from './pages/ResetPassword';

import ErrorBoundary from './components/common/ErrorBoundary';
import { ScrollToTop } from './components/common/ScrollToTop';
import MyReservations from './pages/MyReservations';
import Favorites from './pages/Favorites';

import { Toaster } from 'react-hot-toast';

import { AnimatePresence, motion } from 'motion/react';
import { useLocation } from 'react-router-dom';

const PageTransition: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <motion.div
    initial={{ opacity: 0, y: 10 }}
    animate={{ opacity: 1, y: 0 }}
    exit={{ opacity: 0, y: -10 }}
    transition={{ duration: 0.25, ease: "easeOut" }}
  >
    {children}
  </motion.div>
);

const AppContent: React.FC = () => {
  const location = useLocation();

  return (
    <DashboardLayout>
      <Toaster position="top-right" />
      <AnimatePresence mode="wait">
        <Routes location={location} key={location.pathname} {...({} as any)}>
          <Route path="/" element={<PageTransition><Home /></PageTransition>} />
          <Route path="/hotels" element={<PageTransition><HotelList /></PageTransition>} />
          <Route path="/hotels/:id" element={<PageTransition><HotelDetails /></PageTransition>} />
          <Route path="/login" element={<PageTransition><Login /></PageTransition>} />
          <Route path="/register" element={<PageTransition><Register /></PageTransition>} />
          <Route path="/forgot-password" element={<PageTransition><ForgotPassword /></PageTransition>} />
          <Route path="/reset-password" element={<PageTransition><ResetPassword /></PageTransition>} />
          <Route 
            path="/gerant/setup" 
            element={
              <ProtectedRoute allowedRoles={['gerant']}>
                <PageTransition><CreateHotel /></PageTransition>
              </ProtectedRoute>
            } 
          />
          <Route 
            path="/gerant/hotels/:hotelId/rooms" 
            element={
              <ProtectedRoute allowedRoles={['gerant']}>
                <PageTransition><ManageRooms /></PageTransition>
              </ProtectedRoute>
            } 
          />
          <Route 
            path="/gerant/hotels/:hotelId/edit" 
            element={
              <ProtectedRoute allowedRoles={['gerant']}>
                <PageTransition><EditHotel /></PageTransition>
              </ProtectedRoute>
            } 
          />
          <Route 
            path="/my-reservations" 
            element={
              <ProtectedRoute>
                <PageTransition><MyReservations /></PageTransition>
              </ProtectedRoute>
            } 
          />
          <Route 
            path="/profile" 
            element={
              <ProtectedRoute>
                <PageTransition><Profile /></PageTransition>
              </ProtectedRoute>
            } 
          />
          <Route 
            path="/favorites" 
            element={
              <ProtectedRoute>
                <PageTransition><Favorites /></PageTransition>
              </ProtectedRoute>
            } 
          />
          <Route 
            path="/invoice/:reservationId" 
            element={
              <ProtectedRoute>
                <PageTransition><Invoice /></PageTransition>
              </ProtectedRoute>
            } 
          />
          
          {/* Gérant Routes */}
          <Route 
            path="/gerant/dashboard" 
            element={
              <ProtectedRoute allowedRoles={['gerant']}>
                <PageTransition><GerantDashboard /></PageTransition>
              </ProtectedRoute>
            } 
          />

          {/* Admin Routes */}
          <Route 
            path="/admin/dashboard" 
            element={
              <ProtectedRoute allowedRoles={['admin']}>
                <PageTransition><AdminDashboard /></PageTransition>
              </ProtectedRoute>
            } 
          />

          {/* 404 */}
          <Route path="*" element={<PageTransition><div className="p-20 text-center text-slate-500 font-medium">404 - Page non trouvée</div></PageTransition>} />
        </Routes>
      </AnimatePresence>
    </DashboardLayout>
  );
};

const App: React.FC = () => {
  return (
    <ErrorBoundary>
      <Router>
        <ScrollToTop />
        <AuthProvider>
          <AppContent />
        </AuthProvider>
      </Router>
    </ErrorBoundary>
  );
};

export default App;

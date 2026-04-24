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

import { Toaster } from 'react-hot-toast';

const AppContent: React.FC = () => {
  return (
    <DashboardLayout>
      <Toaster position="top-right" />
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/hotels" element={<HotelList />} />
          <Route path="/hotels/:id" element={<HotelDetails />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
          <Route path="/reset-password" element={<ResetPassword />} />
          <Route 
            path="/gerant/setup" 
            element={
              <ProtectedRoute allowedRoles={['gerant']}>
                <CreateHotel />
              </ProtectedRoute>
            } 
          />
          <Route 
            path="/gerant/hotels/:hotelId/rooms" 
            element={
              <ProtectedRoute allowedRoles={['gerant']}>
                <ManageRooms />
              </ProtectedRoute>
            } 
          />
          <Route 
            path="/gerant/hotels/:hotelId/edit" 
            element={
              <ProtectedRoute allowedRoles={['gerant']}>
                <EditHotel />
              </ProtectedRoute>
            } 
          />
          <Route 
            path="/my-reservations" 
            element={
              <ProtectedRoute>
                <MyReservations />
              </ProtectedRoute>
            } 
          />
          <Route 
            path="/profile" 
            element={
              <ProtectedRoute>
                <Profile />
              </ProtectedRoute>
            } 
          />
          <Route 
            path="/invoice/:reservationId" 
            element={
              <ProtectedRoute>
                <Invoice />
              </ProtectedRoute>
            } 
          />
          
          {/* Gérant Routes */}
        <Route 
          path="/gerant/dashboard" 
          element={
            <ProtectedRoute allowedRoles={['gerant']}>
              <GerantDashboard />
            </ProtectedRoute>
          } 
        />

        {/* Admin Routes */}
        <Route 
          path="/admin/dashboard" 
          element={
            <ProtectedRoute allowedRoles={['admin']}>
              <AdminDashboard />
            </ProtectedRoute>
          } 
        />

        {/* 404 */}
        <Route path="*" element={<div className="p-20 text-center">404 - Page non trouvée</div>} />
      </Routes>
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

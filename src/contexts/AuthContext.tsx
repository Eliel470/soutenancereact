import React, { createContext, useContext, useEffect, useState } from 'react';
import { UserProfile, UserRole } from '../types';
import { api } from '../services/api';

interface AuthContextType {
  user: UserProfile | null;
  profile: UserProfile | null;
  loading: boolean;
  isAdmin: boolean;
  isGerant: boolean;
  isClient: boolean;
  login: (email: string, password: string) => Promise<UserProfile>;
  register: (nom: string, prenom: string, email: string, password: string, role: UserRole, ifu?: string, kycRecto?: File, kycVerso?: File, phone?: string) => Promise<UserProfile>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
  hasHotels: boolean;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  profile: null,
  loading: true,
  isAdmin: false,
  isGerant: false,
  isClient: true,
  login: async () => {},
  register: async () => {},
  logout: async () => {},
  refreshUser: async () => {},
  hasHotels: false,
});

export const useAuth = () => useContext(AuthContext);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [hasHotels, setHasHotels] = useState(false);

  const checkManagerHotels = async (userId: string) => {
    try {
      const hotels = await api.get(`/manager/${userId}/hotels`);
      setHasHotels(hotels.length > 0);
    } catch (err) {
      console.error("Error checking hotels:", err);
    }
  };

  useEffect(() => {
    const initAuth = async () => {
      const token = localStorage.getItem('token');
      if (token) {
        try {
          const userData = await api.get('/auth/profile');
          setUser(userData);
          if (userData.role === 'gerant') {
            checkManagerHotels(userData.id);
          }
        } catch (err) {
          console.error("Auth init failed", err);
          localStorage.removeItem('token');
          setUser(null);
        }
      }
      setLoading(false);
    };

    initAuth();
  }, []);

  const login = async (email: string, password: string) => {
    const { user: userData, token } = await api.post('/auth/login', { email, password });
    localStorage.setItem('token', token);
    setUser(userData);
    if (userData.role === 'gerant') {
      await checkManagerHotels(userData.id);
    }
    return userData;
  };

  const register = async (nom: string, prenom: string, email: string, password: string, role: UserRole, ifu?: string, kycRecto?: File, kycVerso?: File, phone?: string) => {
    const formData = new FormData();
    formData.append('nom', nom);
    formData.append('prenom', prenom);
    formData.append('email', email);
    formData.append('password', password);
    formData.append('role', role);
    if (ifu) formData.append('ifu', ifu);
    if (kycRecto) formData.append('kyc_doc_recto', kycRecto);
    if (kycVerso) formData.append('kyc_doc_verso', kycVerso);
    if (phone) formData.append('phone', phone);

    await api.post('/auth/register', formData);
    // After registration, usually we login or just auto-login
    return await login(email, password);
  };

  const logout = async () => {
    localStorage.removeItem('token');
    setUser(null);
    setHasHotels(false);
  };

  const refreshUser = async () => {
    try {
      const userData = await api.get('/auth/profile');
      setUser(userData);
    } catch (err) {
      console.error("Refresh user failed", err);
    }
  };

  const value = {
    user,
    profile: user,
    loading,
    isAdmin: user?.role === 'admin',
    isGerant: user?.role === 'gerant',
    isClient: user?.role === 'client' || !user,
    login,
    register,
    logout,
    refreshUser,
    hasHotels
  };

  return (
    <AuthContext.Provider value={value}>
      {!loading && children}
    </AuthContext.Provider>
  );
};

import React, { useState, useEffect } from 'react';
import { Heart } from 'lucide-react';
import { favoriteService } from '../services/favoriteService';
import { useAuth } from '../contexts/AuthContext';
import { motion, AnimatePresence } from 'framer-motion';

interface FavoriteButtonProps {
  hotelId: string;
  className?: string;
}

export const FavoriteButton: React.FC<FavoriteButtonProps> = ({ hotelId, className }) => {
  const { user } = useAuth();
  const [isFav, setIsFav] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (user) {
      favoriteService.isFavorite(hotelId).then(setIsFav).catch(console.error);
    }
  }, [hotelId, user]);

  const toggle = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!user) return; // Maybe redirect to login or show toast
    
    setIsLoading(true);
    try {
      const res = await favoriteService.toggleFavorite(hotelId);
      setIsFav(res.isFavorite);
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  if (!user) return null;

  return (
    <button 
      onClick={toggle}
      disabled={isLoading}
      className={`p-3 rounded-full backdrop-blur-md transition-all active:scale-90 ${
        isFav ? 'bg-rose-500/10 text-rose-500' : 'bg-white/20 text-white hover:bg-white/40'
      } ${className}`}
    >
      <AnimatePresence mode="wait">
        <motion.div
          key={isFav ? 'fav' : 'not-fav'}
          initial={{ scale: 0.5, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 1.5, opacity: 0 }}
          transition={{ duration: 0.2 }}
        >
          <Heart 
            className={`h-5 w-5 ${isFav ? 'fill-current' : ''}`} 
          />
        </motion.div>
      </AnimatePresence>
    </button>
  );
};

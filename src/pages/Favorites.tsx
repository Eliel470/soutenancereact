import React, { useEffect, useState } from 'react';
import { favoriteService } from '../services/favoriteService';
import { Hotel } from '../types';
import { MapPin, Star, Heart, Loader2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { formatPrice, getImageUrl } from '../lib/utils';
import { motion } from 'framer-motion';
import { FavoriteButton } from '../components/FavoriteButton';

const Favorites: React.FC = () => {
  const [favorites, setFavorites] = useState<Hotel[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchFavorites = async () => {
    setLoading(true);
    try {
      const data = await favoriteService.getFavorites();
      setFavorites(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchFavorites();
  }, []);

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-20 flex flex-col items-center justify-center space-y-4">
        <Loader2 className="h-10 w-10 animate-spin text-primary" />
        <p className="text-sm font-black uppercase tracking-widest text-text-muted">Récupération de vos coups de cœur...</p>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 py-16 space-y-12">
      <div className="space-y-2">
        <div className="flex items-center gap-3">
          <div className="p-3 bg-rose-50 rounded-2xl">
            <Heart className="h-6 w-6 text-rose-500 fill-rose-500" />
          </div>
          <h1 className="text-4xl font-black text-text-main tracking-tight">Ma Wishlist</h1>
        </div>
        <p className="text-text-muted font-bold px-1">Retrouvez les établissements que vous avez sauvegardés pour vos prochains séjours.</p>
      </div>

      {favorites.length === 0 ? (
        <div className="text-center py-32 bg-white rounded-[3rem] border border-border-base border-dashed space-y-6">
          <div className="w-24 h-24 bg-gray-50 rounded-full flex items-center justify-center mx-auto opacity-20">
            <Heart className="h-12 w-12" />
          </div>
          <div className="space-y-2">
            <h2 className="text-2xl font-black text-text-main">Aucun favori pour le moment</h2>
            <p className="text-text-muted max-w-xs mx-auto font-medium">Explorez nos hôtels et cliquez sur le cœur pour les ajouter ici.</p>
          </div>
          <Link 
            to="/hotels" 
            className="inline-block bg-primary text-white px-10 py-4 rounded-2xl font-black text-xs uppercase tracking-widest shadow-xl shadow-primary/20 hover:scale-105 transition-transform"
          >
            Découvrir des hôtels
          </Link>
        </div>
      ) : (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-10">
          {favorites.map((hotel, index) => (
            <motion.div
              key={hotel.id}
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: index * 0.1 }}
              className="group bg-white rounded-[2.5rem] overflow-hidden border border-border-base shadow-sm hover:shadow-2xl hover:shadow-rose-500/5 transition-all duration-500 flex flex-col"
            >
              <div className="relative h-64 overflow-hidden">
                <img 
                  src={getImageUrl(hotel.image, `https://picsum.photos/seed/fav-${hotel.id}/1000/800`)} 
                  className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                  alt={hotel.nom}
                  referrerPolicy="no-referrer"
                />
                <div className="absolute top-5 right-5">
                  <FavoriteButton hotelId={hotel.id} />
                </div>
                <div className="absolute top-5 left-5">
                    <div className="bg-white/90 backdrop-blur shadow-sm px-3 py-1.5 rounded-full flex items-center gap-2 font-black text-[9px] uppercase tracking-widest">
                      <Star className="h-3.5 w-3.5 text-amber-500 fill-amber-500" />
                      <span>{hotel.avg_rating ? hotel.avg_rating.toFixed(1) : (hotel.stars || 4)}</span>
                    </div>
                  </div>
              </div>
              
              <div className="p-10 space-y-6 flex-grow flex flex-col justify-between">
                <div className="space-y-4">
                  <div className="flex items-center gap-2 text-primary font-black text-[9px] uppercase tracking-[0.2em]">
                    <MapPin className="h-3.5 w-3.5" />
                    {hotel.ville || 'Bénin'}
                  </div>
                  <h3 className="text-2xl font-black text-text-main tracking-tighter leading-none group-hover:text-rose-500 transition-colors">
                    {hotel.nom}
                  </h3>
                </div>

                <div className="pt-8 flex items-end justify-between border-t border-border-base/50">
                   <div className="space-y-0.5">
                     <span className="block text-[9px] text-text-muted font-black uppercase tracking-widest">Dès</span>
                     <span className="text-2xl font-black text-primary leading-none">{formatPrice(hotel.starting_price || 0)}</span>
                   </div>
                   <Link 
                    to={`/hotels/${hotel.id}`} 
                    className="bg-text-main text-white px-8 py-3.5 rounded-button font-black text-[10px] uppercase tracking-widest hover:bg-rose-500 transition-all shadow-xl shadow-gray-200 active:scale-95"
                   >
                     Réserver
                   </Link>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      )}
    </div>
  );
};

export default Favorites;

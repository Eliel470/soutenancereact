import React, { useEffect, useState, useCallback } from 'react';
import { hotelService } from '../services/hotelService';
import { Hotel } from '../types';
import { Star, MapPin, Search, SlidersHorizontal, Calendar, X, Filter } from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import { formatPrice, getImageUrl } from '../lib/utils';
import { motion, AnimatePresence } from 'motion/react';

const HotelList: React.FC = () => {
  const [hotels, setHotels] = useState<Hotel[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchParams, setSearchParams] = useSearchParams();
  const [showFilters, setShowFilters] = useState(false);

  // Filter states
  const [city, setCity] = useState(searchParams.get('city') || '');
  const [minPrice, setMinPrice] = useState(searchParams.get('minPrice') || '');
  const [maxPrice, setMaxPrice] = useState(searchParams.get('maxPrice') || '');
  const [checkin, setCheckin] = useState(searchParams.get('checkin') || '');
  const [checkout, setCheckout] = useState(searchParams.get('checkout') || '');

  const fetchHotels = useCallback(async () => {
    setLoading(true);
    try {
      const params = {
        city: searchParams.get('city') || undefined,
        minPrice: searchParams.get('minPrice') ? Number(searchParams.get('minPrice')) : undefined,
        maxPrice: searchParams.get('maxPrice') ? Number(searchParams.get('maxPrice')) : undefined,
        checkin: searchParams.get('checkin') || undefined,
        checkout: searchParams.get('checkout') || undefined,
      };
      const data = await hotelService.getHotels(params);
      setHotels(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [searchParams]);

  useEffect(() => {
    fetchHotels();
  }, [fetchHotels]);

  const applyFilters = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const newParams: any = {};
    if (city) newParams.city = city;
    if (minPrice) newParams.minPrice = minPrice;
    if (maxPrice) newParams.maxPrice = maxPrice;
    if (checkin) newParams.checkin = checkin;
    if (checkout) newParams.checkout = checkout;
    setSearchParams(newParams);
    setShowFilters(false);
  };

  const resetFilters = () => {
    setCity('');
    setMinPrice('');
    setMaxPrice('');
    setCheckin('');
    setCheckout('');
    setSearchParams({});
  };

  if (loading && hotels.length === 0) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-20">
        <div className="grid md:grid-cols-3 gap-8">
          {[1, 2, 3].map(i => (
            <div key={i} className="animate-pulse space-y-4">
              <div className="bg-gray-200 h-64 rounded-3xl" />
              <div className="h-6 bg-gray-200 w-3/4 rounded" />
              <div className="h-4 bg-gray-200 w-1/2 rounded" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 py-12 space-y-8">
      {/* Search & Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
        <div className="space-y-1">
          <h1 className="text-3xl font-black text-text-main tracking-tight leading-none">
            Explorer les Résidences
          </h1>
          <p className="text-sm text-text-muted font-bold uppercase tracking-widest leading-none pt-2">
            {loading ? 'Recherche en cours...' : `${hotels.length} établissements trouvés`}
          </p>
        </div>
        
        <div className="flex gap-3 w-full md:w-auto">
          <form onSubmit={applyFilters} className="relative flex-grow md:w-80 group">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-text-muted group-focus-within:text-primary transition-colors" />
            <input 
              type="text" 
              placeholder="Rechercher une ville..." 
              value={city}
              onChange={(e) => setCity(e.target.value)}
              className="w-full pl-11 pr-4 py-3 bg-white border border-border-base rounded-2xl text-sm font-bold focus:ring-2 focus:ring-primary/10 outline-none transition-all shadow-sm"
            />
          </form>
          <button 
            onClick={() => setShowFilters(!showFilters)}
            className={`p-3 rounded-2xl border transition-all flex items-center gap-2 font-bold text-xs uppercase tracking-widest ${
              showFilters ? 'bg-primary border-primary text-white shadow-xl shadow-primary/20' : 'bg-white border-border-base text-text-muted hover:border-primary/40'
            }`}
          >
            <SlidersHorizontal className="h-4 w-4" />
            <span className="hidden sm:inline">Filtres</span>
          </button>
        </div>
      </div>

      {/* Advanced Filters Panel */}
      <AnimatePresence>
        {showFilters && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden bg-white border border-border-base rounded-[2.5rem] shadow-xl shadow-gray-100"
          >
            <div className="p-10 grid sm:grid-cols-2 lg:grid-cols-4 gap-8">
              {/* Dates */}
              <div className="space-y-3">
                <label className="text-[10px] font-black text-text-muted uppercase tracking-widest px-1 flex items-center gap-2">
                  <Calendar className="h-3 w-3" /> Dates de séjour
                </label>
                <div className="flex gap-2">
                  <input 
                    type="date"
                    value={checkin}
                    onChange={(e) => setCheckin(e.target.value)}
                    className="w-full px-3 py-3 bg-bg-base border border-border-base rounded-xl text-xs font-bold outline-none focus:border-primary transition-colors"
                  />
                  <input 
                    type="date"
                    value={checkout}
                    onChange={(e) => setCheckout(e.target.value)}
                    className="w-full px-3 py-3 bg-bg-base border border-border-base rounded-xl text-xs font-bold outline-none focus:border-primary transition-colors"
                  />
                </div>
              </div>

              {/* Price Range */}
              <div className="space-y-3 sm:col-span-1 lg:col-span-2">
                <label className="text-[10px] font-black text-text-muted uppercase tracking-widest px-1">Gamme de Prix (XOF)</label>
                <div className="flex items-center gap-4">
                  <div className="relative flex-1">
                    <span className="absolute left-4 top-1/2 -translate-y-1/2 text-xs font-bold text-text-muted">Min</span>
                    <input 
                      type="number"
                      placeholder="0"
                      value={minPrice}
                      onChange={(e) => setMinPrice(e.target.value)}
                      className="w-full pl-12 pr-4 py-3 bg-bg-base border border-border-base rounded-xl text-sm font-bold outline-none focus:border-primary transition-colors"
                    />
                  </div>
                  <div className="h-px w-4 bg-border-base" />
                  <div className="relative flex-1">
                    <span className="absolute left-4 top-1/2 -translate-y-1/2 text-xs font-bold text-text-muted">Max</span>
                    <input 
                      type="number"
                      placeholder="1 000 000"
                      value={maxPrice}
                      onChange={(e) => setMaxPrice(e.target.value)}
                      className="w-full pl-12 pr-4 py-3 bg-bg-base border border-border-base rounded-xl text-sm font-bold outline-none focus:border-primary transition-colors"
                    />
                  </div>
                </div>
              </div>

              {/* Actions */}
              <div className="flex items-end gap-3 lg:col-span-1">
                <button 
                  onClick={resetFilters}
                  className="flex-1 py-3 border border-border-base text-text-muted rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-gray-50 transition-all font-sans"
                >
                  Reset
                </button>
                <button 
                  onClick={() => applyFilters()}
                  className="flex-1 py-3 bg-text-main text-white rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-primary transition-all shadow-lg active:scale-95"
                >
                  Appliquer
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Grid */}
      {loading ? (
        <div className="flex flex-col items-center justify-center py-24 space-y-4">
           <Loader2 className="h-8 w-8 animate-spin text-primary" />
           <p className="text-xs font-bold text-text-muted uppercase tracking-widest">Calcul des disponibilités...</p>
        </div>
      ) : hotels.length === 0 ? (
        <div className="text-center py-24 bg-white rounded-[3rem] border border-border-base border-dashed space-y-4">
          <div className="bg-gray-50 w-20 h-20 rounded-full flex items-center justify-center mx-auto text-text-muted opacity-30 shadow-inner">
            <Filter className="h-10 w-10" />
          </div>
          <div className="space-y-1">
            <h2 className="text-xl font-bold text-text-main">Aucune correspondance</h2>
            <p className="text-sm text-text-muted max-w-sm mx-auto">Nous n'avons trouvé aucun hôtel répondant à vos critères de recherche. Essayez d'ajuster vos filtres.</p>
          </div>
          <button onClick={resetFilters} className="inline-block text-primary font-black text-[10px] uppercase tracking-widest hover:underline pt-4 transition-all">Effacer tous les filtres</button>
        </div>
      ) : (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-10">
          {hotels.map((hotel, index) => (
            <motion.div
              key={hotel.id}
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.05 }}
              className="group bg-white rounded-[2.5rem] overflow-hidden border border-border-base shadow-sm hover:shadow-2xl hover:shadow-primary/5 transition-all duration-500 flex flex-col"
            >
              <div className="relative h-64 overflow-hidden bg-gray-100">
                <img 
                  src={getImageUrl(hotel.image, `https://picsum.photos/seed/hotel-${hotel.id}/1000/800`)} 
                  className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                  alt={hotel.nom}
                  referrerPolicy="no-referrer"
                />
                <div className="absolute top-5 left-5">
                  <div className="bg-white/90 backdrop-blur shadow-sm px-3 py-1.5 rounded-full flex items-center gap-2 font-black text-[9px] uppercase tracking-widest">
                    <Star className="h-3.5 w-3.5 text-amber-500 fill-amber-500" />
                    <span>{hotel.avg_rating ? hotel.avg_rating.toFixed(1) : (hotel.stars || 4)} {hotel.total_reviews ? `(${hotel.total_reviews})` : 'Stars'}</span>
                  </div>
                </div>
                <div className="absolute top-5 right-5">
                   <div className="bg-primary/90 backdrop-blur shadow-sm px-4 py-1.5 rounded-full text-white font-black text-[9px] uppercase tracking-widest">
                     {hotels.length > 5 ? 'Populaire' : 'Nouveau'}
                   </div>
                </div>
              </div>
              
              <div className="p-10 space-y-6 flex-grow flex flex-col justify-between">
                <div className="space-y-4">
                  <div className="flex items-center gap-2 text-primary font-black text-[9px] uppercase tracking-[0.2em]">
                    <MapPin className="h-3.5 w-3.5" />
                    {hotel.adresse.split(',')[0]}
                  </div>
                  <h3 className="text-2xl font-black text-text-main tracking-tighter leading-none group-hover:text-primary transition-colors">
                    {hotel.nom}
                  </h3>
                  <p className="text-text-muted text-sm font-medium leading-relaxed line-clamp-3 pt-2 italic">
                    "{hotel.description.length > 100 ? `${hotel.description.substring(0, 100)}...` : hotel.description}"
                  </p>
                </div>

                <div className="pt-8 flex items-end justify-between border-t border-border-base/50">
                   <div className="space-y-0.5">
                     <span className="block text-[9px] text-text-muted font-black uppercase tracking-widest">Dès</span>
                     <span className="text-2xl font-black text-primary leading-none">{formatPrice(hotel.starting_price || 0)}</span>
                   </div>
                   <Link 
                    to={`/hotels/${hotel.id}${checkin && checkout ? `?checkin=${checkin}&checkout=${checkout}` : ''}`} 
                    className="bg-text-main text-white px-8 py-3.5 rounded-button font-black text-[10px] uppercase tracking-widest hover:bg-primary transition-all shadow-xl shadow-gray-200 active:scale-95"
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

const Loader2: React.FC<{ className?: string }> = ({ className }) => (
  <svg 
    className={className} 
    xmlns="http://www.w3.org/2000/svg" 
    width="24" 
    height="24" 
    viewBox="0 0 24 24" 
    fill="none" 
    stroke="currentColor" 
    strokeWidth="2" 
    strokeLinecap="round" 
    strokeLinejoin="round"
  >
    <path d="M12 2v4" />
    <path d="m16.2 7.8 2.9-2.9" />
    <path d="M18 12h4" />
    <path d="m16.2 16.2 2.9 2.9" />
    <path d="M12 18v4" />
    <path d="m4.9 19.1 2.9-2.9" />
    <path d="M2 12h4" />
    <path d="m4.9 4.9 2.9 2.9" />
  </svg>
);

export default HotelList;

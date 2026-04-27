import React, { useEffect, useState, useCallback } from 'react';
import { hotelService } from '../services/hotelService';
import { Hotel } from '../types';
import { Star, MapPin, Search, SlidersHorizontal, Calendar, X, Filter, Bed, ArrowUpDown, XCircle, Navigation, Loader2 } from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import { formatPrice, getImageUrl } from '../lib/utils';
import { motion, AnimatePresence } from 'motion/react';
import { FavoriteButton } from '../components/FavoriteButton';

import { useTitle } from '../hooks/useTitle';

const HotelList: React.FC = () => {
  useTitle('Rechercher un hôtel');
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
  const [roomType, setRoomType] = useState(searchParams.get('roomType') || '');
  const [stars, setStars] = useState(searchParams.get('stars') || '');
  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [geoLoading, setGeoLoading] = useState(false);
  const [sortBy, setSortBy] = useState<'price_asc' | 'price_desc' | 'rating' | 'none'>('none');

  const findNearMe = () => {
    if (!navigator.geolocation) {
      alert("La géo-localisation n'est pas supportée par votre navigateur.");
      return;
    }

    setGeoLoading(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        fetch(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${pos.coords.latitude}&lon=${pos.coords.longitude}`)
          .then(res => res.json())
          .then(data => {
            const cityName = data.address.city || data.address.town || data.address.village || data.address.suburb || '';
            if (cityName) {
              setCity(cityName);
              const newParams = Object.fromEntries(searchParams.entries());
              newParams.city = cityName;
              setSearchParams(newParams);
            } else {
              alert("Impossible de déterminer votre ville.");
            }
          })
          .catch(err => {
            console.error(err);
            alert("Erreur lors de la récupération de la ville.");
          })
          .finally(() => setGeoLoading(false));
      },
      (err) => {
        console.error(err);
        alert("Accès à la position refusé ou impossible.");
        setGeoLoading(false);
      }
    );
  };

  const fetchHotels = useCallback(async () => {
    setLoading(true);
    try {
      const params = {
        city: searchParams.get('city') || undefined,
        search: searchParams.get('search') || undefined,
        minPrice: searchParams.get('minPrice') ? Number(searchParams.get('minPrice')) : undefined,
        maxPrice: searchParams.get('maxPrice') ? Number(searchParams.get('maxPrice')) : undefined,
        checkin: searchParams.get('checkin') || undefined,
        checkout: searchParams.get('checkout') || undefined,
        roomType: searchParams.get('roomType') || undefined,
        stars: searchParams.get('stars') ? Number(searchParams.get('stars')) : undefined,
      };
      const data = await hotelService.getHotels(params);
      
      // Local sorting
      const sortedData = [...data];
      if (sortBy === 'price_asc') sortedData.sort((a, b) => (a.starting_price || 0) - (b.starting_price || 0));
      if (sortBy === 'price_desc') sortedData.sort((a, b) => (b.starting_price || 0) - (a.starting_price || 0));
      if (sortBy === 'rating') sortedData.sort((a, b) => (b.avg_rating || 0) - (a.avg_rating || 0));
      
      setHotels(sortedData);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [searchParams]);

  useEffect(() => {
    fetchHotels();
  }, [fetchHotels, sortBy]);

  const applyFilters = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const newParams: any = {};
    if (city) newParams.city = city;
    if (search) newParams.search = search;
    if (minPrice) newParams.minPrice = minPrice;
    if (maxPrice) newParams.maxPrice = maxPrice;
    if (checkin) newParams.checkin = checkin;
    if (checkout) newParams.checkout = checkout;
    if (roomType) newParams.roomType = roomType;
    if (stars) newParams.stars = stars;
    setSearchParams(newParams);
    setShowFilters(false);
  };

  const resetFilters = () => {
    setCity('');
    setSearch('');
    setMinPrice('');
    setMaxPrice('');
    setCheckin('');
    setCheckout('');
    setRoomType('');
    setStars('');
    setSearchParams({});
  };

  const activeFiltersCount = [city, search, minPrice, maxPrice, checkin, checkout, roomType, stars].filter(Boolean).length;

  if (loading && hotels.length === 0) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-20 space-y-12">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
          <div className="space-y-4 w-64">
            <div className="h-8 bg-gray-200 rounded-xl animate-pulse" />
            <div className="h-4 bg-gray-200 rounded-lg animate-pulse w-32" />
          </div>
          <div className="flex gap-3 w-full md:w-auto">
            <div className="h-12 bg-gray-200 rounded-2xl animate-pulse w-80" />
            <div className="h-12 bg-gray-200 rounded-2xl animate-pulse w-24" />
          </div>
        </div>
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-10">
          {[1, 2, 3, 4, 5, 6].map(i => (
            <div key={i} className="bg-white rounded-[2.5rem] overflow-hidden border border-border-base flex flex-col">
              <div className="h-64 bg-gray-200 animate-pulse" />
              <div className="p-10 space-y-6 flex-grow">
                <div className="space-y-4">
                  <div className="h-3 bg-gray-200 rounded-full animate-pulse w-24" />
                  <div className="h-6 bg-gray-200 rounded-xl animate-pulse w-3/4" />
                  <div className="space-y-2">
                    <div className="h-4 bg-gray-200 rounded-lg animate-pulse" />
                    <div className="h-4 bg-gray-200 rounded-lg animate-pulse" />
                  </div>
                </div>
                <div className="pt-8 border-t border-border-base/50 flex justify-between">
                  <div className="h-8 bg-gray-200 rounded-lg animate-pulse w-24" />
                  <div className="h-10 bg-gray-200 rounded-xl animate-pulse w-32" />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 py-12 space-y-8">
      {/* Search & Header */}
      <div className="flex flex-col md:flex-row justify-between items-center md:items-center gap-6 text-center md:text-left">
        <div className="space-y-1 w-full md:w-auto">
          <h1 className="text-3xl font-black text-text-main tracking-tight leading-none">
            Explorer les Résidences
          </h1>
          <p className="text-sm text-text-muted font-bold uppercase tracking-widest leading-none pt-2">
            {loading ? 'Recherche en cours...' : `${hotels.length} établissements trouvés`}
          </p>
        </div>
        
        <div className="flex flex-wrap justify-center md:justify-end gap-2 w-full md:w-auto">
          <button 
            type="button"
            onClick={findNearMe}
            disabled={geoLoading}
            className="p-3 bg-white border border-border-base rounded-2xl text-text-muted hover:border-primary hover:text-primary transition-all active:scale-95 disabled:opacity-50 group relative overflow-hidden"
            title="Trouver les hôtels près de chez moi"
          >
            {geoLoading ? <Loader2 className="h-5 w-5 animate-spin" /> : <Navigation className="h-5 w-5" />}
          </button>

          <div className="relative group min-w-[140px]">
             <ArrowUpDown className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-text-muted" />
             <select 
               value={sortBy}
               onChange={(e: any) => setSortBy(e.target.value)}
               className="w-full pl-11 pr-4 py-3 bg-white border border-border-base rounded-2xl text-xs font-bold focus:ring-2 focus:ring-primary/10 outline-none transition-all appearance-none cursor-pointer"
             >
               <option value="none">Trier par</option>
               <option value="price_asc">Prix croissant</option>
               <option value="price_desc">Prix décroissant</option>
               <option value="rating">Mieux notés</option>
             </select>
          </div>
          
          <form onSubmit={applyFilters} className="relative flex-grow md:w-80 group">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-text-muted group-focus-within:text-primary transition-colors" />
            <input 
              type="text" 
              placeholder="Rechercher par nom d'hôtel..." 
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-11 pr-4 py-3 bg-white border border-border-base rounded-2xl text-sm font-bold focus:ring-2 focus:ring-primary/10 outline-none transition-all shadow-sm"
            />
          </form>
          <button 
            onClick={() => setShowFilters(!showFilters)}
            className={`p-3 rounded-2xl border transition-all flex items-center gap-2 font-bold text-xs uppercase tracking-widest relative ${
              showFilters ? 'bg-primary border-primary text-white shadow-xl shadow-primary/20' : 'bg-white border-border-base text-text-muted hover:border-primary/40'
            }`}
          >
            <SlidersHorizontal className="h-4 w-4" />
            <span className="hidden sm:inline">Filtres</span>
            {activeFiltersCount > 0 && (
              <span className="absolute -top-2 -right-2 w-5 h-5 bg-red-500 text-white text-[10px] flex items-center justify-center rounded-full animate-in zoom-in border-2 border-white">
                {activeFiltersCount}
              </span>
            )}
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
              {/* Destination */}
              <div className="space-y-3">
                <label className="text-[10px] font-black text-text-muted uppercase tracking-widest px-1">Ville</label>
                <div className="relative">
                  <MapPin className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-text-muted" />
                  <input 
                    type="text" 
                    placeholder="Toutes les villes" 
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    className="w-full pl-11 pr-4 py-3 bg-bg-base border border-border-base rounded-xl text-sm font-bold outline-none focus:border-primary transition-colors"
                  />
                </div>
              </div>

              {/* Dates */}
              <div className="space-y-3 lg:col-span-1">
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

              {/* Stars & Room Type */}
              <div className="space-y-6">
                <div className="space-y-3">
                  <label className="text-[10px] font-black text-text-muted uppercase tracking-widest px-1 text-primary flex items-center gap-2">
                    <Star className="h-3 w-3 fill-primary" /> Catégorie
                  </label>
                  <div className="flex gap-2">
                    {[1, 2, 3, 4, 5].map(s => (
                      <button
                        key={s}
                        onClick={() => setStars(stars === String(s) ? '' : String(s))}
                        className={`w-10 h-10 rounded-xl border flex flex-col items-center justify-center transition-all ${
                          stars === String(s) ? 'bg-amber-500 border-amber-500 text-white shadow-lg shadow-amber-500/20' : 'bg-bg-base border-border-base text-text-muted hover:border-amber-500'
                        }`}
                      >
                        <span className="text-[10px] font-black leading-none">{s}</span>
                        <Star className={`h-2.5 w-2.5 ${stars === String(s) ? 'fill-current' : ''}`} />
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-3">
                  <label className="text-[10px] font-black text-text-muted uppercase tracking-widest px-1">Type de Chambre</label>
                  <div className="relative group">
                    <Bed className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-text-muted group-focus-within:text-primary transition-colors" />
                    <select
                      value={roomType}
                      onChange={(e) => setRoomType(e.target.value)}
                      className="w-full pl-11 pr-10 py-3 bg-bg-base border border-border-base rounded-xl text-sm font-bold outline-none focus:border-primary transition-colors appearance-none cursor-pointer"
                    >
                      <option value="">Tous les types</option>
                      <option value="Standard">Standard</option>
                      <option value="Double">Double</option>
                      <option value="Suite Junior">Suite Junior</option>
                      <option value="Suite Royale">Suite Royale</option>
                      <option value="Hôtel Case (Bénin)">Hôtel Case (Bénin)</option>
                    </select>
                    <ArrowUpDown className="absolute right-4 top-1/2 -translate-y-1/2 h-3 w-3 text-text-muted pointer-events-none" />
                  </div>
                </div>
              </div>

              {/* Apply/Reset Actions - FULL WIDTH BOTTOM */}
              <div className="flex items-center gap-4 pt-8 lg:col-span-4 border-t border-border-base">
                <button 
                  onClick={() => applyFilters()}
                  className="flex-grow bg-primary text-white py-4 rounded-2xl text-xs font-black uppercase tracking-widest hover:bg-indigo-700 transition-all shadow-xl shadow-indigo-900/10 active:scale-[0.98] flex items-center justify-center gap-2 group"
                >
                  <Search className="h-4 w-4 transition-transform group-hover:scale-110" />
                  Afficher les résultats
                </button>
                <button 
                  onClick={resetFilters}
                  className="flex items-center gap-2 px-8 py-4 bg-gray-100 text-text-muted hover:bg-gray-200 rounded-2xl text-xs font-black uppercase tracking-widest transition-all hover:text-text-main"
                >
                  <XCircle className="h-4 w-4" />
                  Effacer
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Grid */}
      <div className="relative">
        {loading && (
          <div className="absolute inset-0 bg-white/40 backdrop-blur-[2px] z-10 flex items-center justify-center rounded-[3rem] min-h-[300px]">
            <div className="bg-white p-6 rounded-full shadow-2xl flex items-center gap-3 border border-border-base">
              <Loader2 className="h-6 w-6 animate-spin text-primary" />
              <span className="text-xs font-black uppercase tracking-widest text-text-main">Calcul des disponibilités...</span>
            </div>
          </div>
        )}
        
        {hotels.length === 0 && !loading ? (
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
                  <div className="absolute top-5 right-5 flex flex-col gap-2 items-end">
                     <div className="bg-primary/95 backdrop-blur shadow-sm px-4 py-1.5 rounded-full text-white font-black text-[9px] uppercase tracking-widest animate-pulse">
                       Plus que {(index % 3) + 1} chambres
                     </div>
                     {hotel.stars === 5 && (
                       <div className="bg-emerald-500/95 backdrop-blur shadow-sm px-4 py-1.5 rounded-full text-white font-black text-[9px] uppercase tracking-widest">
                         Luxe Certifié
                       </div>
                     )}
                     {(hotel.avg_rating || 0) >= 4.5 && (
                       <div className="bg-amber-500/95 backdrop-blur shadow-sm px-4 py-1.5 rounded-full text-white font-black text-[9px] uppercase tracking-widest">
                         Coup de cœur clients
                       </div>
                     )}
                  </div>
                  <div className="absolute bottom-5 right-5">
                    <FavoriteButton hotelId={hotel.id} />
                  </div>
                </div>
                
                <div className="p-10 space-y-6 flex-grow flex flex-col justify-between">
                  <div className="space-y-4">
                    <div className="flex items-center gap-2 text-primary font-black text-[9px] uppercase tracking-[0.2em]">
                      <MapPin className="h-3.5 w-3.5" />
                      {hotel.ville || hotel.adresse.split(',')[0]}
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
    </div>
  );
};

export default HotelList;

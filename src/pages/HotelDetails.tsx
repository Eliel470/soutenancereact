import React, { useEffect, useState } from 'react';
import { useParams, Link, useSearchParams } from 'react-router-dom';
import { hotelService } from '../services/hotelService';
import { Hotel, Room } from '../types';
import { Star, MapPin, Check, Info, Users, ArrowLeft, Loader2, MessageSquare, ChevronLeft, ChevronRight, X, Bed, Navigation, MessagesSquare, Send } from 'lucide-react';
import { formatPrice, getImageUrl } from '../lib/utils';
import { motion, AnimatePresence } from 'motion/react';
import { useAuth } from '../contexts/AuthContext';
import { reservationService } from '../services/reservationService';
import { reviewService } from '../services/reviewService';
import { geminiService } from '../services/geminiService';
import { Review } from '../types';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';
import { loadStripe } from '@stripe/stripe-js';
import { Sparkles } from 'lucide-react';
import { Elements } from '@stripe/react-stripe-js';
import { CheckoutForm } from '../components/CheckoutForm';
import { FedaPayCheckout } from '../components/FedaPayCheckout';
import { paymentService } from '../services/paymentService';
import { Smartphone, CreditCard as CardIcon } from 'lucide-react';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { api } from '../services/api';
import { toast } from 'react-hot-toast';

// Fix for default marker icon in Leaflet
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});


const stripePromise = loadStripe((import.meta as any).env.VITE_STRIPE_PUBLISHABLE_KEY || '');

import { useTitle } from '../hooks/useTitle';

const HotelDetails: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  useTitle('Détails de l\'établissement');
  const [searchParams] = useSearchParams();
  const [hotel, setHotel] = useState<Hotel | null>(null);
  const [rooms, setRooms] = useState<Room[]>([]);
  const [loading, setLoading] = useState(true);
  const [roomsLoading, setRoomsLoading] = useState(false);
  const { user, profile } = useAuth();
  
  const [bookingRoom, setBookingRoom] = useState<Room | null>(null);
  const [startDate, setStartDate] = useState(searchParams.get('checkin') || '');
  const [endDate, setEndDate] = useState(searchParams.get('checkout') || '');
  const [isConfirming, setIsConfirming] = useState(false);
  const [bookingLoading, setBookingLoading] = useState(false);
  const [totalPrice, setTotalPrice] = useState(0);
  const [stayDays, setStayDays] = useState(0);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [reviewsLoading, setReviewsLoading] = useState(false);
  const [aiSummary, setAiSummary] = useState<string | null>(null);
  const [isAiSummaryLoading, setIsAiSummaryLoading] = useState(false);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [clientSecret, setClientSecret] = useState<string | null>(null);
  const [isPaying, setIsPaying] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<'card' | 'mobile' | null>(null);
  const [activeGalleryRoom, setActiveGalleryRoom] = useState<Room | null>(null);
  const [galleryImgIdx, setGalleryImgIdx] = useState(0);
  const [selectedRoomType, setSelectedRoomType] = useState('');

  // Messaging state
  const [isMessageModalOpen, setIsMessageModalOpen] = useState(false);
  const [guestMessage, setGuestMessage] = useState('');
  const [isMessagingLoading, setIsMessagingLoading] = useState(false);

  const imagesToDisplay = hotel ? [
    hotel.image,
    ...(hotel.images || [])
  ].filter(Boolean) as string[] : [];

  const handleSendMessage = async () => {
    if (!user) {
      toast.error("Veuillez vous connecter pour envoyer un message");
      return;
    }
    if (!hotel || !guestMessage.trim()) return;
    setIsMessagingLoading(true);
    try {
      await api.post('/manager/messages', {
        sender_id: user.id,
        receiver_id: hotel.gerant_id,
        hotel_id: hotel.id,
        content: guestMessage
      });
      toast.success("Message envoyé à l'hôtel !");
      setIsMessageModalOpen(false);
      setGuestMessage('');
    } catch (err: any) {
      toast.error(err.message || "Erreur lors de l'envoi du message");
    } finally {
      setIsMessagingLoading(false);
    }
  };

  const nextImage = () => {
    setCurrentImageIndex((prev) => (prev + 1) % imagesToDisplay.length);
  };

  const prevImage = () => {
    setCurrentImageIndex((prev) => (prev - 1 + imagesToDisplay.length) % imagesToDisplay.length);
  };

  const calculateStay = () => {
    if (!startDate || !endDate || !bookingRoom) return;
    const start = new Date(startDate);
    const end = new Date(endDate);
    const diff = end.getTime() - start.getTime();
    const days = Math.ceil(diff / (1000 * 60 * 60 * 24));
    
    if (days > 0) {
      setStayDays(days);
      setTotalPrice(bookingRoom.prix * days);
    } else {
      setStayDays(0);
      setTotalPrice(0);
    }
  };

  useEffect(() => {
    calculateStay();
  }, [startDate, endDate, bookingRoom]);

  const validateDates = () => {
    if (!startDate || !endDate) {
      alert("Veuillez choisir vos dates de séjour.");
      return false;
    }
    if (stayDays <= 0) {
      alert("La date de départ doit être après la date d'arrivée.");
      return false;
    }
    const today = new Date();
    today.setHours(0,0,0,0);
    if (new Date(startDate) < today) {
      alert("La date d'arrivée ne peut pas être dans le passé.");
      return false;
    }
    return true;
  };

  const handleInitialSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !hotel || !bookingRoom || !startDate || !endDate) return;
    if (validateDates()) {
      setIsConfirming(true);
    }
  };

  const handlePaymentSuccess = async (paymentIntentId: string, provider: string = 'stripe', extraData: any = {}) => {
    if (!user || !hotel || !bookingRoom) return;
    setBookingLoading(true);
    try {
      const reservationData = {
        user_id: user.id,
        hotel_id: hotel.id,
        chambre_id: bookingRoom.id,
        date_arrivee: startDate,
        date_depart: endDate,
        prix_total: totalPrice,
        nb_personnes: bookingRoom.capacite
      };

      await paymentService.confirmPayment(paymentIntentId, reservationData, provider, extraData);
      alert("Réservation confirmée avec succès !");
      setBookingRoom(null);
      setIsConfirming(false);
      setIsPaying(false);
      setPaymentMethod(null);
      setClientSecret(null);
    } catch (error) {
      console.error(error);
      alert("Erreur lors de la confirmation de la réservation.");
    } finally {
      setBookingLoading(false);
    }
  };

  useEffect(() => {
    const fetchHotelData = async () => {
      if (!id) return;
      try {
        const h = await hotelService.getHotelById(id);
        setHotel(h);
      } catch (error) {
        console.error("Error fetching hotel:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchHotelData();
  }, [id]);

  useEffect(() => {
    const fetchRoomsData = async () => {
      if (!id) return;
      setRoomsLoading(true);
      try {
        const roomsData = await hotelService.getRooms(id, { 
          checkin: startDate || undefined, 
          checkout: endDate || undefined 
        });
        setRooms(roomsData);
      } catch (error) {
        console.error("Error fetching rooms:", error);
      } finally {
        setRoomsLoading(false);
      }
    };
    fetchRoomsData();
  }, [id, startDate, endDate]);

  useEffect(() => {
    const fetchReviews = async () => {
      if (!id || !hotel) return;
      setReviewsLoading(true);
      try {
        const data = await reviewService.getHotelReviews(id);
        setReviews(data);
        
        // Generate AI summary if we have reviews
        if (data.length > 0) {
          setIsAiSummaryLoading(true);
          const summary = await geminiService.summarizeReviews(hotel.nom, data);
          setAiSummary(summary);
          setIsAiSummaryLoading(false);
        }
      } catch (err) {
        console.error(err);
      } finally {
        setReviewsLoading(false);
      }
    };
    if (hotel) fetchReviews();
  }, [id, hotel]);

  if (loading && !hotel) return <div className="p-20 text-center animate-pulse">Chargement des détails de l'établissement...</div>;
  if (!hotel && !loading) return <div className="p-20 text-center">Hôtel introuvable.</div>;

  const filteredRooms = selectedRoomType 
    ? rooms.filter(r => r.type === selectedRoomType)
    : rooms;

  const roomTypeCounts = rooms.reduce((acc, room) => {
    acc[room.type] = (acc[room.type] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  const uniqueRoomTypes = Object.keys(roomTypeCounts);

  return (
    <div className="max-w-7xl mx-auto px-4 py-12 space-y-12">
      <Link to="/hotels" className="inline-flex items-center gap-2 text-text-muted hover:text-primary transition-colors font-bold text-xs uppercase tracking-widest">
        <ArrowLeft className="h-4 w-4" /> Retour à l'exploration
      </Link>

      {/* Header */}
      <section className="grid md:grid-cols-2 gap-16 items-start">
        <div className="space-y-8 text-center md:text-left">
          <div className="space-y-4">
            <div className="flex flex-col md:flex-row items-center gap-3">
              <h1 className="text-4xl md:text-5xl font-black text-text-main tracking-tighter leading-tight">{hotel.nom}</h1>
              {hotel.avg_rating && (
                <div className="flex items-center gap-1.5 px-3 py-1.5 bg-amber-50 rounded-2xl border border-amber-100 text-amber-600 font-extrabold text-xs">
                  <Star className="h-4 w-4 fill-amber-500" />
                  {hotel.avg_rating.toFixed(1)}
                  <span className="text-[10px] text-amber-400 font-bold ml-1">({hotel.total_reviews})</span>
                </div>
              )}
            </div>
            <p className="flex flex-wrap items-center justify-center md:justify-start gap-4 text-text-muted text-sm font-medium">
              <span className="flex items-center gap-2">
                <MapPin className="h-4 w-4 text-primary" /> {hotel.adresse}
              </span>
              {hotel.latitude && hotel.longitude && (
                <button 
                  onClick={() => window.open(`https://www.google.com/maps/dir/?api=1&destination=${hotel.latitude},${hotel.longitude}`, '_blank')}
                  className="flex items-center gap-1 text-primary hover:underline font-bold text-xs"
                >
                  <Navigation className="h-3 w-3" /> GPS
                </button>
              )}
              <button 
                onClick={() => setIsMessageModalOpen(true)}
                className="flex items-center gap-2 px-3 py-1.5 bg-indigo-50 text-indigo-600 rounded-xl hover:bg-indigo-600 hover:text-white transition-all text-[10px] font-black uppercase tracking-widest border border-indigo-100"
              >
                <MessagesSquare className="h-3.5 w-3.5" /> Contacter
              </button>
            </p>
          </div>

          <p className="text-lg text-text-muted leading-relaxed font-medium border-l-4 md:border-l-4 border-primary/20 pl-6 text-left md:text-left">
            {hotel.description}
          </p>

          <div className="flex flex-wrap justify-center md:justify-start gap-4 pt-6">
            <button 
              onClick={() => {
                const el = document.getElementById('availability-checker');
                el?.scrollIntoView({ behavior: 'smooth' });
              }}
              className="px-8 py-4 bg-primary text-white rounded-2xl font-black text-[10px] uppercase tracking-widest hover:bg-indigo-700 transition-all shadow-xl shadow-primary/20 active:scale-95 flex items-center gap-2"
            >
              <Bed className="h-4 w-4" /> Réserver mon séjour
            </button>
            <a 
              href={`https://www.google.com/maps/dir/?api=1&destination=${hotel.latitude},${hotel.longitude}`}
              target="_blank"
              rel="noreferrer"
              className="px-8 py-4 bg-white border border-border-base text-text-main rounded-2xl font-black text-[10px] uppercase tracking-widest hover:border-primary hover:text-primary transition-all shadow-sm active:scale-95 flex items-center gap-2"
            >
              <Navigation className="h-4 w-4 text-primary" /> Voir l'itinéraire
            </a>
          </div>
        </div>

        <div className="relative rounded-card overflow-hidden border border-border-base shadow-2xl h-[500px] bg-gray-100 group">
          {imagesToDisplay.length > 0 ? (
            <>
              <AnimatePresence mode="wait">
                <motion.img 
                  key={currentImageIndex}
                  src={getImageUrl(imagesToDisplay[currentImageIndex], "https://picsum.photos/seed/hotelhero/1200/800")} 
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  className="w-full h-full object-cover"
                  alt={`${hotel.nom} - ${currentImageIndex + 1}`}
                  referrerPolicy="no-referrer"
                />
              </AnimatePresence>

              {imagesToDisplay.length > 1 && (
                <>
                  {/* Navigation Arrows */}
                  <div className="absolute inset-0 flex items-center justify-between p-4 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button 
                      onClick={prevImage}
                      className="p-3 bg-white/90 backdrop-blur-sm rounded-full text-text-main shadow-lg hover:bg-primary hover:text-white transition-all transform hover:scale-110"
                    >
                      <ChevronLeft className="h-6 w-6" />
                    </button>
                    <button 
                      onClick={nextImage}
                      className="p-3 bg-white/90 backdrop-blur-sm rounded-full text-text-main shadow-lg hover:bg-primary hover:text-white transition-all transform hover:scale-110"
                    >
                      <ChevronRight className="h-6 w-6" />
                    </button>
                  </div>

                  {/* Indicators */}
                  <div className="absolute bottom-6 left-1/2 -translate-x-1/2 flex gap-2">
                    {imagesToDisplay.map((_, i) => (
                      <button 
                        key={i}
                        onClick={() => setCurrentImageIndex(i)}
                        className={`h-1.5 transition-all rounded-full ${
                          i === currentImageIndex 
                            ? 'w-8 bg-primaryShadow/80' 
                            : 'w-2 bg-white/50 hover:bg-white/80'
                        }`}
                      />
                    ))}
                  </div>

                  {/* Counter Badge */}
                  <div className="absolute top-6 right-6 px-3 py-1 bg-black/50 backdrop-blur-sm text-white text-[10px] font-black uppercase tracking-widest rounded-full">
                    {currentImageIndex + 1} / {imagesToDisplay.length}
                  </div>
                </>
              )}
            </>
          ) : (
            <div className="w-full h-full flex items-center justify-center bg-gray-50">
              <Loader2 className="h-10 w-10 animate-spin text-primary/30" />
            </div>
          )}
        </div>
      </section>

      {/* Dates & Availability Header */}
      <section id="availability-checker" className="bg-white p-8 rounded-[2.5rem] border border-border-base shadow-sm space-y-8">
        <div className="flex flex-col md:flex-row justify-between items-center gap-8">
          <div className="space-y-1 text-center md:text-left">
            <h2 className="text-2xl font-black text-text-main tracking-tight">Vérifier la disponibilité</h2>
            <p className="text-sm text-text-muted font-medium">Choisissez vos dates pour voir les chambres libres.</p>
          </div>
          <div className="flex flex-col sm:flex-row items-center gap-4 bg-bg-base p-2 rounded-3xl w-full md:w-auto border border-border-base">
            <div className="flex flex-col px-6 py-2">
              <label className="text-[9px] font-black text-text-muted uppercase tracking-widest mb-1">Arrivée</label>
              <input 
                type="date" 
                className="bg-transparent font-bold text-sm outline-none cursor-pointer"
                value={startDate}
                min={new Date().toISOString().split('T')[0]}
                onChange={(e) => setStartDate(e.target.value)}
              />
            </div>
            <div className="hidden sm:block w-px h-10 bg-border-base" />
            <div className="flex flex-col px-6 py-2">
              <label className="text-[9px] font-black text-text-muted uppercase tracking-widest mb-1">Départ</label>
              <input 
                type="date" 
                className="bg-transparent font-bold text-sm outline-none cursor-pointer"
                value={endDate}
                min={startDate || new Date().toISOString().split('T')[0]}
                onChange={(e) => setEndDate(e.target.value)}
              />
            </div>
          </div>
        </div>
      </section>

      {/* Rooms Section */}
      <section className="space-y-10 pt-16 border-t border-border-base">
        <div className="flex flex-col md:flex-row justify-between items-end gap-6">
          <div className="space-y-1">
            <div className="text-[10px] font-black text-primary uppercase tracking-widest">Configuration</div>
            <h2 className="text-3xl font-black text-text-main tracking-tight">Hébergements</h2>
          </div>
          <div className="flex flex-col sm:flex-row items-center gap-4 w-full md:w-auto">
            <div className="flex items-center gap-2 bg-bg-base border border-border-base p-1.5 rounded-2xl overflow-x-auto scrollbar-hide w-full sm:w-auto">
              <button 
                onClick={() => setSelectedRoomType('')}
                className={`whitespace-nowrap px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${
                  selectedRoomType === '' ? 'bg-primary text-white shadow-lg' : 'text-text-muted hover:bg-white'
                }`}
              >
                Tous
              </button>
              {uniqueRoomTypes.map(type => (
                <button 
                  key={type}
                  onClick={() => setSelectedRoomType(type)}
                  className={`whitespace-nowrap px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${
                    selectedRoomType === type ? 'bg-primary text-white shadow-lg' : 'text-text-muted hover:bg-white'
                  }`}
                >
                  {type} ({roomTypeCounts[type]})
                </button>
              ))}
            </div>
            <div className="text-text-muted font-bold text-[10px] uppercase tracking-widest shrink-0">
              {filteredRooms.length} {startDate && endDate ? 'Suites disponibles' : 'Suites répertoriées'}
            </div>
          </div>
        </div>

        <div className="grid md:grid-cols-2 gap-10 relative">
          {roomsLoading && (
            <div className="absolute inset-0 bg-white/60 backdrop-blur-[2px] z-10 flex items-center justify-center rounded-[2.5rem]">
              <div className="bg-white p-6 rounded-full shadow-2xl flex items-center gap-3 border border-border-base">
                <Loader2 className="h-6 w-6 animate-spin text-primary" />
                <span className="text-xs font-black uppercase tracking-widest text-text-main">Mise à jour des prix...</span>
              </div>
            </div>
          )}
          {filteredRooms.length > 0 ? filteredRooms.map((room) => {
            const roomImages = [room.image, ...(room.images || [])].filter(Boolean) as string[];
            return (
              <div key={room.id} className="bg-white rounded-card p-6 border border-border-base flex flex-col sm:flex-row gap-8 hover:shadow-xl transition-all group">
                <div 
                  className="sm:w-1/3 h-56 rounded-2xl overflow-hidden shrink-0 border border-border-base relative cursor-pointer group/img"
                  onClick={() => {
                    setActiveGalleryRoom(room);
                    setGalleryImgIdx(0);
                  }}
                >
                  <img 
                    src={getImageUrl(room.image, '/hotel-placeholder.jpg')} 
                    className="w-full h-full object-cover transition-transform duration-700 group-hover/img:scale-110" 
                    alt={room.type} 
                    referrerPolicy="no-referrer" 
                  />
                  {roomImages.length > 1 && (
                    <div className="absolute bottom-3 right-3 bg-black/60 backdrop-blur-sm text-white text-[8px] font-black px-2 py-1 rounded-lg uppercase tracking-widest opacity-0 group-hover/img:opacity-100 transition-opacity">
                      +{roomImages.length - 1} photos
                    </div>
                  )}
                  <div className="absolute inset-0 bg-black/20 opacity-0 group-hover/img:opacity-100 transition-opacity flex items-center justify-center">
                    <span className="bg-white/90 text-text-main px-4 py-2 rounded-full text-[9px] font-black uppercase tracking-widest shadow-xl transform translate-y-4 group-hover/img:translate-y-0 transition-transform">Explorer</span>
                  </div>
                </div>
                <div className="flex-grow flex flex-col justify-between py-2">
                  <div className="space-y-4">
                    <div className="flex justify-between items-start">
                      <h3 className="text-xl font-black text-text-main uppercase tracking-tight">{room.type}</h3>
                      <div className="flex items-center gap-1.5 px-2 py-1 bg-bg-base rounded-lg text-text-muted text-[10px] font-bold uppercase">
                        <Users className="h-3 w-3" /> {room.capacite} Pers.
                      </div>
                    </div>
                    <p className="text-text-muted text-xs font-medium leading-relaxed line-clamp-3">
                      {room.description}
                    </p>
                  </div>
                  
                  <div className="flex items-center justify-between pt-6 border-t border-border-base/40">
                    <div className="flex flex-col">
                      <span className="text-2xl font-black text-primary leading-none">{formatPrice(room.prix)}</span>
                      <span className="text-[10px] text-text-muted font-black uppercase tracking-widest mt-1">Par nuitée</span>
                    </div>
                    {(!profile || profile.role === 'client') && (
                      <button 
                        onClick={() => {
                          if (!startDate || !endDate) {
                            alert("Veuillez d'abord sélectionner vos dates dans la section 'Vérifier la disponibilité' ci-dessus.");
                            document.getElementById('availability-checker')?.scrollIntoView({ behavior: 'smooth' });
                            return;
                          }
                          setBookingRoom(room);
                        }}
                        className="bg-primary text-white px-8 py-3 rounded-button text-xs font-black uppercase tracking-widest hover:bg-indigo-700 transition-all shadow-sm active:scale-95"
                      >
                        Réserver
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          }) : (
            <div className="md:col-span-2 py-20 text-center bg-gray-50 rounded-[2.5rem] border border-dashed border-border-base space-y-4">
               <Info className="h-10 w-10 text-text-muted/20 mx-auto" />
               <div className="space-y-1">
                 <p className="text-lg font-bold text-text-main">Aucune chambre disponible</p>
                 <p className="text-sm text-text-muted">Essayez d'autres dates ou modifiez vos filtres de recherche.</p>
               </div>
            </div>
          )}
        </div>
      </section>

      {/* Room Gallery Modal */}
      <AnimatePresence>
        {activeGalleryRoom && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-12">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setActiveGalleryRoom(null)}
              className="absolute inset-0 bg-black/95 backdrop-blur-xl"
            />
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="relative w-full max-w-6xl aspect-[16/10] bg-zinc-900 rounded-[3rem] overflow-hidden shadow-2xl flex flex-col sm:flex-row shadow-black"
            >
              {/* Main Image Area */}
              <div className="flex-grow relative bg-black group/gallery">
                {(() => {
                  const galleryImages = [activeGalleryRoom.image, ...(activeGalleryRoom.images || [])].filter(Boolean) as string[];
                  return (
                    <>
                      <AnimatePresence mode="wait">
                        <motion.img 
                          key={galleryImgIdx}
                          src={getImageUrl(galleryImages[galleryImgIdx])}
                          initial={{ opacity: 0, scale: 1.1 }}
                          animate={{ opacity: 1, scale: 1 }}
                          exit={{ opacity: 0, scale: 0.95 }}
                          className="w-full h-full object-contain"
                          alt={`${activeGalleryRoom.type} - photo ${galleryImgIdx + 1}`}
                        />
                      </AnimatePresence>

                      <button 
                        onClick={() => setActiveGalleryRoom(null)}
                        className="absolute top-8 right-8 p-3 bg-white/10 hover:bg-white/20 text-white rounded-full backdrop-blur-md transition-all border border-white/10"
                      >
                        <X className="h-6 w-6" />
                      </button>

                      {galleryImages.length > 1 && (
                        <div className="absolute inset-x-0 top-1/2 -translate-y-1/2 flex justify-between px-8 opacity-0 group-hover/gallery:opacity-100 transition-all">
                          <button 
                            onClick={(e) => {
                              e.stopPropagation();
                              setGalleryImgIdx(prev => (prev - 1 + galleryImages.length) % galleryImages.length);
                            }}
                            className="p-4 bg-white/10 hover:bg-white/20 text-white rounded-full backdrop-blur-md shadow-2xl transition-all"
                          >
                            <ChevronLeft className="h-8 w-8" />
                          </button>
                          <button 
                            onClick={(e) => {
                              e.stopPropagation();
                              setGalleryImgIdx(prev => (prev + 1) % galleryImages.length);
                            }}
                            className="p-4 bg-white/10 hover:bg-white/20 text-white rounded-full backdrop-blur-md shadow-2xl transition-all"
                          >
                            <ChevronRight className="h-8 w-8" />
                          </button>
                        </div>
                      )}

                      <div className="absolute bottom-8 left-1/2 -translate-x-1/2 flex items-center gap-2 px-4 py-2 bg-black/40 backdrop-blur-md rounded-full border border-white/10">
                        <span className="text-[10px] font-black text-white uppercase tracking-[0.2em]">{galleryImgIdx + 1} / {galleryImages.length}</span>
                      </div>
                    </>
                  );
                })()}
              </div>

              {/* Sidebar Info */}
              <div className="w-full sm:w-80 bg-zinc-900 border-l border-white/5 p-10 flex flex-col justify-between relative">
                <div className="space-y-8">
                  <div>
                    <h3 className="text-2xl font-black text-white tracking-tighter uppercase mb-2">{activeGalleryRoom.type}</h3>
                    <div className="w-12 h-1.5 bg-primary rounded-full" />
                  </div>
                  <div className="space-y-6">
                    <div className="flex items-center gap-4">
                      <div className="w-10 h-10 rounded-xl bg-white/5 flex items-center justify-center text-white/50">
                        <Users className="h-5 w-5" />
                      </div>
                      <div>
                        <p className="text-[9px] font-black text-zinc-500 uppercase tracking-widest">Capacité</p>
                        <p className="text-sm font-bold text-zinc-200">{activeGalleryRoom.capacite} Voyageurs</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-4">
                      <div className="w-10 h-10 rounded-xl bg-white/5 flex items-center justify-center text-white/50">
                        <Bed className="h-5 w-5" />
                      </div>
                      <div>
                        <p className="text-[9px] font-black text-zinc-500 uppercase tracking-widest">Équipements</p>
                        <p className="text-sm font-bold text-zinc-200 text-wrap leading-tight">{activeGalleryRoom.description?.split(',')[0]} & plus</p>
                      </div>
                    </div>
                  </div>
                  <p className="text-zinc-400 text-sm leading-relaxed font-medium italic">
                    "{activeGalleryRoom.description}"
                  </p>
                </div>

                <div className="pt-10 border-t border-white/5">
                  <div className="flex items-end justify-between mb-8">
                    <div>
                      <p className="text-[9px] font-black text-zinc-500 uppercase tracking-widest mb-1">Tarif unique</p>
                      <p className="text-3xl font-black text-primary">{formatPrice(activeGalleryRoom.prix)}</p>
                    </div>
                  </div>
                  <button 
                    onClick={() => {
                        if (!startDate || !endDate) {
                          alert("Veuillez d'abord sélectionner vos dates.");
                          setActiveGalleryRoom(null);
                          document.getElementById('availability-checker')?.scrollIntoView({ behavior: 'smooth' });
                          return;
                        }
                        setBookingRoom(activeGalleryRoom);
                        setActiveGalleryRoom(null);
                    }}
                    className="w-full bg-primary text-white py-4 rounded-xl text-xs font-black uppercase tracking-[0.2em] shadow-2xl shadow-primary/20 hover:bg-primary/80 transition-all transform active:scale-95"
                  >
                    Réserver cette suite
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Booking Modal */}
      {bookingRoom && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-text-main/80 backdrop-blur-md" onClick={() => { 
            setBookingRoom(null); 
            setIsConfirming(false); 
            setIsPaying(false);
            setPaymentMethod(null);
          }} />
          <motion.div 
            initial={{ y: 50, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            className="relative bg-white rounded-card p-10 max-w-lg w-full shadow-2xl space-y-8 max-h-[90vh] overflow-y-auto"
          >
            {!isConfirming ? (
              <>
                <div className="space-y-3">
                  <div className="text-[10px] font-black text-primary uppercase tracking-widest">Configuration de séjour</div>
                  <h3 className="text-3xl font-black text-text-main tracking-tight">Réserver {bookingRoom.type}</h3>
                  <p className="text-sm text-text-muted font-medium">Définissez vos dates de séjour pour {hotel.nom}.</p>
                </div>

                <form onSubmit={handleInitialSubmit} className="space-y-8">
                  <div className="grid grid-cols-2 gap-6">
                    <div className="space-y-2">
                      <label className="text-[10px] font-black text-text-muted uppercase tracking-widest">Date d'Arrivée</label>
                      <input 
                        type="date" 
                        required
                        value={startDate}
                        min={new Date().toISOString().split('T')[0]}
                        onChange={(e) => setStartDate(e.target.value)}
                        className="w-full p-4 bg-bg-base border border-border-base rounded-xl font-bold text-sm outline-none focus:ring-1 focus:ring-primary transition-all"
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-[10px] font-black text-text-muted uppercase tracking-widest">Date de Départ</label>
                      <input 
                        type="date" 
                        required
                        value={endDate}
                        min={startDate || new Date().toISOString().split('T')[0]}
                        onChange={(e) => setEndDate(e.target.value)}
                        className="w-full p-4 bg-bg-base border border-border-base rounded-xl font-bold text-sm outline-none focus:ring-1 focus:ring-primary transition-all"
                      />
                    </div>
                  </div>

                  {!user && (
                    <div className="p-6 bg-indigo-50 rounded-2xl text-primary flex flex-col gap-4 border border-indigo-100">
                      <div className="flex gap-3 items-center text-xs font-black uppercase tracking-tight">
                        <Info className="h-4 w-4 shrink-0" />
                        Authentification requise pour valider
                      </div>
                      <Link 
                        to="/login" 
                        state={{ from: `/hotels/${id}` }}
                        className="w-full bg-white text-primary text-center py-3 rounded-xl text-[10px] font-black uppercase tracking-[0.2em] border border-primary/20 hover:bg-primary hover:text-white transition-all shadow-sm"
                      >
                        S'authentifier
                      </Link>
                    </div>
                  )}

                  <div className="pt-8 flex flex-col sm:flex-row gap-4 items-center border-t border-border-base/60">
                    <button 
                      type="button"
                      onClick={() => setBookingRoom(null)}
                      className="flex-1 text-text-muted font-black text-xs uppercase tracking-widest hover:text-text-main transition-colors"
                    >
                      Annuler
                    </button>
                    <button 
                      type="submit"
                      disabled={!user || !startDate || !endDate}
                      className="flex-[2] bg-primary text-white py-4 px-8 rounded-button font-black text-xs uppercase tracking-widest hover:bg-indigo-700 disabled:opacity-50 transition-all shadow-xl shadow-indigo-900/10 active:scale-95"
                    >
                      Vérifier les détails
                    </button>
                  </div>
                </form>
              </>
            ) : (
              // SUMMARY VIEW
              <div className="space-y-8">
                <div className="space-y-3 text-center border-b border-border-base pb-8">
                  <div className="w-16 h-16 bg-emerald-50 text-emerald-500 rounded-full flex items-center justify-center mx-auto mb-4 border border-emerald-100">
                    <Check className="h-8 w-8" />
                  </div>
                  <h3 className="text-3xl font-black text-text-main tracking-tight">Valider mon séjour</h3>
                  <p className="text-xs text-text-muted font-black uppercase tracking-widest">Une dernière vérification avant confirmation</p>
                </div>

                <div className="bg-bg-base border border-border-base rounded-2xl overflow-hidden divide-y divide-border-base/50">
                  <div className="p-6 flex justify-between items-center">
                    <div>
                      <p className="text-[10px] font-black text-text-muted uppercase tracking-[0.2em] mb-1">Chambre</p>
                      <p className="font-black text-text-main uppercase">{bookingRoom.type}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-[10px] font-black text-text-muted uppercase tracking-[0.2em] mb-1">Hôtel</p>
                      <p className="font-bold text-text-main">{hotel.nom}</p>
                    </div>
                  </div>

                  <div className="p-6 grid grid-cols-2 gap-4">
                    <div>
                      <p className="text-[10px] font-black text-text-muted uppercase tracking-[0.2em] mb-1">Arrivée</p>
                      <p className="font-bold text-text-main">{new Date(startDate).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })}</p>
                    </div>
                    <div>
                      <p className="text-[10px] font-black text-text-muted uppercase tracking-[0.2em] mb-1">Départ</p>
                      <p className="font-bold text-text-main">{new Date(endDate).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })}</p>
                    </div>
                  </div>

                  <div className="p-6 bg-primary/5 flex justify-between items-center">
                    <div>
                      <p className="text-[10px] font-black text-primary uppercase tracking-[0.2em] mb-1">Durée : {stayDays} nuits</p>
                      <p className="text-2xl font-black text-primary">{formatPrice(totalPrice)}</p>
                    </div>
                  </div>
                </div>

                <div className="flex flex-col gap-4">
                  {isPaying ? (
                    paymentMethod === 'card' && clientSecret ? (
                      <Elements 
                        stripe={stripePromise} 
                        options={{ 
                          clientSecret,
                          appearance: { theme: 'stripe' }
                        }}
                      >
                        <CheckoutForm 
                          amount={totalPrice}
                          onSuccess={(id) => handlePaymentSuccess(id, 'stripe')}
                          onCancel={() => { setIsPaying(false); setPaymentMethod(null); }}
                        />
                      </Elements>
                    ) : paymentMethod === 'mobile' ? (
                      <FedaPayCheckout 
                        amount={totalPrice}
                        userDetails={{
                          nom: user?.nom || profile?.nom || '',
                          prenom: user?.prenom || profile?.prenom || '',
                          email: user?.email || profile?.email || '',
                          phone: profile?.phone || ''
                        }}
                        reservationData={{
                          user_id: user?.id,
                          chambre_id: bookingRoom?.id,
                          date_arrivee: startDate,
                          date_depart: endDate,
                          prix_total: totalPrice,
                          nb_personnes: 1
                        }}
                        onSuccess={(ref) => handlePaymentSuccess(ref, 'fedapay')}
                        onCancel={() => { setIsPaying(false); setPaymentMethod(null); }}
                      />
                    ) : (
                      <div className="space-y-4">
                        <div className="text-center mb-6">
                          <h4 className="text-sm font-black text-slate-800 uppercase tracking-widest mb-1">Choisir le mode de paiement</h4>
                          <p className="text-[10px] text-slate-500 font-bold">Sélectionnez votre préférence</p>
                        </div>
                        
                        <div className="grid grid-cols-1 gap-3">
                          <button
                            onClick={() => setPaymentMethod('mobile')}
                            disabled={bookingLoading}
                            className="flex items-center gap-4 p-5 bg-white border-2 border-border-base rounded-2xl hover:border-primary hover:bg-primary/5 transition-all group disabled:opacity-50"
                          >
                            <div className="p-3 bg-indigo-50 text-primary rounded-xl group-hover:bg-primary group-hover:text-white transition-colors">
                              {bookingLoading ? <Loader2 className="h-6 w-6 animate-spin" /> : <CardIcon className="h-6 w-6" />}
                            </div>
                            <div className="text-left">
                              <p className="font-black text-sm text-text-main uppercase tracking-tight">Carte Bancaire (FedaPay)</p>
                              <p className="text-[9px] text-text-muted font-bold uppercase">VISA, Mastercard via FedaPay</p>
                            </div>
                          </button>

                          <button
                            onClick={() => setPaymentMethod('mobile')}
                            className="flex items-center gap-4 p-5 bg-white border-2 border-border-base rounded-2xl hover:border-emerald-500 hover:bg-emerald-50 transition-all group"
                          >
                            <div className="p-3 bg-emerald-50 text-emerald-500 rounded-xl group-hover:bg-emerald-500 group-hover:text-white transition-colors">
                              <Smartphone className="h-6 w-6" />
                            </div>
                            <div className="text-left">
                              <p className="font-black text-sm text-text-main uppercase tracking-tight">Mobile Money</p>
                              <p className="text-[9px] text-text-muted font-bold uppercase">MTN, Moov, Orange, Celtiis</p>
                            </div>
                          </button>
                        </div>

                        <button 
                          onClick={() => setIsPaying(false)}
                          className="w-full text-text-muted py-2 font-black text-[10px] uppercase tracking-widest hover:text-text-main transition-colors"
                        >
                          Annuler
                        </button>
                      </div>
                    )
                  ) : (
                    <>
                      <button 
                        onClick={() => setIsPaying(true)}
                        disabled={bookingLoading}
                        className="w-full bg-primary text-white py-5 rounded-button font-black text-xs uppercase tracking-[0.2em] hover:bg-indigo-700 transition-all shadow-xl shadow-indigo-200 active:scale-[0.98] disabled:opacity-50 flex items-center justify-center gap-3"
                      >
                        {bookingLoading ? (
                          <>
                            <Loader2 className="h-5 w-5 animate-spin" /> Préparation...
                          </>
                        ) : 'Payer maintenant'}
                      </button>
                      <button 
                        onClick={() => setIsConfirming(false)}
                        className="w-full text-text-muted py-2 font-black text-[10px] uppercase tracking-widest hover:text-text-main transition-colors"
                      >
                        Corriger les informations
                      </button>
                    </>
                  )}
                </div>
              </div>
            )}
          </motion.div>
        </div>
      )}
      {/* Map Section */}
      {hotel.latitude && hotel.longitude && (
        <section className="space-y-6">
          <div className="flex justify-between items-end">
            <div className="space-y-1">
              <div className="text-[10px] font-black text-primary uppercase tracking-widest">Localisation précise</div>
              <h2 className="text-3xl font-black text-text-main tracking-tight">Emplacement sur la carte</h2>
            </div>
            <button 
              onClick={() => window.open(`https://www.google.com/maps/dir/?api=1&destination=${hotel.latitude},${hotel.longitude}`, '_blank')}
              className="px-6 py-3 bg-bg-base border border-border-base rounded-xl text-text-main font-bold text-xs hover:bg-bg-subtle transition-colors flex items-center gap-2"
            >
              <Navigation className="h-4 w-4 text-primary" />
              Itinéraire GPS
            </button>
          </div>
          <div className="h-[400px] rounded-[2.5rem] overflow-hidden border border-border-base relative z-0">
             <MapContainer center={[hotel.latitude, hotel.longitude]} zoom={15} style={{ height: '100%', width: '100%' }}>
                <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
                <Marker position={[hotel.latitude, hotel.longitude]}>
                  <Popup>
                    <div className="p-2">
                       <p className="font-bold">{hotel.nom}</p>
                       <p className="text-[10px] text-text-muted">{hotel.adresse}</p>
                    </div>
                  </Popup>
                </Marker>
             </MapContainer>
          </div>
        </section>
      )}

      {/* Reviews Section */}
      <section id="reviews" className="space-y-10 pt-16 border-t border-border-base">
        <div className="flex flex-col md:flex-row justify-between items-end gap-6">
          <div className="space-y-1">
            <div className="text-[10px] font-black text-amber-500 uppercase tracking-widest">Expériences clients</div>
            <h2 className="text-3xl font-black text-text-main tracking-tight">Avis & Commentaires</h2>
          </div>
          <div className="flex items-center gap-4 bg-amber-50 px-5 py-3 rounded-2xl border border-amber-100">
            <div className="flex items-center gap-1 text-amber-500">
              <Star className="h-5 w-5 fill-current" />
              <span className="text-xl font-black">
                {reviews.length > 0 
                  ? (reviews.reduce((acc, r) => acc + r.note, 0) / reviews.length).toFixed(1)
                  : 'N/A'}
              </span>
            </div>
            <div className="w-px h-6 bg-amber-200" />
            <span className="text-[10px] font-black text-amber-700 uppercase tracking-widest">{reviews.length} avis vérifiés</span>
          </div>
        </div>

        {/* AI Summary Box */}
        {(isAiSummaryLoading || aiSummary) && (
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="p-10 bg-gradient-to-br from-indigo-50 via-white to-primary/5 rounded-[3rem] border border-indigo-100 shadow-sm relative overflow-hidden group"
          >
            <div className="absolute top-0 right-0 p-8 opacity-20 group-hover:rotate-12 transition-transform duration-700">
              <Sparkles className="h-24 w-24 text-primary" />
            </div>
            <div className="relative space-y-6">
              <div className="flex items-center gap-3 px-4 py-2 bg-white/60 backdrop-blur-md rounded-full w-fit border border-indigo-100/50">
                <Sparkles className="h-4 w-4 text-primary animate-pulse" />
                <span className="text-[10px] font-black text-primary uppercase tracking-widest">Synthèse Intelligente par IA</span>
              </div>
              
              {isAiSummaryLoading ? (
                <div className="space-y-3">
                  <div className="h-4 bg-indigo-100 rounded-full animate-pulse w-3/4" />
                  <div className="h-4 bg-indigo-100 rounded-full animate-pulse w-1/2" />
                </div>
              ) : (
                <p className="text-xl font-bold text-slate-800 leading-relaxed italic pr-12">
                  "{aiSummary}"
                </p>
              )}
            </div>
          </motion.div>
        )}

        {reviewsLoading ? (
          <div className="flex justify-center p-12">
            <Loader2 className="h-8 w-8 animate-spin text-amber-500" />
          </div>
        ) : reviews.length === 0 ? (
          <div className="bg-white p-16 rounded-[2.5rem] border border-border-base text-center space-y-4">
            <MessageSquare className="h-10 w-10 text-text-muted/20 mx-auto" />
            <p className="text-text-muted font-medium italic">Aucun avis n'a encore été déposé pour cet établissement.</p>
          </div>
        ) : (
          <div className="grid md:grid-cols-2 gap-8">
            {reviews.map((rev) => (
              <div key={rev.id} className="bg-white p-8 rounded-[2rem] border border-border-base shadow-sm space-y-4 hover:shadow-md transition-shadow">
                <div className="flex justify-between items-start">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-primary/10 text-primary rounded-full flex items-center justify-center font-black text-xs uppercase">
                      {rev.nom?.substring(0, 1)}{rev.prenom?.substring(0, 1)}
                    </div>
                    <div>
                      <p className="font-bold text-text-main text-sm uppercase">{rev.prenom} {rev.nom}</p>
                      <p className="text-[10px] text-text-muted font-medium">le {format(new Date(rev.created_at), 'dd MMMM yyyy', { locale: fr })}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1">
                    {[...Array(5)].map((_, i) => (
                      <Star 
                        key={i} 
                        className={`h-3 w-3 ${i < rev.note ? 'fill-amber-400 text-amber-400' : 'text-gray-200'}`} 
                      />
                    ))}
                  </div>
                </div>
                <p className="text-text-muted text-sm leading-relaxed whitespace-pre-line italic font-medium">
                  "{rev.commentaire}"
                </p>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Message Modal */}
      <AnimatePresence>
        {isMessageModalOpen && (
          <div className="fixed inset-0 z-[110] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-text-main/60 backdrop-blur-sm"
              onClick={() => setIsMessageModalOpen(false)}
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative w-full max-w-lg bg-white rounded-[2.5rem] shadow-2xl overflow-hidden"
            >
              <div className="px-10 py-8 border-b border-border-base flex justify-between items-center bg-indigo-900 text-white">
                <div>
                  <h2 className="text-xl font-black uppercase tracking-tight">Contacter l'Hôtel</h2>
                  <p className="text-[10px] opacity-70 font-black uppercase tracking-widest">{hotel?.nom}</p>
                </div>
                <button onClick={() => setIsMessageModalOpen(false)} className="p-2 hover:bg-white/10 rounded-full transition-colors">
                  <X className="h-6 w-6" />
                </button>
              </div>
              
              <div className="p-10 space-y-6">
                <div className="p-6 bg-blue-50 rounded-2xl border border-blue-100 flex gap-4">
                  <div className="p-2.5 bg-blue-100 text-blue-600 rounded-xl h-fit">
                    <Info className="h-5 w-5" />
                  </div>
                  <p className="text-xs font-medium text-blue-800 leading-relaxed">
                    Posez vos questions sur les équipements, l'accès ou vos besoins spécifiques. L'assistant intelligent de l'hôtel peut vous répondre très rapidement.
                  </p>
                </div>

                <div className="space-y-4">
                  <label className="text-[10px] font-black text-text-muted uppercase tracking-widest px-2">Votre Message</label>
                  <textarea 
                    value={guestMessage}
                    onChange={(e) => setGuestMessage(e.target.value)}
                    placeholder="Ex: Bonjour, avez-vous un lit bébé disponible ? Est-il possible de faire un late check-out ?"
                    className="w-full h-40 bg-bg-base/50 border border-border-base rounded-[2rem] p-6 text-sm font-medium focus:ring-2 focus:ring-primary/10 outline-none transition-all resize-none"
                  />
                </div>

                <button 
                  onClick={handleSendMessage}
                  disabled={isMessagingLoading || !guestMessage.trim()}
                  className="w-full flex items-center justify-center gap-3 px-6 py-4 bg-primary text-white rounded-button font-black text-xs uppercase tracking-[0.2em] shadow-xl shadow-primary/20 hover:bg-primary/90 transition-all disabled:opacity-50"
                >
                  {isMessagingLoading ? <Loader2 className="h-5 w-5 animate-spin" /> : <Send className="h-5 w-5" />}
                  Envoyer mon message
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default HotelDetails;

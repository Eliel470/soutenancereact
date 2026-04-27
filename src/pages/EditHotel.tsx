import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useNavigate, useParams, Link } from 'react-router-dom';
import { MapContainer, TileLayer, Marker, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import { 
  Building2, 
  MapPin, 
  Info, 
  Save, 
  Loader2, 
  ChevronLeft,
  ImagePlus,
  X,
  Bed,
  Settings2
} from 'lucide-react';
import { motion } from 'motion/react';
import { hotelService } from '../services/hotelService';
import { Hotel } from '../types';
import { getImageUrl } from '../lib/utils';

const LocationMarker = ({ position, setPosition, onCityFound }: { position: L.LatLng | null, setPosition: (pos: L.LatLng) => void, onCityFound?: (city: string) => void }) => {
  const map = useMapEvents({
    click(e) {
      setPosition(e.latlng);
      map.flyTo(e.latlng, map.getZoom());
      if (onCityFound) {
        fetch(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${e.latlng.lat}&lon=${e.latlng.lng}`)
          .then(res => res.json())
          .then(data => {
            const city = data.address.city || data.address.town || data.address.village || data.address.suburb || '';
            if (city) onCityFound(city);
          })
          .catch(err => console.error("Error geocoding:", err));
      }
    },
  });

  const markerRef = React.useRef<L.Marker>(null);
  const eventHandlers = React.useMemo(
    () => ({
      dragend() {
        const marker = markerRef.current;
        if (marker != null) {
          const newPos = marker.getLatLng();
          setPosition(newPos);
          if (onCityFound) {
            fetch(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${newPos.lat}&lon=${newPos.lng}`)
              .then(res => res.json())
              .then(data => {
                const city = data.address.city || data.address.town || data.address.village || data.address.suburb || '';
                if (city) onCityFound(city);
              })
              .catch(err => console.error("Error geocoding:", err));
          }
        }
      },
    }),
    [setPosition, onCityFound],
  );

  return position === null ? null : (
    <Marker 
      draggable={true}
      eventHandlers={eventHandlers}
      position={position}
      ref={markerRef}
    ></Marker>
  );
};

const RecenterMap = ({ position }: { position: L.LatLng | null }) => {
  const map = useMapEvents({});
  useEffect(() => {
    if (position) {
      map.flyTo(position, map.getZoom());
    }
  }, [position, map]);
  return null;
};

const EditHotel: React.FC = () => {
  const { hotelId } = useParams<{ hotelId: string }>();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(true);
  const [geoLoading, setGeoLoading] = useState(false);

  useEffect(() => {
    if (user && user.role === 'gerant' && user.verification_status !== 'verified') {
      navigate('/gerant/dashboard');
    }
  }, [user, navigate]);

  const [formData, setFormData] = useState({
    nom: '',
    description: '',
    adresse: '',
    ville: '',
    stars: 3,
    fedapay_account_id: ''
  });
  const [imageFiles, setImageFiles] = useState<File[]>([]);
  const [previews, setPreviews] = useState<{url: string, file?: File}[]>([]);
  const [position, setPosition] = useState<L.LatLng | null>(null);

  useEffect(() => {
    const fetchHotel = async () => {
      if (!hotelId) return;
      try {
        const hotel = await hotelService.getHotelById(hotelId);
        if (hotel) {
          setFormData({
            nom: hotel.nom,
            description: hotel.description,
            adresse: hotel.adresse,
            ville: hotel.ville || '',
            stars: hotel.stars || 3,
            fedapay_account_id: hotel.fedapay_account_id || ''
          });
          
          const initialPreviews: {url: string}[] = [];
          if (hotel.image) initialPreviews.push({ url: hotel.image });
          if (hotel.images && Array.isArray(hotel.images)) {
            hotel.images.forEach(img => initialPreviews.push({ url: img }));
          }
          setPreviews(initialPreviews);
          
          setPosition(new L.LatLng(hotel.latitude, hotel.longitude));
        }
      } catch (err) {
        console.error(err);
      } finally {
        setFetching(false);
      }
    };
    fetchHotel();
  }, [hotelId]);

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []) as File[];
    if (files.length > 0) {
      if (previews.length + files.length > 5) {
        alert("Maximum 5 photos par établissement.");
        return;
      }

      files.forEach(file => {
        const reader = new FileReader();
        reader.onloadend = () => {
          setPreviews(prev => [...prev, { url: reader.result as string, file }]);
        };
        reader.readAsDataURL(file);
      });
    }
  };

  const removeImage = (index: number) => {
    setPreviews(prev => prev.filter((_, i) => i !== index));
  };

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !hotelId) return;
    setLoading(true);
    try {
      const data = new FormData();
      data.append('nom', formData.nom);
      data.append('description', formData.description);
      data.append('adresse', formData.adresse);
      data.append('ville', formData.ville || '');
      data.append('stars', String(formData.stars));
      data.append('fedapay_account_id', formData.fedapay_account_id);
      data.append('latitude', String(position?.lat || 6.365));
      data.append('longitude', String(position?.lng || 2.418));
      
      // Separate existing and new
      const newFiles = previews.filter(p => p.file).map(p => p.file!);
      const existing = previews.filter(p => !p.file).map(p => p.url);

      newFiles.forEach(file => {
        data.append('room_photos', file);
      });

      const existingMain = existing.length > 0 && previews[0].url === existing[0] ? existing[0] : null;
      data.append('existingMainImage', existingMain || '');
      
      const existingSecondaries = existing.filter(url => url !== existingMain);
      data.append('existingImages', JSON.stringify(existingSecondaries));

      await hotelService.updateHotel(hotelId, data);
      navigate('/gerant/dashboard');
    } catch (error) {
      console.error(error);
      alert("Erreur lors de la mise à jour de l'hôtel");
    } finally {
      setLoading(false);
    }
  };

  if (fetching) {
    return (
      <div className="flex items-center justify-center h-screen">
        <Loader2 className="h-10 w-10 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-4 py-12">
      <div className="space-y-8">
        <header className="space-y-4">
          <Link to="/gerant/dashboard" className="inline-flex items-center gap-2 text-text-muted hover:text-primary font-bold text-xs uppercase tracking-widest transition-colors">
            <ChevronLeft className="h-4 w-4" /> Retour Dashboard
          </Link>
          <div className="flex justify-between items-end">
            <div className="space-y-1">
              <h1 className="text-4xl font-black text-text-main tracking-tight">Modifier l'Etablissement</h1>
              <p className="text-text-muted font-medium">Mettez à jour les informations et la photo de votre hôtel.</p>
            </div>
          </div>
        </header>

        <form onSubmit={handleUpdate} className="grid lg:grid-cols-3 gap-10">
          <div className="lg:col-span-2 space-y-8">
            <section className="bg-white p-8 rounded-[40px] border border-border-base shadow-sm space-y-6">
              <div className="flex items-center gap-3 border-b border-border-base pb-6">
                <div className="p-3 bg-indigo-50 text-primary rounded-2xl">
                  <Info className="h-5 w-5" />
                </div>
                <h2 className="text-lg font-black text-text-main uppercase tracking-tight">Informations Générales</h2>
              </div>

              <div className="space-y-5">
                <div className="space-y-1.5">
                  <label className="text-[10px] font-black text-text-muted uppercase tracking-widest px-1">Nom de l'hôtel</label>
                  <input
                    type="text"
                    required
                    value={formData.nom}
                    onChange={(e) => setFormData({...formData, nom: e.target.value})}
                    className="w-full px-5 py-4 bg-bg-base border border-border-base rounded-2xl focus:ring-2 focus:ring-primary/20 text-sm font-bold"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-[10px] font-black text-text-muted uppercase tracking-widest px-1">Description</label>
                  <textarea
                    rows={6}
                    required
                    value={formData.description}
                    onChange={(e) => setFormData({...formData, description: e.target.value})}
                    className="w-full px-5 py-4 bg-bg-base border border-border-base rounded-2xl focus:ring-2 focus:ring-primary/20 text-sm font-medium leading-relaxed"
                  />
                </div>

                <div className="grid grid-cols-2 gap-6">
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-black text-text-muted uppercase tracking-widest px-1">Nombre d'étoiles</label>
                    <select
                      value={formData.stars}
                      onChange={(e) => setFormData({...formData, stars: parseInt(e.target.value)})}
                      className="w-full px-5 py-4 bg-bg-base border border-border-base rounded-2xl focus:ring-2 focus:ring-primary/20 text-sm font-bold appearance-none"
                    >
                      {[1, 2, 3, 4, 5].map(s => <option key={s} value={s}>{s} Etoiles</option>)}
                    </select>
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-black text-text-muted uppercase tracking-widest px-1">Adresse</label>
                    <input
                      type="text"
                      required
                      value={formData.adresse}
                      onChange={(e) => setFormData({...formData, adresse: e.target.value})}
                      className="w-full px-5 py-4 bg-bg-base border border-border-base rounded-2xl focus:ring-2 focus:ring-primary/20 text-sm font-bold"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-[10px] font-black text-text-muted uppercase tracking-widest px-1 flex items-center gap-2">
                    ID de Compte FedaPay 
                    <span className="text-[8px] bg-emerald-50 text-emerald-600 px-1.5 py-0.5 rounded uppercase tracking-tighter">Marketplace</span>
                  </label>
                  <input
                    type="text"
                    placeholder="Ex: 5642"
                    value={formData.fedapay_account_id}
                    onChange={(e) => setFormData({...formData, fedapay_account_id: e.target.value})}
                    className="w-full px-5 py-4 bg-bg-base border border-border-base rounded-2xl focus:ring-2 focus:ring-primary/20 text-sm font-bold"
                  />
                  <p className="text-[9px] text-text-muted font-medium px-1">Cet identifiant permet à FedaPay de vous verser les fonds directement sur votre compte lors du paiement client.</p>
                </div>
              </div>
            </section>

            <section className="bg-white p-8 rounded-[40px] border border-border-base shadow-sm space-y-6">
              <div className="flex items-center gap-3 border-b border-border-base pb-6">
                <div className="p-3 bg-emerald-50 text-emerald-600 rounded-2xl">
                  <MapPin className="h-5 w-5" />
                </div>
                <h2 className="text-lg font-black text-text-main uppercase tracking-tight">Emplacement sur la carte</h2>
              </div>
                <div className="flex justify-between items-center px-1 mb-2">
                  <span className="text-[10px] font-black text-text-muted uppercase tracking-widest">Cliquez sur la carte pour définir la position</span>
                  <button 
                    type="button"
                    disabled={geoLoading}
                    onClick={() => {
                      setGeoLoading(true);
                      if (navigator.geolocation) {
                        navigator.geolocation.getCurrentPosition(
                          (pos) => {
                            const newPos = new L.LatLng(pos.coords.latitude, pos.coords.longitude);
                            setPosition(newPos);
                            setFormData(prev => ({ ...prev, adresse: `Lat: ${pos.coords.latitude.toFixed(6)}, Lng: ${pos.coords.longitude.toFixed(6)}` }));
                            
                            // Reverse geocoding to find city
                            fetch(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${pos.coords.latitude}&lon=${pos.coords.longitude}`)
                              .then(res => res.json())
                              .then(data => {
                                const city = data.address.city || data.address.town || data.address.village || data.address.suburb || '';
                                if (city) setFormData(prev => ({ ...prev, ville: city }));
                              })
                              .catch(err => console.error("Error geocoding:", err));

                            setGeoLoading(false);
                          },
                          (err) => {
                            console.error(err);
                            alert("Impossible de récupérer votre position réelle. Vérifiez vos permissions.");
                            setGeoLoading(false);
                          },
                          { enableHighAccuracy: true, timeout: 5000, maximumAge: 0 }
                        );
                      } else {
                        setGeoLoading(false);
                      }
                    }}
                    className={`${geoLoading ? 'opacity-50 cursor-not-allowed' : 'hover:underline'} text-primary text-[9px] font-black uppercase tracking-wider`}
                  >
                    {geoLoading ? 'Localisation...' : 'Ma position'}
                  </button>
                </div>
                <div className="h-[300px] rounded-3xl overflow-hidden border border-border-base z-0">
                  <MapContainer center={[position?.lat || 6.365, position?.lng || 2.418]} zoom={14} style={{ height: '100%', width: '100%' }}>
                    <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
                    <LocationMarker 
                      position={position} 
                      setPosition={setPosition} 
                      onCityFound={(city) => setFormData(prev => ({ ...prev, ville: city }))}
                    />
                    <RecenterMap position={position} />
                  </MapContainer>
                </div>
            </section>
          </div>

          <div className="space-y-8">
            <section className="bg-white p-8 rounded-[40px] border border-border-base shadow-sm space-y-6">
              <div className="flex items-center gap-3 border-b border-border-base pb-6">
                <div className="p-3 bg-amber-50 text-amber-600 rounded-2xl">
                  <ImagePlus className="h-5 w-5" />
                </div>
                <h2 className="text-lg font-black text-text-main uppercase tracking-tight">Photos (Max 5)</h2>
              </div>
              
              <div className="space-y-4">
                <div className="grid grid-cols-1 gap-4">
                  {previews.map((preview, idx) => (
                    <div key={idx} className="relative aspect-video rounded-3xl overflow-hidden border border-border-base group">
                      <img src={getImageUrl(preview.url)} className="w-full h-full object-cover" alt={`Preview ${idx}`} />
                      <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                        <button 
                          type="button"
                          onClick={() => removeImage(idx)}
                          className="bg-red-500 text-white p-2 rounded-full hover:bg-red-600 transition-colors shadow-lg"
                        >
                          <X className="h-5 w-5" />
                        </button>
                      </div>
                      {idx === 0 && (
                        <div className="absolute top-4 left-4 bg-primary text-white text-[8px] font-black uppercase px-2 py-1 rounded-lg tracking-widest shadow-lg">
                          Photo Principale
                        </div>
                      )}
                    </div>
                  ))}
                  
                  {previews.length < 5 && (
                    <label className="aspect-video flex flex-col items-center justify-center border-2 border-dashed border-border-base rounded-3xl cursor-pointer hover:bg-bg-base transition-all group">
                      <div className="p-4 bg-bg-base rounded-2xl group-hover:scale-110 transition-transform">
                        <ImagePlus className="h-8 w-8 text-text-muted" />
                      </div>
                      <span className="mt-4 text-[10px] font-black text-text-muted uppercase tracking-widest">Ajouter une photo</span>
                      <input type="file" className="hidden" accept="image/*" multiple onChange={handleImageChange} />
                    </label>
                  )}
                </div>
                <p className="text-[10px] text-text-muted font-medium text-center">
                  La première photo sera utilisée comme couverture de votre établissement.
                </p>
              </div>
            </section>

            <section className="bg-white p-8 rounded-[40px] border border-border-base shadow-sm space-y-6">
              <div className="flex items-center gap-3 border-b border-border-base pb-6">
                <div className="p-3 bg-emerald-50 text-emerald-600 rounded-2xl">
                  <Bed className="h-5 w-5" />
                </div>
                <h2 className="text-lg font-black text-text-main uppercase tracking-tight">Chambres & Types</h2>
              </div>
              <p className="text-xs text-text-muted font-medium mb-4">Gérez les disponibilités, les tarifs et les types de chambres de cet établissement.</p>
              <Link 
                to={`/gerant/hotels/${hotelId}/rooms`}
                className="flex items-center justify-center gap-2 w-full py-4 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 rounded-2xl transition-all text-xs font-black uppercase tracking-widest border border-emerald-100"
              >
                <Settings2 className="h-4 w-4" /> Configurer les Chambres
              </Link>
            </section>

            <button
               type="submit"
               disabled={loading}
               className="w-full bg-primary text-white py-5 rounded-[2rem] font-black uppercase tracking-widest text-xs hover:bg-indigo-700 transition-all shadow-xl shadow-indigo-900/20 active:scale-95 flex items-center justify-center gap-3 mt-4"
            >
              {loading ? <Loader2 className="h-5 w-5 animate-spin" /> : <Save className="h-5 w-5" />}
              Enregistrer les modifications
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default EditHotel;

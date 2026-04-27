import React, { useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useNavigate } from 'react-router-dom';
import { MapContainer, TileLayer, Marker, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import { 
  Building2, 
  MapPin, 
  Info, 
  Plus, 
  Loader2, 
  ArrowRight,
  CheckCircle2,
  ListOrdered,
  ImagePlus,
  X
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { hotelService } from '../services/hotelService';

// Fix for default marker icon in Leaflet
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});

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
  React.useEffect(() => {
    if (position) {
      map.flyTo(position, map.getZoom());
    }
  }, [position, map]);
  return null;
};

const CreateHotel: React.FC = () => {
  const { user } = useAuth();
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [geoLoading, setGeoLoading] = useState(false);
  const navigate = useNavigate();

  React.useEffect(() => {
    if (user && user.role === 'gerant' && user.verification_status !== 'verified') {
      navigate('/gerant/dashboard');
    }
  }, [user, navigate]);

  const [formData, setFormData] = useState({
    nom: '',
    description: '',
    adresse: '',
    ville: '',
    fedapay_account_id: '',
  });
  const [imageFiles, setImageFiles] = useState<File[]>([]);
  const [previews, setPreviews] = useState<string[]>([]);

  const [position, setPosition] = useState<L.LatLng | null>(new L.LatLng(6.365, 2.418)); // Default Cotonou

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []) as File[];
    if (files.length > 0) {
      if (imageFiles.length + files.length > 5) {
        alert("Vous ne pouvez pas ajouter plus de 5 photos par établissement.");
        return;
      }

      const newFiles = [...imageFiles, ...files];
      setImageFiles(newFiles);

      files.forEach(file => {
        const reader = new FileReader();
        reader.onloadend = () => {
          setPreviews(prev => [...prev, reader.result as string]);
        };
        reader.readAsDataURL(file);
      });
    }
  };

  const removeImage = (index: number) => {
    const newFiles = [...imageFiles];
    newFiles.splice(index, 1);
    setImageFiles(newFiles);

    const newPreviews = [...previews];
    newPreviews.splice(index, 1);
    setPreviews(newPreviews);
  };

  const handleCreate = async () => {
    if (!user) return;
    setLoading(true);
    try {
      const data = new FormData();
      data.append('nom', formData.nom);
      data.append('description', formData.description);
      data.append('adresse', formData.adresse);
      data.append('ville', formData.ville || '');
      data.append('fedapay_account_id', formData.fedapay_account_id);
      data.append('gerant_id', user.id);
      data.append('latitude', String(position?.lat || 6.365));
      data.append('longitude', String(position?.lng || 2.418));
      
      // Add all images to "room_photos" field
      imageFiles.forEach(file => {
        data.append('room_photos', file);
      });

      await hotelService.createHotel(data);
      navigate('/gerant/dashboard');
    } catch (error: any) {
      console.error('Hotel Create Error:', error);
      const detail = error.message || "Erreur inconnue";
      alert(`Erreur lors de la création de l'hôtel: ${detail}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 py-16">
      <div className="space-y-12">
        <header className="text-center space-y-4">
          <div className="inline-flex items-center gap-2 px-3 py-1 bg-primary/10 text-primary rounded-full text-[10px] font-black uppercase tracking-widest">
            Configuration initiale
          </div>
          <h1 className="text-4xl font-black text-text-main tracking-tight">Créez votre premier hôtel</h1>
          <p className="text-text-muted max-w-lg mx-auto font-medium">
            Pour commencer en tant que gérant, vous devez enregistrer au moins un établissement sur la plateforme.
          </p>
        </header>

        {/* Steps Path */}
        <div className="flex items-center justify-center gap-4 max-w-sm mx-auto">
          {[1, 2].map((i) => (
            <div key={i} className="flex flex-1 items-center gap-2">
              <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs transition-colors ${
                step >= i ? 'bg-primary text-white' : 'bg-gray-200 text-text-muted'
              }`}>
                {i}
              </div>
              <div className={`h-1 flex-1 rounded-full transition-colors ${
                step > i ? 'bg-primary' : 'bg-gray-200'
              }`} />
            </div>
          ))}
          <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs ${
            step === 3 ? 'bg-primary text-white' : 'bg-gray-200 text-text-muted'
          }`}>
            3
          </div>
        </div>

        <div className="bg-white rounded-card border border-border-base shadow-2xl overflow-hidden relative min-h-[500px]">
          <AnimatePresence mode="wait">
            {step === 1 && (
              <motion.div 
                key="step1"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="p-10 space-y-8"
              >
                <div className="flex items-center gap-3 border-b border-border-base pb-6">
                  <div className="p-3 bg-indigo-50 text-primary rounded-xl">
                    <Info className="h-6 w-6" />
                  </div>
                  <h2 className="text-xl font-bold text-text-main">Détails généraux</h2>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-1.5 md:col-span-2">
                    <label className="text-[10px] font-black text-text-muted uppercase tracking-widest px-1">Nom de l'établissement</label>
                    <input
                      type="text"
                      value={formData.nom}
                      onChange={(e) => setFormData({...formData, nom: e.target.value})}
                      className="w-full px-4 py-3 bg-gray-50 border border-border-base rounded-button focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all text-sm font-bold"
                      placeholder="Ex: Bénin Royal Hôtel"
                    />
                  </div>

                  <div className="space-y-1.5 md:col-span-2">
                    <label className="text-[10px] font-black text-text-muted uppercase tracking-widest px-1">Description</label>
                    <textarea
                      rows={4}
                      value={formData.description}
                      onChange={(e) => setFormData({...formData, description: e.target.value})}
                      className="w-full px-4 py-3 bg-gray-50 border border-border-base rounded-button focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all text-sm font-medium"
                      placeholder="Décrivez votre hôtel, ses services et son ambiance..."
                    />
                  </div>

                  <div className="space-y-1.5 md:col-span-2">
                    <label className="text-[10px] font-black text-text-muted uppercase tracking-widest px-1 flex items-center gap-2">
                      ID de Compte FedaPay 
                      <span className="text-[8px] bg-emerald-50 text-emerald-600 px-1.5 py-0.5 rounded uppercase tracking-tighter">Optionnel</span>
                    </label>
                    <input
                      type="text"
                      placeholder="Ex: 5642"
                      value={formData.fedapay_account_id}
                      onChange={(e) => setFormData({...formData, fedapay_account_id: e.target.value})}
                      className="w-full px-4 py-3 bg-gray-50 border border-border-base rounded-button focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all text-sm font-bold"
                    />
                    <p className="text-[9px] text-text-muted font-medium px-1 italic">Nécessaire pour recevoir vos fonds directement via Marketplace.</p>
                  </div>

                  <div className="space-y-1.5 md:col-span-2">
                    <label className="text-[10px] font-black text-text-muted uppercase tracking-widest px-1">Photos de l'hôtel (Max 5)</label>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                      {previews.map((preview, idx) => (
                        <div key={idx} className="relative h-32 rounded-xl overflow-hidden group border border-border-base">
                          <img src={preview} alt={`Preview ${idx}`} className="w-full h-full object-cover" />
                          <button 
                            type="button"
                            onClick={() => removeImage(idx)}
                            className="absolute top-2 right-2 p-1.5 bg-red-500 text-white rounded-full opacity-0 group-hover:opacity-100 transition-opacity shadow-lg"
                          >
                            <X className="h-3 w-3" />
                          </button>
                          {idx === 0 && (
                            <div className="absolute bottom-0 left-0 right-0 bg-primary/80 text-white text-[8px] font-black uppercase py-1 text-center">
                              Image principale
                            </div>
                          )}
                        </div>
                      ))}
                      
                      {previews.length < 5 && (
                        <label className="flex flex-col items-center justify-center h-32 border-2 border-dashed border-border-base rounded-xl cursor-pointer hover:bg-gray-50 transition-colors">
                          <div className="flex flex-col items-center justify-center">
                            <Plus className="w-6 h-6 text-text-muted mb-1" />
                            <span className="text-[9px] text-text-muted font-bold uppercase">Ajouter</span>
                          </div>
                          <input type="file" className="hidden" accept="image/*" multiple onChange={handleImageChange} />
                        </label>
                      )}
                    </div>
                    {previews.length === 0 && (
                      <p className="text-[10px] text-red-500 font-bold mt-2 italic px-1">Au moins une photo est requise pour une meilleure visibilité.</p>
                    )}
                  </div>
                </div>

                <div className="flex justify-end pt-6">
                  <button
                    disabled={!formData.nom || !formData.description}
                    onClick={() => setStep(2)}
                    className="flex items-center gap-2 px-10 py-4 bg-primary text-white rounded-button font-black uppercase tracking-widest text-xs hover:bg-indigo-700 transition-all shadow-lg active:scale-95 disabled:opacity-50"
                  >
                    Suivant <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              </motion.div>
            )}

            {step === 2 && (
              <motion.div 
                key="step2"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="p-10 space-y-8"
              >
                <div className="flex items-center gap-3 border-b border-border-base pb-6">
                  <div className="p-3 bg-indigo-50 text-primary rounded-xl">
                    <MapPin className="h-6 w-6" />
                  </div>
                  <h2 className="text-xl font-bold text-text-main">Localisation exacte</h2>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-black text-text-muted uppercase tracking-widest px-1">Adresse physique</label>
                    <input
                      type="text"
                      value={formData.adresse}
                      onChange={(e) => setFormData({...formData, adresse: e.target.value})}
                      className="w-full px-4 py-3 bg-gray-50 border border-border-base rounded-button focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all text-sm font-bold"
                      placeholder="Ex: Rue du Commerce, Ganhi"
                    />
                  </div>
                </div>

                <div className="space-y-3">
                  <label className="text-[10px] font-black text-text-muted uppercase tracking-widest px-1 flex justify-between items-center">
                    <span>Cliquez sur la carte pour définir la position</span>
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
                      {geoLoading ? 'Localisation...' : 'Utiliser ma position'}
                    </button>
                    {position && <span className="text-primary italic font-bold">Position définie ✓</span>}
                  </label>
                  <div className="h-[300px] rounded-xl overflow-hidden border border-border-base z-0">
                    <MapContainer center={[6.365, 2.418]} zoom={13} style={{ height: '100%', width: '100%' }}>
                      <TileLayer
                        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                      />
                      <LocationMarker 
                        position={position} 
                        setPosition={setPosition} 
                        onCityFound={(city) => setFormData(prev => ({ ...prev, ville: city }))}
                      />
                      <RecenterMap position={position} />
                    </MapContainer>
                  </div>
                </div>

                <div className="flex justify-between pt-6">
                  <button
                    onClick={() => setStep(1)}
                    className="px-6 py-4 text-text-muted font-bold text-xs uppercase tracking-widest hover:text-text-main transition-colors"
                  >
                    Retour
                  </button>
                  <button
                    disabled={!formData.adresse || !position}
                    onClick={handleCreate}
                    className="flex items-center gap-2 px-10 py-4 bg-primary text-white rounded-button font-black uppercase tracking-widest text-xs hover:bg-indigo-700 transition-all shadow-lg active:scale-95 disabled:opacity-50"
                  >
                    {loading ? <Loader2 className="h-5 w-5 animate-spin" /> : <CheckCircle2 className="h-5 w-5" />}
                    Finaliser & Publier
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
};

export default CreateHotel;

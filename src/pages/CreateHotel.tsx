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

const LocationMarker = ({ position, setPosition }: { position: L.LatLng | null, setPosition: (pos: L.LatLng) => void }) => {
  useMapEvents({
    click(e) {
      setPosition(e.latlng);
    },
  });

  return position === null ? null : (
    <Marker position={position}></Marker>
  );
};

const CreateHotel: React.FC = () => {
  const { user } = useAuth();
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    nom: '',
    description: '',
    adresse: '',
  });
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);

  const [position, setPosition] = useState<L.LatLng | null>(new L.LatLng(6.365, 2.418)); // Default Cotonou

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setImageFile(file);
      const reader = new FileReader();
      reader.onloadend = () => setImagePreview(reader.result as string);
      reader.readAsDataURL(file);
    }
  };

  const handleCreate = async () => {
    if (!user) return;
    setLoading(true);
    try {
      const data = new FormData();
      data.append('nom', formData.nom);
      data.append('description', formData.description);
      data.append('adresse', formData.adresse);
      data.append('gerant_id', user.id);
      data.append('latitude', String(position?.lat || 6.365));
      data.append('longitude', String(position?.lng || 2.418));
      if (imageFile) {
        data.append('image', imageFile);
      }

      await hotelService.createHotel(data);
      navigate('/gerant/dashboard');
    } catch (error) {
      console.error(error);
      alert("Erreur lors de la création de l'hôtel");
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
                    <label className="text-[10px] font-black text-text-muted uppercase tracking-widest px-1">Photo de l'hôtel</label>
                    <div className="relative">
                      {!imagePreview ? (
                        <label className="flex flex-col items-center justify-center w-full h-48 border-2 border-dashed border-border-base rounded-xl cursor-pointer hover:bg-gray-50 transition-colors">
                          <div className="flex flex-col items-center justify-center pt-5 pb-6">
                            <ImagePlus className="w-10 h-10 text-text-muted mb-3" />
                            <p className="text-sm text-text-muted font-bold">Cliquez pour ajouter une photo</p>
                            <p className="text-xs text-text-muted">PNG, JPG ou WEBP (Max 5MB)</p>
                          </div>
                          <input type="file" className="hidden" accept="image/*" onChange={handleImageChange} />
                        </label>
                      ) : (
                        <div className="relative h-48 rounded-xl overflow-hidden group">
                          <img src={imagePreview} alt="Preview" className="w-full h-full object-cover" />
                          <button 
                            onClick={() => { setImageFile(null); setImagePreview(null); }}
                            className="absolute top-2 right-2 p-2 bg-red-500 text-white rounded-full opacity-0 group-hover:opacity-100 transition-opacity"
                          >
                            <X className="h-4 w-4" />
                          </button>
                        </div>
                      )}
                    </div>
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
                  <label className="text-[10px] font-black text-text-muted uppercase tracking-widest px-1 flex justify-between">
                    <span>Cliquez sur la carte pour définir la position</span>
                    {position && <span className="text-primary italic font-bold">Position définie ✓</span>}
                  </label>
                  <div className="h-[300px] rounded-xl overflow-hidden border border-border-base z-0">
                    <MapContainer center={[6.365, 2.418]} zoom={13} style={{ height: '100%', width: '100%' }}>
                      <TileLayer
                        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                      />
                      <LocationMarker position={position} setPosition={setPosition} />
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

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
  X
} from 'lucide-react';
import { motion } from 'motion/react';
import { hotelService } from '../services/hotelService';
import { Hotel } from '../types';
import { getImageUrl } from '../lib/utils';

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

const EditHotel: React.FC = () => {
  const { hotelId } = useParams<{ hotelId: string }>();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(true);

  const [formData, setFormData] = useState({
    nom: '',
    description: '',
    adresse: '',
    stars: 3
  });
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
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
            stars: hotel.stars || 3
          });
          setImagePreview(hotel.image ? getImageUrl(hotel.image) : null);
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
    const file = e.target.files?.[0];
    if (file) {
      setImageFile(file);
      const reader = new FileReader();
      reader.onloadend = () => setImagePreview(reader.result as string);
      reader.readAsDataURL(file);
    }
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
      data.append('stars', String(formData.stars));
      data.append('latitude', String(position?.lat || 6.365));
      data.append('longitude', String(position?.lng || 2.418));
      
      if (imageFile) {
        data.append('image', imageFile);
      }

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
              </div>
            </section>

            <section className="bg-white p-8 rounded-[40px] border border-border-base shadow-sm space-y-6">
              <div className="flex items-center gap-3 border-b border-border-base pb-6">
                <div className="p-3 bg-emerald-50 text-emerald-600 rounded-2xl">
                  <MapPin className="h-5 w-5" />
                </div>
                <h2 className="text-lg font-black text-text-main uppercase tracking-tight">Emplacement sur la carte</h2>
              </div>
              <div className="h-[300px] rounded-3xl overflow-hidden border border-border-base z-0">
                <MapContainer center={[position?.lat || 6.365, position?.lng || 2.418]} zoom={14} style={{ height: '100%', width: '100%' }}>
                  <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
                  <LocationMarker position={position} setPosition={setPosition} />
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
                <h2 className="text-lg font-black text-text-main uppercase tracking-tight">Image Principale</h2>
              </div>
              
              <div className="space-y-4">
                <div className="relative aspect-video rounded-3xl overflow-hidden border-2 border-dashed border-border-base group">
                  {imagePreview ? (
                    <>
                      <img src={imagePreview} className="w-full h-full object-cover" alt="Preview" />
                      <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                         <label className="cursor-pointer bg-white text-text-main px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest">
                           Changer l'image
                           <input type="file" className="hidden" accept="image/*" onChange={handleImageChange} />
                         </label>
                      </div>
                    </>
                  ) : (
                    <label className="absolute inset-0 flex flex-col items-center justify-center cursor-pointer hover:bg-gray-50 transition-colors">
                      <ImagePlus className="h-8 w-8 text-text-muted mb-2" />
                      <span className="text-[10px] font-black text-text-muted uppercase tracking-widest">Ajouter une photo</span>
                      <input type="file" className="hidden" accept="image/*" onChange={handleImageChange} />
                    </label>
                  )}
                </div>
                <p className="text-[10px] text-text-muted font-medium text-center">
                  Utilisez une photo de haute qualité pour attirer plus de clients.
                </p>
              </div>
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

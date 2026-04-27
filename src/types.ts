export type UserRole = 'admin' | 'gerant' | 'client';

export interface UserProfile {
  id: string;
  nom: string;
  prenom: string;
  email: string;
  role: UserRole;
  phone?: string;
  ifu?: string;
  verification_status?: 'pending' | 'verified' | 'rejected';
  kyc_doc?: string;
  kyc_doc_recto?: string;
  kyc_doc_verso?: string;
  created_at?: any;
}

export interface Hotel {
  id: string;
  nom: string;
  adresse: string;
  ville?: string;
  latitude: number;
  longitude: number;
  description: string;
  gerant_id: string;
  created_at?: any;
  stars?: number;
  images?: string[];
  starting_price?: number;
  image?: string;
  avg_rating?: number | null;
  total_reviews?: number;
  total_rooms?: number;
  gerant_nom?: string;
  gerant_prenom?: string;
  gerant_phone?: string;
  fedapay_account_id?: string;
}

export interface Room {
  id: string;
  hotel_id: string;
  numero: string;
  type: string;
  prix: number;
  capacite: number;
  statut: 'libre' | 'occupée' | 'maintenance';
  description: string;
  image?: string;
  images?: string[];
}

export interface Reservation {
  id: string;
  user_id: string;
  chambre_id: string;
  hotel_id: string;
  date_arrivee: string;
  date_depart: string;
  statut: 'en_attente' | 'confirmee' | 'annulee' | 'en_cours' | 'terminee';
  demande_speciale?: string;
  hotel_nom?: string;
  chambre_type?: string;
  chambre_prix?: number;
  prix_total?: number;
  client_nom?: string;
  client_prenom?: string;
}

export interface AmenityOption {
  id: string;
  name: string;
  price: number;
  description: string;
}

export interface Review {
  id: string;
  reservation_id: string;
  user_id: string;
  hotel_id: string;
  nom?: string;
  prenom?: string;
  note: number;
  commentaire: string;
  reponse_gerant?: string;
  visible?: number;
  created_at: any;
}

export interface Payment {
  id: string;
  reservation_id: string;
  montant: number;
  methode: 'cash' | 'mobile_money' | 'carte';
  statut: 'en_attente' | 'paye' | 'echoue' | 'rembourse';
  transaction_id?: string;
  provider?: string;
  created_at: string;
  client_nom?: string;
  client_prenom?: string;
  hotel_nom?: string;
  date_arrivee?: string;
  date_depart?: string;
}

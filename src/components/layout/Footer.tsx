import React from 'react';
import { Link } from 'react-router-dom';
import { 
  Hotel, 
  Facebook, 
  Twitter, 
  Instagram, 
  Linkedin, 
  MapPin, 
  Phone, 
  Mail,
  ChevronRight,
  Heart
} from 'lucide-react';

export const Footer: React.FC = () => {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="bg-white border-t border-border-base pt-16 pb-8 overflow-hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-12 mb-16">
          {/* Brand Section */}
          <div className="space-y-6">
            <Link to="/" className="flex items-center gap-2 group">
              <div className="bg-primary p-2 rounded-lg transition-transform group-hover:scale-110">
                <Hotel className="h-6 w-6 text-white" />
              </div>
              <span className="text-xl font-extrabold text-text-main tracking-tight uppercase">
                HôteEase
              </span>
            </Link>
            <p className="text-text-muted text-sm leading-relaxed font-medium">
              Simplifiez vos réservations d'hôtels au Bénin et profitez d'un séjour inoubliable avec des établissements vérifiés et de qualité.
            </p>
            <div className="flex items-center gap-4">
              <a href="#" className="w-10 h-10 flex items-center justify-center bg-gray-50 rounded-full text-text-muted hover:bg-primary hover:text-white transition-all transform hover:-translate-y-1">
                <Facebook className="h-5 w-5" />
              </a>
              <a href="#" className="w-10 h-10 flex items-center justify-center bg-gray-50 rounded-full text-text-muted hover:bg-primary hover:text-white transition-all transform hover:-translate-y-1">
                <Twitter className="h-5 w-5" />
              </a>
              <a href="#" className="w-10 h-10 flex items-center justify-center bg-gray-50 rounded-full text-text-muted hover:bg-primary hover:text-white transition-all transform hover:-translate-y-1">
                <Instagram className="h-5 w-5" />
              </a>
              <a href="#" className="w-10 h-10 flex items-center justify-center bg-gray-50 rounded-full text-text-muted hover:bg-primary hover:text-white transition-all transform hover:-translate-y-1">
                <Linkedin className="h-5 w-5" />
              </a>
            </div>
          </div>

          {/* Quick Links */}
          <div>
            <h4 className="text-[10px] font-black text-text-main uppercase tracking-widest mb-6 relative">
               Navigation
               <span className="absolute -bottom-2 left-0 w-8 h-1 bg-primary rounded-full"></span>
            </h4>
            <ul className="space-y-4">
              <li>
                <Link to="/hotels" className="text-text-muted hover:text-primary text-sm font-bold flex items-center gap-2 transition-all group">
                  <ChevronRight className="h-4 w-4 opacity-0 -ml-4 group-hover:opacity-100 group-hover:ml-0 transition-all" />
                  Parcourir les hôtels
                </Link>
              </li>
              <li>
                <Link to="/register?role=gerant" className="text-text-muted hover:text-primary text-sm font-bold flex items-center gap-2 transition-all group">
                  <ChevronRight className="h-4 w-4 opacity-0 -ml-4 group-hover:opacity-100 group-hover:ml-0 transition-all" />
                  Devenir Gérant
                </Link>
              </li>
              <li>
                <Link to="/login" className="text-text-muted hover:text-primary text-sm font-bold flex items-center gap-2 transition-all group">
                  <ChevronRight className="h-4 w-4 opacity-0 -ml-4 group-hover:opacity-100 group-hover:ml-0 transition-all" />
                  Se connecter
                </Link>
              </li>
              <li>
                <Link to="/register" className="text-text-muted hover:text-primary text-sm font-bold flex items-center gap-2 transition-all group">
                  <ChevronRight className="h-4 w-4 opacity-0 -ml-4 group-hover:opacity-100 group-hover:ml-0 transition-all" />
                  S'inscrire
                </Link>
              </li>
            </ul>
          </div>

          {/* Useful Info */}
          <div>
            <h4 className="text-[10px] font-black text-text-main uppercase tracking-widest mb-6 relative">
               Informations utiles
               <span className="absolute -bottom-2 left-0 w-8 h-1 bg-primary rounded-full"></span>
            </h4>
            <ul className="space-y-4">
              <li>
                <a href="#" className="text-text-muted hover:text-primary text-sm font-bold flex items-center gap-2 transition-all group">
                  <ChevronRight className="h-4 w-4 opacity-0 -ml-4 group-hover:opacity-100 group-hover:ml-0 transition-all" />
                  Conditions générales
                </a>
              </li>
              <li>
                <a href="#" className="text-text-muted hover:text-primary text-sm font-bold flex items-center gap-2 transition-all group">
                  <ChevronRight className="h-4 w-4 opacity-0 -ml-4 group-hover:opacity-100 group-hover:ml-0 transition-all" />
                  Politique de confidentialité
                </a>
              </li>
              <li>
                <a href="#" className="text-text-muted hover:text-primary text-sm font-bold flex items-center gap-2 transition-all group">
                  <ChevronRight className="h-4 w-4 opacity-0 -ml-4 group-hover:opacity-100 group-hover:ml-0 transition-all" />
                  Aide & Support
                </a>
              </li>
              <li>
                <a href="#" className="text-text-muted hover:text-primary text-sm font-bold flex items-center gap-2 transition-all group">
                  <ChevronRight className="h-4 w-4 opacity-0 -ml-4 group-hover:opacity-100 group-hover:ml-0 transition-all" />
                  FAQ
                </a>
              </li>
            </ul>
          </div>

          {/* Contact */}
          <div>
            <h4 className="text-[10px] font-black text-text-main uppercase tracking-widest mb-6 relative">
               Nous contacter
               <span className="absolute -bottom-2 left-0 w-8 h-1 bg-primary rounded-full"></span>
            </h4>
            <ul className="space-y-4">
              <li className="flex items-start gap-3">
                <div className="bg-primary/5 p-2 rounded-lg text-primary mt-1">
                  <MapPin className="h-4 w-4" />
                </div>
                <span className="text-text-muted text-sm font-medium">
                  Cotonou, Bénin<br />Avenue Pape Jean Paul II
                </span>
              </li>
              <li className="flex items-center gap-3">
                <div className="bg-primary/5 p-2 rounded-lg text-primary">
                  <Phone className="h-4 w-4" />
                </div>
                <span className="text-text-muted text-sm font-medium">
                  +229 01 00 00 00
                </span>
              </li>
              <li className="flex items-center gap-3">
                <div className="bg-primary/5 p-2 rounded-lg text-primary">
                  <Mail className="h-4 w-4" />
                </div>
                <span className="text-text-muted text-sm font-medium">
                  contact@hotease.com
                </span>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="pt-8 border-t border-border-base flex flex-col md:flex-row justify-between items-center gap-4">
          <p className="text-[10px] font-black text-text-muted uppercase tracking-widest text-center md:text-left">
            &copy; {currentYear} HôteEase Booking. Tous droits réservés.
          </p>
          <div className="flex items-center gap-2 text-[10px] font-black text-text-muted uppercase tracking-widest">
            Fait avec <Heart className="h-3 w-3 text-red-500 fill-current animate-pulse" /> par Bradley DOSSOU
          </div>
          <div className="flex items-center gap-6 text-[10px] font-black text-text-muted uppercase tracking-widest">
             <span>Soutenance Licence SIL</span>
             <span>EPAC - UAC</span>
          </div>
        </div>
      </div>
    </footer>
  );
};

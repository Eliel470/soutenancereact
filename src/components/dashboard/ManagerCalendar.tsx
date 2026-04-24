import React, { useState } from 'react';
import { format, startOfMonth, endOfMonth, eachDayOfInterval, isSameDay, isToday, addMonths, subMonths } from 'date-fns';
import { fr } from 'date-fns/locale';
import { ChevronLeft, ChevronRight, Calendar as CalendarIcon, Clock, User } from 'lucide-react';
import { Reservation } from '../../types';

interface ManagerCalendarProps {
  reservations: Reservation[];
}

const ManagerCalendar: React.FC<ManagerCalendarProps> = ({ reservations }) => {
  const [currentMonth, setCurrentMonth] = useState(new Date());

  const days = eachDayOfInterval({
    start: startOfMonth(currentMonth),
    end: endOfMonth(currentMonth),
  });

  const nextMonth = () => setCurrentMonth(addMonths(currentMonth, 1));
  const prevMonth = () => setCurrentMonth(subMonths(currentMonth, 1));

  const getReservationsForDay = (day: Date) => {
    return reservations.filter(res => {
      const start = new Date(res.date_arrivee);
      const end = new Date(res.date_depart);
      return day >= start && day <= end;
    });
  };

  return (
    <div className="bg-white rounded-[2.5rem] border border-border-base p-8 shadow-sm">
      <div className="flex flex-col sm:flex-row justify-between items-center mb-8 gap-4">
        <div className="flex items-center gap-3">
          <div className="bg-primary/10 p-2 rounded-xl text-primary">
            <CalendarIcon className="h-5 w-5" />
          </div>
          <div>
            <h3 className="text-lg font-black text-text-main capitalize">{format(currentMonth, 'MMMM yyyy', { locale: fr })}</h3>
            <p className="text-[10px] text-text-muted font-bold uppercase tracking-widest">Vue mensuelle des occupations</p>
          </div>
        </div>
        
        <div className="flex items-center gap-2 bg-gray-50 p-1.5 rounded-2xl border border-border-base">
          <button onClick={prevMonth} className="p-2 hover:bg-white hover:text-primary rounded-xl transition-all"><ChevronLeft className="h-4 w-4" /></button>
          <button onClick={() => setCurrentMonth(new Date())} className="px-4 py-1.5 text-[10px] font-black uppercase tracking-widest text-text-muted hover:text-text-main hover:bg-white rounded-xl transition-all">Aujourd'hui</button>
          <button onClick={nextMonth} className="p-2 hover:bg-white hover:text-primary rounded-xl transition-all"><ChevronRight className="h-4 w-4" /></button>
        </div>
      </div>

      <div className="grid grid-cols-7 mb-4">
        {['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'].map(day => (
          <div key={day} className="text-center text-[10px] font-black text-text-muted uppercase tracking-[0.2em]">{day}</div>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-px bg-gray-100 border border-gray-100 rounded-3xl overflow-hidden">
        {/* Placeholder for days of previous month to align Monday */}
        {Array.from({ length: (days[0].getDay() + 6) % 7 }).map((_, i) => (
          <div key={`prev-${i}`} className="h-24 sm:h-32 bg-gray-50/50" />
        ))}

        {days.map(day => {
          const dayReservations = getReservationsForDay(day);
          const isTodayDay = isToday(day);

          return (
            <div key={day.toString()} className={`h-24 sm:h-32 bg-white p-2 relative group transition-colors hover:bg-gray-50/50 ${isTodayDay ? 'ring-2 ring-primary/20 ring-inset' : ''}`}>
              <span className={`text-[10px] font-black ${isTodayDay ? 'bg-primary text-white w-6 h-6 flex items-center justify-center rounded-full' : 'text-text-muted'}`}>
                {format(day, 'd')}
              </span>
              
              <div className="mt-2 space-y-1 overflow-y-auto max-h-[80%]">
                {dayReservations.slice(0, 3).map(res => (
                  <div key={res.id} className={`px-1.5 py-0.5 rounded-md text-[8px] font-bold truncate ${
                    res.statut === 'confirmee' ? 'bg-emerald-50 text-emerald-700 border border-emerald-100' : 
                    res.statut === 'annulee' ? 'bg-red-50 text-red-700 border border-red-100' : 
                    'bg-amber-50 text-amber-700 border border-amber-100'
                  }`}>
                    {res.client_prenom} - {res.chambre_type}
                  </div>
                ))}
                {dayReservations.length > 3 && (
                  <div className="text-[8px] text-text-muted text-center font-bold">+{dayReservations.length - 3} autres</div>
                )}
              </div>

              {/* Tooltip on hover */}
              {dayReservations.length > 0 && (
                <div className="hidden group-hover:block absolute z-10 bottom-full left-1/2 -translate-x-1/2 mb-2 w-48 bg-white border border-border-base rounded-2xl shadow-2xl p-4 animate-in fade-in slide-in-from-bottom-2">
                   <div className="flex items-center gap-2 mb-2 pb-2 border-b">
                     <Clock className="h-3 w-3 text-primary" />
                     <span className="text-[10px] font-black uppercase text-text-main">{format(day, 'dd MMMM', { locale: fr })}</span>
                   </div>
                   <div className="space-y-3">
                     {dayReservations.map(res => (
                       <div key={res.id} className="space-y-1">
                          <div className="flex items-center gap-2">
                             <User className="h-3 w-3 text-text-muted" />
                             <span className="text-[9px] font-bold text-text-main">{res.client_prenom} {res.client_nom}</span>
                          </div>
                          <p className="text-[8px] text-text-muted bg-gray-50 px-2 py-1 rounded-lg border border-gray-100 uppercase font-bold">{res.hotel_nom}</p>
                       </div>
                     ))}
                   </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
      
      <div className="mt-8 flex flex-wrap gap-6 justify-center">
        {[
          { label: 'Confirmée', color: 'bg-emerald-500' },
          { label: 'En attente', color: 'bg-amber-500' },
          { label: 'Annulée', color: 'bg-red-500' }
        ].map(item => (
          <div key={item.label} className="flex items-center gap-2">
            <span className={`w-2 h-2 rounded-full ${item.color}`} />
            <span className="text-[10px] font-black text-text-muted uppercase tracking-widest">{item.label}</span>
          </div>
        ))}
      </div>
    </div>
  );
};

export default ManagerCalendar;

import React, { useEffect, useState } from 'react';
import { statsService } from '../../services/statsService';
import { motion } from 'motion/react';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer, 
  PieChart, 
  Pie, 
  Cell,
  LineChart,
  Line,
  AreaChart,
  Area
} from 'recharts';
import { Loader2, TrendingUp, Users, Hotel, PieChart as PieIcon, Activity } from 'lucide-react';
import { formatPrice } from '../../lib/utils';

interface AdvancedStatsProps {
  managerId: string;
}

const COLORS = ['#4f46e5', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6'];

const AdvancedStats: React.FC<AdvancedStatsProps> = ({ managerId }) => {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchAnalytics = async () => {
      try {
        const analytics = await statsService.getAdvancedAnalytics(managerId);
        setData(analytics);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchAnalytics();
  }, [managerId]);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-20 bg-white rounded-3xl border border-border-base border-dashed">
        <Loader2 className="h-8 w-8 animate-spin text-primary mb-4" />
        <p className="text-xs font-black text-text-muted uppercase tracking-widest">Calcul des analyses en cours...</p>
      </div>
    );
  }

  if (!data) return null;

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
        {/* Revenue Trend */}
        <div className="bg-white p-6 rounded-3xl border border-border-base shadow-sm space-y-6">
          <div className="flex justify-between items-start">
            <div>
              <h3 className="text-sm font-black text-text-main uppercase tracking-tight">Revenu Mensuel</h3>
              <p className="text-[10px] text-text-muted font-medium italic">Performance des 6 derniers mois</p>
            </div>
            <div className="p-2 bg-indigo-50 text-indigo-600 rounded-xl">
              <TrendingUp className="h-4 w-4" />
            </div>
          </div>
          
          <div className="h-48">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={[...data.revenueHistory].reverse()}>
                <defs>
                  <linearGradient id="colorRev" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#4f46e5" stopOpacity={0.1}/>
                    <stop offset="95%" stopColor="#4f46e5" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis 
                  dataKey="month" 
                  axisLine={false} 
                  tickLine={false} 
                  tick={{ fontSize: 10, fontWeight: 700, fill: '#64748b' }}
                />
                <Tooltip 
                  contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)', fontSize: '10px' }}
                  formatter={(value: any) => [formatPrice(value), 'Revenu']}
                />
                <Area type="monotone" dataKey="revenue" stroke="#4f46e5" strokeWidth={3} fillOpacity={1} fill="url(#colorRev)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Occupancy Rate */}
        <div className="bg-white p-6 rounded-3xl border border-border-base shadow-sm space-y-6">
          <div className="flex justify-between items-start">
            <div>
              <h3 className="text-sm font-black text-text-main uppercase tracking-tight">Taux d'Occupation</h3>
              <p className="text-[10px] text-text-muted font-medium italic">Occupation actuelle par hôtel</p>
            </div>
            <div className="p-2 bg-emerald-50 text-emerald-600 rounded-xl">
              <Activity className="h-4 w-4" />
            </div>
          </div>

          <div className="space-y-4">
            {data.occupancy.map((hotel: any, i: number) => {
              const rate = hotel.total_rooms > 0 ? Math.round((hotel.occupied_rooms / hotel.total_rooms) * 100) : 0;
              return (
                <div key={i} className="space-y-2">
                  <div className="flex justify-between text-[10px] font-black uppercase tracking-widest">
                    <span className="text-text-main truncate pr-4">{hotel.nom}</span>
                    <span className="text-emerald-600">{rate}%</span>
                  </div>
                  <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                    <motion.div 
                      initial={{ width: 0 }}
                      animate={{ width: `${rate}%` }}
                      transition={{ duration: 1, delay: i * 0.1 }}
                      className="h-full bg-emerald-500 rounded-full"
                    />
                  </div>
                  <p className="text-[8px] text-text-muted font-bold tracking-tight">
                    {hotel.occupied_rooms} chambres occupées sur {hotel.total_rooms}
                  </p>
                </div>
              );
            })}
            {data.occupancy.length === 0 && (
              <p className="text-xs text-text-muted italic text-center py-10">Aucun hôtel actif.</p>
            )}
          </div>
        </div>

        {/* Room Types Distribution */}
        <div className="bg-white p-6 rounded-3xl border border-border-base shadow-sm space-y-6">
          <div className="flex justify-between items-start">
            <div>
              <h3 className="text-sm font-black text-text-main uppercase tracking-tight">Populaire</h3>
              <p className="text-[10px] text-text-muted font-medium italic">Répartition par type de chambre</p>
            </div>
            <div className="p-2 bg-amber-50 text-amber-600 rounded-xl">
              <PieIcon className="h-4 w-4" />
            </div>
          </div>

          <div className="h-48 flex items-center justify-center">
            {data.topTypes.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={data.topTypes}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={80}
                    paddingAngle={5}
                    dataKey="count"
                  >
                    {data.topTypes.map((entry: any, index: number) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip 
                    contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)', fontSize: '10px' }}
                  />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <p className="text-xs text-text-muted italic">Pas de données.</p>
            )}
          </div>
          
          <div className="flex flex-wrap gap-3 justify-center">
            {data.topTypes.map((type: any, i: number) => (
              <div key={i} className="flex items-center gap-1.5">
                <div className="w-2 h-2 rounded-full" style={{ backgroundColor: COLORS[i % COLORS.length] }} />
                <span className="text-[8px] font-black uppercase tracking-tighter text-text-muted">{type.type}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdvancedStats;

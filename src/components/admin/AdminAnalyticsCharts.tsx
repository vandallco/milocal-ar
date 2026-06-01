
"use client";

import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer, 
  Cell,
  PieChart,
  Pie
} from 'recharts';
import { CHART_COLORS_ADMIN, LABEL_CLASS } from '@/lib/design-tokens';

interface AdminAnalyticsChartsProps {
  geoStats: { name: string; count: number }[];
  marketOverview: { name: string; value: number }[];
}

const COLORS = CHART_COLORS_ADMIN;

export default function AdminAnalyticsCharts({ geoStats, marketOverview }: AdminAnalyticsChartsProps) {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
      
      {/* Gráfico de Barras: Provincias */}
      <div className="bg-white border border-slate-100 rounded-modal p-8 shadow-sm flex flex-col h-[450px]">
        <div className="mb-8">
           <h3 className={`${LABEL_CLASS} text-slate-400 flex items-center gap-2`}>
             <span className="w-2 h-2 rounded-full bg-[#7CB9E8]"></span>
             Vistas por Provincia
           </h3>
        </div>
        <div className="flex-1 w-full h-[300px]">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={geoStats}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
              <XAxis 
                dataKey="name" 
                axisLine={false} 
                tickLine={false} 
                tick={{ fontSize: 10, fontWeight: 700, fill: '#64748b' }} 
                dy={10}
              />
              <YAxis hide />
              <Tooltip 
                cursor={{ fill: '#f8fafc' }}
                contentStyle={{ 
                  borderRadius: '16px', 
                  border: 'none', 
                  boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)',
                  fontWeight: 'bold',
                  fontSize: '12px'
                }}
              />
              <Bar dataKey="count" radius={[10, 10, 0, 0]}>
                {geoStats.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Gráfico de Torta: Composición del Mercado */}
      <div className="bg-white border border-slate-100 rounded-modal p-8 shadow-sm flex flex-col h-[450px]">
        <div className="mb-8">
           <h3 className={`${LABEL_CLASS} text-slate-400 flex items-center gap-2`}>
             <span className="w-2 h-2 rounded-full bg-[#FF5C39]"></span>
             Distribución de Actividad
           </h3>
        </div>
        <div className="flex-1 w-full h-[300px]">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={marketOverview}
                cx="50%"
                cy="50%"
                innerRadius={60}
                outerRadius={80}
                paddingAngle={5}
                dataKey="value"
                label={({ name, percent }) => `${name} ${((percent || 0) * 100).toFixed(0)}%`}
              >
                {marketOverview.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip 
                contentStyle={{ 
                  borderRadius: '16px', 
                  border: 'none', 
                  boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)',
                  fontWeight: 'bold',
                  fontSize: '12px'
                }}
              />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </div>

    </div>
  );
}


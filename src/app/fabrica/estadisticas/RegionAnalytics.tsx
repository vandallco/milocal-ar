"use client";

import React from 'react';
import { motion } from 'framer-motion';
import { Map, MapPin, Globe, TrendingUp } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

interface RegionAnalyticsProps {
  data: {
    provinces: { 
      name: string, 
      totalAmount: number, 
      ordersCount: number,
      views: number,
      inquiries: number,
      purchases: number 
    }[];
    cities: { 
      name: string, 
      totalAmount: number, 
      ordersCount: number 
    }[];
  };
}


export default function RegionAnalytics({ data }: RegionAnalyticsProps) {
  const maxAmount = Math.max(...data.provinces.map(p => p.totalAmount), 1);

  return (
    <div className="space-y-8">
      {/* TABLA PRINCIPAL POR PROVINCIA */}
      <Card className="border-none shadow-2xl shadow-slate-200/50 rounded-[2.5rem] overflow-hidden">
        <CardHeader className="p-10 bg-slate-50 border-b border-slate-100">
           <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
              <div>
                <CardTitle className="text-2xl font-black tracking-tighter flex items-center gap-3 uppercase italic">
                  <Globe className="text-[#7CB9E8]" /> Desglose Geográfico por <span className="text-[#7CB9E8]">Provincia</span>
                </CardTitle>
                <CardDescription className="text-slate-400 font-bold uppercase text-[10px] tracking-widest mt-1">
                  {"Métricas de Embudo de Ventas (Views -> Inquiries -> Sales)"}
                </CardDescription>

              </div>
              <div className="flex gap-2">
                 <Badge className="bg-[#F0F7FF] text-[#7CB9E8] border-[#7CB9E8]/20 font-black px-4 py-2 rounded-xl text-[9px] uppercase tracking-widest">
                   {data.provinces.length} Provincias Activas
                 </Badge>
              </div>
           </div>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse">
              <thead>
                <tr className="bg-slate-50/50 border-b border-slate-100">
                  <th className="px-10 py-6 text-left text-[10px] font-black text-slate-400 uppercase tracking-widest">Provincia</th>
                  <th className="px-6 py-6 text-center text-[10px] font-black text-slate-400 uppercase tracking-widest">Vistas</th>
                  <th className="px-6 py-6 text-center text-[10px] font-black text-slate-400 uppercase tracking-widest">Consultas</th>
                  <th className="px-6 py-6 text-center text-[10px] font-black text-slate-400 uppercase tracking-widest">Compras</th>
                  <th className="px-6 py-6 text-center text-[10px] font-black text-slate-400 uppercase tracking-widest">Conversión</th>
                  <th className="px-10 py-6 text-right text-[10px] font-black text-slate-400 uppercase tracking-widest">Total Facturado</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {data.provinces.length > 0 ? data.provinces.map((prov, i) => (
                  <tr key={i} className="hover:bg-slate-50/80 transition-colors group">
                    <td className="px-10 py-6">
                      <div className="flex items-center gap-4">
                         <div className="w-8 h-8 rounded-xl bg-white border border-slate-100 flex items-center justify-center font-black text-slate-400 text-[10px] shadow-sm">
                            {i + 1}
                         </div>
                         <p className="font-black text-slate-900 uppercase tracking-tight text-sm">{prov.name}</p>
                      </div>
                    </td>
                    <td className="px-6 py-6 text-center font-bold text-slate-600 text-sm">{prov.views.toLocaleString()}</td>
                    <td className="px-6 py-6 text-center font-bold text-[#7CB9E8] text-sm">{prov.inquiries.toLocaleString()}</td>
                    <td className="px-6 py-6 text-center">
                       <Badge className="bg-[#F0F7FF] text-[#7CB9E8] border border-[#7CB9E8]/20 font-black rounded-lg text-[10px]">
                         {prov.purchases.toLocaleString()}
                       </Badge>
                    </td>
                    <td className="px-6 py-6 text-center">
                       <p className="text-xs font-black text-slate-900">
                         {prov.views > 0 ? ((prov.purchases / prov.views) * 100).toFixed(1) : 0}%
                       </p>
                    </td>
                    <td className="px-10 py-6 text-right">
                       <p className="font-black text-slate-900 text-sm">${prov.totalAmount.toLocaleString()}</p>
                       <div className="mt-2 h-1.5 w-32 bg-slate-100 rounded-full overflow-hidden ml-auto">
                          <motion.div 
                            initial={{ width: 0 }}
                            animate={{ width: `${(prov.totalAmount / maxAmount) * 100}%` }}
                            className="h-full bg-gradient-to-r from-[#7CB9E8] to-[#00275B]"
                          />
                       </div>
                    </td>
                  </tr>
                )) : (
                  <tr>
                    <td colSpan={6} className="py-20 text-center text-slate-300 font-bold italic uppercase tracking-widest text-xs">
                      No hay datos regionales disponibles para mostrar
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {/* CIUDADES TOP */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
         <Card className="lg:col-span-1 border-none shadow-xl shadow-slate-200/50 rounded-[2.5rem] bg-[#7CB9E8] text-white overflow-hidden relative">
            <div className="absolute -right-10 -bottom-10 opacity-10">
               <MapPin size={200} />
            </div>
            <CardHeader className="p-8 pb-0">
               <CardTitle className="text-xl font-black tracking-tight uppercase italic">Top Ciudades</CardTitle>
               <CardDescription className="text-white/70 font-bold uppercase text-[9px] tracking-widest">
                 Mercados de mayor penetración
               </CardDescription>
            </CardHeader>
            <CardContent className="p-8 space-y-4">
               {data.cities.slice(0, 5).map((city, i) => (
                 <div key={i} className="flex items-center justify-between p-4 rounded-3xl bg-white/10 border border-white/10">
                    <div className="flex items-center gap-3">
                       <span className="text-xs font-black text-white/50">#{i+1}</span>
                       <p className="font-black uppercase text-xs truncate max-w-[100px]">{city.name}</p>
                    </div>
                    <p className="font-black text-sm">${city.totalAmount.toLocaleString()}</p>
                 </div>
               ))}
            </CardContent>
         </Card>

         <Card className="lg:col-span-2 border-none shadow-2xl shadow-slate-200/50 rounded-[2.5rem] overflow-hidden">
            <CardHeader className="p-8">
               <CardTitle className="text-xl font-black tracking-tight flex items-center gap-3 uppercase italic">
                 <TrendingUp className="text-[#7CB9E8]" /> Resumen de <span className="text-[#7CB9E8]">Inversión</span>
               </CardTitle>
            </CardHeader>
            <CardContent className="px-8 pb-10">
               <div className="h-48 flex items-end gap-4">
                  {data.provinces.slice(0, 8).map((p, i) => (
                    <div key={i} className="flex-1 flex flex-col items-center gap-3 group relative">
                       <div className="absolute -top-10 bg-slate-900 text-white text-[8px] font-black px-2 py-1 rounded opacity-0 group-hover:opacity-100 transition-opacity">
                          ${(p.totalAmount / 1000).toFixed(0)}k
                       </div>
                       <motion.div 
                         initial={{ height: 0 }}
                         animate={{ height: `${(p.totalAmount / maxAmount) * 100}%` }}
                         className="w-full bg-slate-100 rounded-t-xl group-hover:bg-[#7CB9E8] transition-colors"
                       />
                       <span className="text-[8px] font-black text-slate-400 uppercase truncate w-full text-center">{p.name.substring(0, 3)}</span>
                    </div>
                  ))}
               </div>
            </CardContent>
         </Card>
      </div>
    </div>
  );
}



"use client";

import React from 'react';
import { motion } from 'framer-motion';
import Link from 'next/link';
import { 
  Factory, 
  Package, 
  ShoppingCart, 
  TrendingUp, 
  Clock, 
  CheckCircle2, 
  AlertCircle,
  ArrowRight,
  Globe
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import ProvinceWarningBanner from '@/components/shared/ProvinceWarningBanner';

// Componente de Card de Estadísticas con diseño premium
const StatCard = ({ title, value, icon: Icon, color, description, delay }: any) => (
  <motion.div
    initial={{ opacity: 0, y: 20 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ delay }}
  >
    <Card className="overflow-hidden border-none shadow-xl shadow-slate-200/50 group hover:scale-[1.02] transition-all duration-300">
      <div className={`absolute top-0 left-0 w-1 h-full bg-gradient-to-b ${color}`} />
      <CardContent className="p-6">
        <div className="flex justify-between items-start">
          <div className="space-y-1">
            <p className="text-xs font-black text-slate-400 uppercase tracking-widest">{title}</p>
            <h3 className="text-3xl font-black text-slate-900 tracking-tight">{value}</h3>
          </div>
          <div className={`p-3 rounded-2xl bg-gradient-to-br ${color} text-white shadow-lg group-hover:rotate-12 transition-transform duration-500`}>
            <Icon size={24} strokeWidth={2.5} />
          </div>
        </div>
        {description && (
          <p className="mt-4 text-[10px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1">
            <Clock size={12} /> {description}
          </p>
        )}
      </CardContent>
    </Card>
  </motion.div>
);

interface FabricaDashboardViewProps {
  stats: {
    profile: any;
    pendingOrders: number;
    activeProvinces: number;
    monthlySales: number;
    activeProducts: number;
  };
  userName: string;
}

export default function FabricaDashboardView({ stats, userName }: FabricaDashboardViewProps) {
  return (
    <>
      {stats.profile?.province && !stats.profile.province.active && (
        <ProvinceWarningBanner provinceName={stats.profile.province.name} />
      )}
      <div className="space-y-10 pb-36 md:pb-20 p-4 md:p-0">
      {/* HEADER DINÁMICO */}
      <section className="relative">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 relative z-10">
          <div>
            <motion.h2 
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              className="text-2xl md:text-3xl lg:text-4xl font-black text-slate-900 tracking-tighter italic"
            >
              Panel de <span className="text-[#7CB9E8]">Ventas y Catálogo</span>
            </motion.h2>
            <motion.p 
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.1 }}
              className="text-slate-500 font-bold mt-1"
            >
              Bienvenido, {userName}. Gestioná tus pedidos y productos publicados.
            </motion.p>
          </div>
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="flex gap-3"
          >
            <div className="bg-white px-5 py-3 rounded-2xl shadow-sm border border-slate-100 flex items-center gap-3">
              <div className="w-3 h-3 rounded-full bg-[#7CB9E8] animate-pulse shadow-[0_0_10px_rgba(124,185,232,0.5)]" />
              <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">Sistema Operativo</span>
            </div>
          </motion.div>
        </div>
      </section>

      {/* STATS GRID */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard 
          title="Pedidos Recientes" 
          value={stats.pendingOrders} 
          icon={ShoppingCart} 
          color="from-[#7CB9E8] to-[#00275B]"
          description="Órdenes pendientes de confirmación"
          delay={0.1}
        />
        <StatCard 
          title="Provincias Activas" 
          value={stats.activeProvinces} 
          icon={Globe} 
          color="from-[#7CB9E8] to-[#00275B]"
          description="Regiones con cobertura real"
          delay={0.2}
        />
        <StatCard 
          title="Ventas del Mes" 
          value={`$${stats.monthlySales.toLocaleString('es-AR', { minimumFractionDigits: 2 })}`} 
          icon={TrendingUp} 
          color="from-[#7CB9E8] to-[#FF5C39]"
          description="Volumen facturado (GMV)"
          delay={0.3}
        />
        <StatCard 
          title="Catálogo Maestro" 
          value={stats.activeProducts} 
          icon={Package} 
          color="from-slate-700 to-slate-900"
          description="Productos ofertados"
          delay={0.4}
        />
      </div>

      {/* ACCIONES RÁPIDAS Y ALERTAS */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Acciones Rápidas */}
        <Card className="lg:col-span-2 border-none shadow-2xl shadow-slate-200/50 rounded-3xl overflow-hidden bg-white">
          <CardHeader className="bg-slate-50/50 border-b border-slate-100 p-8">
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-xl font-black text-slate-900 tracking-tight">Gestión Directa</CardTitle>
                <CardDescription className="text-slate-500 font-bold">Acciones rápidas para tu catálogo</CardDescription>
              </div>
              <Link href="/fabrica/catalogo/nuevo">
                <Button className="rounded-xl px-4 py-2 bg-[#7CB9E8] text-white font-black text-xs uppercase tracking-widest hover:bg-[#7CB9E8]/80 transition-colors flex items-center gap-2 shadow-lg border-none">
                  Nuevo Producto <ArrowRight size={14} />
                </Button>
              </Link>
            </div>
          </CardHeader>
          <CardContent className="p-8 grid grid-cols-1 md:grid-cols-2 gap-6">
             <Link href="/fabrica/catalogo" className="p-6 rounded-2xl border border-slate-100 hover:border-[#7CB9E8] hover:bg-[#7CB9E8]/5 transition-all group">
                <Package className="text-[#7CB9E8] mb-3 group-hover:scale-110 transition-transform" />
                <p className="font-black text-slate-900">Ver Catálogo</p>
                <p className="text-[10px] font-bold text-slate-400 uppercase">Administrar stock y precios</p>
             </Link>
             <Link href="/fabrica/pedidos" className="p-6 rounded-2xl border border-slate-100 hover:border-[#7CB9E8] hover:bg-[#7CB9E8]/5 transition-all group">
                <ShoppingCart className="text-[#7CB9E8] mb-3 group-hover:scale-110 transition-transform" />
                <p className="font-black text-slate-900">Gestionar Pedidos</p>
                <p className="text-[10px] font-bold text-slate-400 uppercase">Ver órdenes recibidas</p>
             </Link>
          </CardContent>
        </Card>

        {/* Alertas operativas */}
        <Card className="border-none shadow-2xl shadow-slate-200/50 rounded-3xl overflow-hidden bg-gradient-to-br from-slate-900 to-[#00275B] text-white">
          <CardHeader className="p-8">
            <CardTitle className="text-xl font-black tracking-tight flex items-center gap-2">
              <AlertCircle className="text-[#7CB9E8]" /> Alertas Operativas
            </CardTitle>
          </CardHeader>
          <CardContent className="px-8 pb-8 space-y-6">
            <div className="p-5 rounded-2xl bg-white/5 border border-white/10 space-y-1">
              <p className="text-[10px] font-black uppercase tracking-widest text-[#7CB9E8]">Monitor de Mercado</p>
              <p className="text-xs font-bold text-white/80">Vigilando precios y competencia en tiempo real.</p>
            </div>
            <div className="p-5 rounded-2xl bg-white/5 border border-white/10 space-y-1">
              <p className="text-[10px] font-black uppercase tracking-widest text-[#7CB9E8]">Logística</p>
              <p className="text-xs font-bold text-white/80">Todos los pedidos confirmados están en curso.</p>
            </div>
            <div className="pt-4 border-t border-white/10 text-center">
              <p className="text-[10px] font-black uppercase tracking-[0.2em] text-white/30">
                Plataforma MiLocal.Ar
              </p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* ===== SECCI�"N DE AYUDA / FAQ ===== */}
      <section className="mt-12 md:mt-20 border-t border-slate-100 pt-10 md:pt-16 pb-10">
         <div className="flex flex-col items-center text-center mb-8 md:mb-10">
            <div className="w-14 h-14 md:w-16 md:h-16 bg-[#7CB9E8]/10 text-[#7CB9E8] rounded-2xl flex items-center justify-center text-2xl md:text-3xl mb-4">�Y��</div>
            <h2 className="text-xl md:text-2xl lg:text-3xl font-black text-[#00275B] tracking-tighter uppercase italic">Centro de Ayuda Fábrica</h2>
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mt-2">Gestioná tu catálogo y maximizá tus ventas</p>
         </div>

         <div className="max-w-2xl mx-auto space-y-4 px-4 md:px-0">
            <details className="group bg-white border border-slate-100 rounded-[1.5rem] md:rounded-[2rem] p-4 md:p-6 cursor-pointer hover:border-[#7CB9E8] transition-all shadow-sm">
               <summary className="font-bold text-slate-700 list-none flex justify-between items-center uppercase tracking-tight text-sm outline-none">
                  ¿Cómo agrego productos a mi catálogo?
                  <span className="text-[#7CB9E8] group-open:rotate-180 transition-transform">�-�</span>
               </summary>
               <div className="mt-4 text-slate-500 text-xs leading-relaxed font-medium">
                  Desde tu panel de Catálogo podés cargar productos con nombre, descripción, fotos, precio y stock. También podés editar o desactivar productos existentes.
               </div>
            </details>

            <details className="group bg-white border border-slate-100 rounded-[1.5rem] md:rounded-[2rem] p-4 md:p-6 cursor-pointer hover:border-[#7CB9E8] transition-all shadow-sm">
               <summary className="font-bold text-slate-700 list-none flex justify-between items-center uppercase tracking-tight text-sm outline-none">
                  ¿Cómo gestiono los pedidos recibidos?
                  <span className="text-[#7CB9E8] group-open:rotate-180 transition-transform">�-�</span>
               </summary>
               <div className="mt-4 text-slate-500 text-xs leading-relaxed font-medium">
                  En la sección Pedidos verás todas las órdenes entrantes con su estado. Podés confirmar, preparar y marcar como despachado cada pedido de forma individual.
               </div>
            </details>

            <details className="group bg-white border border-slate-100 rounded-[1.5rem] md:rounded-[2rem] p-4 md:p-6 cursor-pointer hover:border-[#7CB9E8] transition-all shadow-sm">
               <summary className="font-bold text-slate-700 list-none flex justify-between items-center uppercase tracking-tight text-sm outline-none">
                  ¿Cómo elijo dónde vender mis productos?
                  <span className="text-[#7CB9E8] group-open:rotate-180 transition-transform">�-�</span>
               </summary>
               <div className="mt-4 text-slate-500 text-xs leading-relaxed font-medium">
                  En la configuración de tu cuenta podés seleccionar las provincias y ciudades donde querés que tus productos sean visibles para los compradores registrados.
               </div>
            </details>

            <div className="mt-6 p-6 md:p-8 border-2 border-dashed border-[#7CB9E8]/20 rounded-[2rem] md:rounded-[2.5rem] bg-[#7CB9E8]/5 text-center">
               <div className="w-12 h-12 bg-white rounded-xl shadow-sm flex items-center justify-center mx-auto mb-3">�YZ�</div>
               <p className="text-[10px] font-black text-[#7CB9E8] uppercase tracking-widest">[ Video Tutorial Fábrica Próximamente ]</p>
            </div>
         </div>
      </section>
    </div>
    </>
  );
}


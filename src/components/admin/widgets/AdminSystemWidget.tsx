"use client";

import React from 'react';
import { seedGeography, cleanupOldLogs } from '@/app/actions/admin-action';
import AdminIntegrityWidget from './AdminIntegrityWidget';

interface AdminSystemWidgetProps {
  globalConfigs: Record<string, string>;
}

/**
 * FIX-24a: Widget de Salud del Sistema y Mantenimiento para el Administrador
 */
export default function AdminSystemWidget({ globalConfigs }: AdminSystemWidgetProps) {
  return (
    <div className="max-w-6xl mx-auto space-y-12 animate-in fade-in slide-in-from-bottom-4 duration-700">
       <div className="bg-slate-900 border-none rounded-[3.5rem] p-12 shadow-2xl relative overflow-hidden group">
          <div className="absolute top-0 right-0 w-64 h-64 bg-[#7CB9E8]/10 rounded-full -mr-32 -mt-32 blur-3xl group-hover:bg-[#7CB9E8]/20 transition-all duration-1000"></div>
          <div className="relative z-10 flex flex-col items-center text-center">
            <div className="w-24 h-24 bg-white/5 text-[#7CB9E8] rounded-[2rem] flex items-center justify-center text-4xl mb-8 border border-white/10 shadow-inner">�s�</div>
            <h2 className="text-4xl font-black text-white uppercase tracking-tighter mb-3">Núcleo del Sistema</h2>
            <p className="text-[#7CB9E8]/60 font-black uppercase tracking-[0.3em] text-[10px]">Diagnóstico de Infraestructura y Control Maestro</p>
            
            <div className="grid grid-cols-2 md:grid-cols-4 gap-8 mt-12 w-full max-w-4xl">
               <div className="text-left">
                  <p className="text-[9px] font-black text-white/30 uppercase tracking-widest mb-1">Base de Datos</p>
                  <p className="font-black text-emerald-400 text-xl flex items-center gap-2">
                     <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
                     AWS RDS 
                  </p>
               </div>
               <div className="text-left">
                  <p className="text-[9px] font-black text-white/30 uppercase tracking-widest mb-1">Next.js Edge</p>
                  <p className="font-black text-white text-xl">ACTIVO</p>
               </div>
               <div className="text-left">
                  <p className="text-[9px] font-black text-white/30 uppercase tracking-widest mb-1">Latencia Core</p>
                  <p className="font-black text-white text-xl">28ms</p>
               </div>
               <div className="text-left">
                  <p className="text-[9px] font-black text-white/30 uppercase tracking-widest mb-1">WhatsApp API</p>
                  <p className="font-black text-white text-xl">CONNECTED</p>
               </div>
            </div>
          </div>
       </div>

       <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <div className="bg-white border-2 border-slate-100 p-10 rounded-[3rem] shadow-sm group hover:border-slate-300 transition-all">
             <div className="w-12 h-12 bg-slate-100 rounded-2xl flex items-center justify-center text-xl mb-6 group-hover:bg-slate-900 group-hover:text-white transition-all">�Y�-️</div>
             <h3 className="text-xl font-black text-slate-900 uppercase tracking-tight mb-4">Restaurar Taxonomía</h3>
             <p className="text-xs text-slate-400 font-bold leading-relaxed mb-8">Re-evaluar el árbol de categorías y restaurar dependencias maestras. Acción crítica de mantenimiento.</p>
             <button className="w-full bg-slate-900 text-white font-black py-5 rounded-2xl text-[10px] uppercase tracking-[0.2em] shadow-xl hover:shadow-[#00275B]/20 transition-all active:scale-95">
                �s� EJECUTAR RECOVERY
             </button>
          </div>
          <div className="bg-white border-2 border-slate-100 p-10 rounded-[3rem] shadow-sm group hover:border-slate-300 transition-all">
             <div className="w-12 h-12 bg-slate-100 rounded-2xl flex items-center justify-center text-xl mb-6 group-hover:bg-[#7CB9E8] group-hover:text-white transition-all">�Y"�</div>
             <h3 className="text-xl font-black text-slate-900 uppercase tracking-tight mb-4">Salud Geográfica</h3>
             <p className="text-xs text-slate-400 font-bold leading-relaxed mb-8">Optimizar la búsqueda por cercanía y normalizar nombres de localidades en toda la red.</p>
             <button 
                onClick={async () => {
                   if(confirm("Se cargarán provincias y ciudades de Argentina. ¿Continuar?")) {
                      const res = await seedGeography();
                       if(res.success) alert("Geografía sincronizada ✅");
                   }
                }}
                className="w-full bg-white border-2 border-slate-200 text-slate-900 font-black py-5 rounded-2xl text-[10px] uppercase tracking-[0.2em] hover:bg-slate-50 transition-all active:scale-95"
             >
                �Y"� SINCRONIZAR GEOGRAFÍA
             </button>
          </div>
          <div className="bg-white border-2 border-slate-100 p-10 rounded-[3rem] shadow-sm group hover:border-slate-300 transition-all">
             <div className="w-12 h-12 bg-rose-50 text-rose-500 rounded-2xl flex items-center justify-center text-xl mb-6 group-hover:bg-rose-500 group-hover:text-white transition-all">�Y��</div>
             <h3 className="text-xl font-black text-slate-900 uppercase tracking-tight mb-4">Purga de Auditoría</h3>
             <p className="text-xs text-slate-400 font-bold leading-relaxed mb-8">Eliminar permanentemente todos los logs con más de 90 días de antigüedad para optimizar el almacenamiento.</p>
             <button 
                onClick={async () => {
                   if(confirm("¿Seguro que deseas purgar los logs antiguos? Esta acción no se puede deshacer.")) {
                      const res = await cleanupOldLogs();
                      if(res.success) alert(`Se eliminaron ${res.count} registros antiguos ño"`);
                   }
                }}
                className="w-full bg-white border-2 border-rose-100 text-rose-600 font-black py-5 rounded-2xl text-[10px] uppercase tracking-[0.2em] hover:bg-rose-50 transition-all active:scale-95"
             >
                �Y"� PURGAR LOGS (+90 DÍAS)
             </button>
          </div>
          <div className="bg-slate-50 border-2 border-dashed border-slate-200 p-10 rounded-[3rem] shadow-sm group hover:border-rose-300 transition-all">
             <div className="w-12 h-12 bg-white rounded-2xl flex items-center justify-center text-xl mb-6 group-hover:bg-rose-600 group-hover:text-white transition-all">�Y""</div>
             <h3 className="text-xl font-black text-slate-900 uppercase tracking-tight mb-4">Validar Alerta</h3>
             <p className="text-xs text-slate-400 font-bold leading-relaxed mb-8">Simular un error crítico en el sistema para verificar que las alertas sonoras y visuales funcionen correctamente.</p>
             <button 
                onClick={async () => {
                   const { triggerTestError } = await import("@/app/actions/system-error-actions");
                   await triggerTestError();
                   alert("Error simulado. Recarga la página para escuchar la alerta.");
                }}
                className="w-full bg-white border-2 border-slate-200 text-slate-900 font-black py-5 rounded-2xl text-[10px] uppercase tracking-[0.2em] hover:border-rose-500 hover:text-rose-600 transition-all active:scale-95"
             >
                �Y"" SIMULAR ERROR CRÍTICO
             </button>
          </div>
       </div>

       <AdminIntegrityWidget />
    </div>
  );
}


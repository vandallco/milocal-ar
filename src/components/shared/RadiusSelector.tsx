
"use client";

import React, { useState, useEffect } from 'react';
import { getRetailersCountInRadius } from '@/app/actions/geo-actions';
import { LABEL_CLASS } from '@/lib/design-tokens';

interface RadiusSelectorProps {
  initialRadius?: number;
  lat: number;
  lng: number;
  wholesalerId?: string; // Para consultar límites
  onChange: (radius: number) => void;
}

export default function RadiusSelector({ initialRadius = 1, lat, lng, wholesalerId, onChange }: RadiusSelectorProps) {
  const [radius, setRadius] = useState(initialRadius);
  const [result, setResult] = useState<{ count: number, finalRadius: number, isRestricted: boolean } | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  // Debounce para no saturar el servidor mientras mueven el slider
  useEffect(() => {
    const timer = setTimeout(async () => {
      // Si no hay coordenadas, no podemos calcular alcance
      if (!lat || !lng) {
        setResult({ count: 0, finalRadius: radius, isRestricted: false });
        return;
      }
      
      setIsLoading(true);
      try {
        const res = await getRetailersCountInRadius(lat, lng, radius, wholesalerId);
        setResult(res as any);
      } catch (err) {
        console.error("Error al contar audiencia:", err);
      } finally {
        setIsLoading(false);
      }
    }, 400);

    return () => clearTimeout(timer);
  }, [radius, lat, lng, wholesalerId]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = parseInt(e.target.value);
    setRadius(val);
    onChange(val);
  };

  return (
    <div className="bg-slate-50 border border-slate-100 p-8 rounded-modal space-y-6">
       <div className="flex justify-between items-end mb-2">
          <div>
            <p className={`${LABEL_CLASS} text-slate-400 mb-1`}>Alcance Logístico</p>
            <h4 className="text-2xl font-black text-slate-900 tracking-tighter italic uppercase">
               Radio de <span className="text-[#7CB9E8]">Distribución</span>
            </h4>
          </div>
          <div className="text-right">
             <p className={`text-4xl font-black flex items-baseline gap-1 ${result?.isRestricted ? 'text-amber-500' : 'text-primary'}`}>
               {radius}<span className="text-xs uppercase">km</span>
             </p>
             {result?.isRestricted && (
               <p className="text-[8px] font-black text-amber-600 uppercase tracking-tighter mt-1">Límite por Admin: {result.finalRadius}km</p>
             )}
          </div>
       </div>

       <div className="relative pt-6">
          <input 
            type="range" 
            min="1" 
            max="400" 
            step="1" 
            value={radius} 
            onChange={handleChange}
            className="w-full h-3 bg-slate-200 rounded-full appearance-none cursor-pointer accent-[#7CB9E8]"
          />
          <div className="flex justify-between text-[8px] font-black text-slate-400 uppercase mt-4 tracking-widest px-1">
             <span>1 km</span>
             <span>200 km</span>
             <span>400 km</span>
          </div>
       </div>

       <div className={`mt-6 p-5 rounded-2xl transition-all border ${isLoading ? 'bg-slate-100 border-slate-200' : result?.isRestricted ? 'bg-amber-50 border-amber-100 shadow-sm' : 'bg-white border-slate-100 shadow-sm'}`}>
          <div className="flex justify-between items-center">
             <p className={`${LABEL_CLASS} text-slate-500`}>Audiencia Alcanzada</p>
             {isLoading ? (
               <div className="w-4 h-4 border-2 border-[#7CB9E8] border-t-transparent rounded-full animate-spin"></div>
             ) : (
               <p className={`text-xs font-black uppercase ${result?.isRestricted ? 'text-amber-600' : 'text-[#7CB9E8]'}`}>
                 {result !== null ? `${result.count} Minoristas` : '---'}
               </p>
             )}
          </div>
          <p className="text-[9px] text-slate-400 font-medium mt-1">
            {result?.isRestricted 
              ? `Tu alcance ha sido limitado por políticas regionales de la plataforma.` 
              : `Negocios activos dentro de tu radio de logística elegido.`}
          </p>
       </div>
    </div>
  );
}


'use client';

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Switch } from '@/components/ui/switch';
import { MapPin, Globe, Building2, Users } from 'lucide-react';
import { ROLE_COLORS } from '@/lib/roleColors';
import { getReachEstimate } from '@/app/actions/reach-estimate';
import { getProvinces } from '@/app/actions/geo-actions';

interface ReachSelectorProps {
  role: 'MAYORISTA' | 'FABRICA';
  originLat?: number;
  originLng?: number;
  originProvinceId?: string;
  onChange: (data: any) => void;
}

export default function ReachSelector({ 
  role, 
  originLat, 
  originLng, 
  originProvinceId,
  onChange 
}: ReachSelectorProps) {
  const colors = ROLE_COLORS[role];
  const [reachType, setReachType] = useState(role === 'MAYORISTA' ? 'RADIUS' : 'ALL');
  const [radius, setRadius] = useState(150);
  const [provinces, setProvinces] = useState<any[]>([]);
  const [selectedProvinces, setSelectedProvinces] = useState<string[]>([]);
  const [selectedCities, setSelectedCities] = useState<string[]>([]);
  const [estimate, setEstimate] = useState(0);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    async function loadProvinces() {
      const data = await getProvinces();
      setProvinces(data);
    }
    loadProvinces();
  }, []);

  useEffect(() => {
    async function updateEstimate() {
      setIsLoading(true);
      const res = await getReachEstimate({
        role,
        reachType,
        lat: originLat,
        lng: originLng,
        radiusKm: radius,
        provinceId: originProvinceId,
        selectedProvinces,
        selectedCities
      });
      setEstimate(res.total || 0);
      setIsLoading(false);
      
      onChange({
        reachType,
        reachRadiusKm: reachType === 'RADIUS' ? radius : null,
        reachProvinceId: reachType === 'PROVINCE' ? originProvinceId : null,
        reachProvinces: selectedProvinces,
        reachCities: selectedCities,
        estimatedReach: res.total || 0
      });
    }
    const timer = setTimeout(updateEstimate, 500);
    return () => clearTimeout(timer);
  }, [reachType, radius, selectedProvinces, selectedCities, originLat, originLng, originProvinceId]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2">
        <h3 className="text-lg font-black uppercase tracking-tight text-slate-900">Alcance Geográfico</h3>
        <p className="text-xs text-slate-500 font-medium italic">Define quién podrá ver esta oferta en su marketplace regional.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {role === 'MAYORISTA' ? (
          <>
            <button 
              onClick={() => setReachType('RADIUS')}
              className={`p-4 rounded-3xl border-2 transition-all text-left flex items-start gap-3 ${reachType === 'RADIUS' ? '' : 'border-slate-100 bg-white hover:border-slate-200'}`}
              style={{ 
                borderColor: reachType === 'RADIUS' ? colors.primary : '', 
                backgroundColor: reachType === 'RADIUS' ? colors.accent : '' 
              }}
            >
              <div className={`p-2 rounded-2xl ${reachType === 'RADIUS' ? 'bg-white text-slate-900 shadow-sm' : 'bg-slate-50 text-slate-400'}`}>
                <MapPin className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs font-black uppercase tracking-widest leading-none mb-1">Radio Personalizado</p>
                <p className="text-[10px] font-bold text-slate-400">Hasta 400km desde tu origen.</p>
              </div>
            </button>

            <button 
              onClick={() => setReachType('PROVINCE')}
              className={`p-4 rounded-3xl border-2 transition-all text-left flex items-start gap-3 ${reachType === 'PROVINCE' ? '' : 'border-slate-100 bg-white hover:border-slate-200'}`}
              style={{ 
                borderColor: reachType === 'PROVINCE' ? colors.primary : '', 
                backgroundColor: reachType === 'PROVINCE' ? colors.accent : '' 
              }}
            >
              <div className={`p-2 rounded-2xl ${reachType === 'PROVINCE' ? 'bg-white text-slate-900 shadow-sm' : 'bg-slate-50 text-slate-400'}`}>
                <Building2 className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs font-black uppercase tracking-widest leading-none mb-1">Toda la Provincia</p>
                <p className="text-[10px] font-bold text-slate-400">Sin límite de distancia.</p>
              </div>
            </button>
          </>
        ) : (
          <>
            <button 
              onClick={() => setReachType('ALL')}
              className={`p-4 rounded-3xl border-2 transition-all text-left flex items-start gap-3 ${reachType === 'ALL' ? '' : 'border-slate-100 bg-white hover:border-slate-200'}`}
              style={{ 
                borderColor: reachType === 'ALL' ? colors.primary : '', 
                backgroundColor: reachType === 'ALL' ? colors.accent : '' 
              }}
            >
              <div className={`p-2 rounded-2xl ${reachType === 'ALL' ? 'bg-white text-slate-900 shadow-sm' : 'bg-slate-50 text-slate-400'}`}>
                <Globe className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs font-black uppercase tracking-widest leading-none mb-1">Todo el País</p>
                <p className="text-[10px] font-bold text-slate-400">Alcance nacional completo.</p>
              </div>
            </button>

            <button 
              onClick={() => setReachType('SELECTED_PROVINCES')}
              className={`p-4 rounded-3xl border-2 transition-all text-left flex items-start gap-3 ${reachType === 'SELECTED_PROVINCES' ? '' : 'border-slate-100 bg-white hover:border-slate-200'}`}
              style={{ 
                borderColor: reachType === 'SELECTED_PROVINCES' ? colors.primary : '', 
                backgroundColor: reachType === 'SELECTED_PROVINCES' ? colors.accent : '' 
              }}
            >
              <div className={`p-2 rounded-2xl ${reachType === 'SELECTED_PROVINCES' ? 'bg-white text-slate-900 shadow-sm' : 'bg-slate-50 text-slate-400'}`}>
                <Building2 className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs font-black uppercase tracking-widest leading-none mb-1">Provincias Específicas</p>
                <p className="text-[10px] font-bold text-slate-400">Selección manual regional.</p>
              </div>
            </button>
          </>
        )}
      </div>

      <AnimatePresence mode="wait">
        {reachType === 'RADIUS' && (
          <motion.div 
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="p-6 bg-slate-50 rounded-[2rem] border border-slate-100 space-y-6 overflow-hidden"
          >
            <div className="flex justify-between items-end">
              <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">Radio de Cobertura</span>
              <span className={`text-3xl font-black italic ${colors.textClass}`}>{radius}<span className="text-xs uppercase ml-1">km</span></span>
            </div>
            <input 
              type="range" 
              min="10" 
              max="400" 
              value={radius} 
              onChange={(e) => setRadius(parseInt(e.target.value))}
              className={`w-full h-3 rounded-full appearance-none bg-slate-200 cursor-pointer`}
              style={{ accentColor: colors.primary }}
            />
          </motion.div>
        )}

        {reachType === 'SELECTED_PROVINCES' && (
          <motion.div 
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="p-6 bg-slate-50 rounded-[2rem] border border-slate-100 space-y-4 overflow-hidden"
          >
            <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">Seleccionar Provincias</p>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {provinces.map(p => (
                <button
                  key={p.id}
                  onClick={() => {
                    if (selectedProvinces.includes(p.id)) {
                      setSelectedProvinces(selectedProvinces.filter(id => id !== p.id));
                    } else {
                      setSelectedProvinces([...selectedProvinces, p.id]);
                    }
                  }}
                  className={`px-3 py-2 rounded-xl text-[10px] font-bold border-2 transition-all ${selectedProvinces.includes(p.id) ? 'bg-white' : 'bg-white/50 border-slate-100 text-slate-400 hover:border-slate-200'}`}
                  style={{ borderColor: selectedProvinces.includes(p.id) ? colors.primary : '' }}
                >
                  {p.name}
                </button>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className={`p-6 rounded-[2.5rem] border transition-all flex items-center justify-between shadow-sm ${isLoading ? 'bg-slate-50 border-slate-100' : 'bg-white'}`} style={{ borderColor: !isLoading ? `${colors.primary}33` : '' }}>
        <div className="flex items-center gap-4">
          <div className={`p-3 rounded-full ${colors.bg} text-white shadow-lg`}>
            <Users className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 leading-none mb-1">Alcance Estimado</p>
            <p className="text-xl font-black text-slate-900 tracking-tight leading-none">
              {isLoading ? 'Calculando...' : `~${estimate} ${role === 'MAYORISTA' ? 'Minoristas' : 'Mayoristas'}`}
            </p>
          </div>
        </div>
        <div className={`text-[10px] font-black uppercase px-4 py-2 rounded-full ${colors.bgLight} ${colors.textClass}`}>
          Potencial v9.0
        </div>
      </div>

    </div>
  );
}


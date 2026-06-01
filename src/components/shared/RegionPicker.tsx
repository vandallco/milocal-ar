"use client";

import React, { useState, useEffect } from 'react';
import { getProvinces, createDynamicCity } from '@/app/actions/geo-actions';
import { LABEL_CLASS } from '@/lib/design-tokens';

interface RegionPickerProps {
  initialProvinces?: string[];
  initialCities?: string[];
  initialRoles?: string[];
  onChange: (regions: { provinces: string[], cities: string[], roles: string[] }) => void;
}

export default function RegionPicker({ 
  initialProvinces = [], 
  initialCities = [], 
  initialRoles = ['MINORISTA'], 
  onChange 
}: RegionPickerProps) {
  const [provincesData, setProvincesData] = useState<any[]>([]);
  const [selectedProvinces, setSelectedProvinces] = useState<string[]>(initialProvinces);
  const [selectedCities, setSelectedCities] = useState<string[]>(initialCities);
  const [selectedRoles, setSelectedRoles] = useState<string[]>(initialRoles);
  
  const [newCityName, setNewCityName] = useState('');
  const [activeProvinceForCity, setActiveProvinceForCity] = useState<string | null>(null);
  
  const [isLoading, setIsLoading] = useState(false);

  // Cargar provincias y ciudades al inicio
  useEffect(() => {
    getProvinces().then(setProvincesData);
  }, []);

  // Notificar cambios
  useEffect(() => {
    onChange({ 
      provinces: selectedProvinces, 
      cities: selectedCities, 
      roles: selectedRoles 
    });
  }, [selectedProvinces, selectedCities, selectedRoles]);

  const toggleProvince = (id: string) => {
    setSelectedProvinces(prev => 
      prev.includes(id) ? prev.filter(p => p !== id) : [...prev, id]
    );
  };

  const toggleCity = (id: string) => {
    setSelectedCities(prev => 
      prev.includes(id) ? prev.filter(c => c !== id) : [...prev, id]
    );
  };

  const toggleRole = (role: string) => {
    setSelectedRoles(prev => 
      prev.includes(role) ? prev.filter(r => r !== role) : [...prev, role]
    );
  };

  const handleAddCity = async () => {
    if (!newCityName || !activeProvinceForCity) return;
    try {
      const city = await createDynamicCity(newCityName, activeProvinceForCity);
      // Recargar provincias para ver la nueva ciudad
      const updated = await getProvinces();
      setProvincesData(updated);
      setSelectedCities(prev => [...prev, city.id]);
      setNewCityName('');
    } catch (error: any) {
      console.error("Error agregando ciudad:", error);
    }
  };

  const availableCities = provincesData
    .filter(p => selectedProvinces.includes(p.id))
    .flatMap(p => p.cities);
  const selectAllProvinces = () => {
    setSelectedProvinces(provincesData.map(p => p.id));
  };

  const clearSelection = () => {
    setSelectedProvinces([]);
    setSelectedCities([]);
  };

  return (
    <div className="space-y-10 p-10 bg-white border border-slate-100 rounded-panel shadow-sm">
      
      {/* HEADER & ROLES */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
        <div>
           <p className={`${LABEL_CLASS} text-slate-400 mb-1`}>Segmentación Avanzada</p>
           <h4 className="text-3xl font-black text-slate-900 tracking-tighter italic uppercase">
              Alcance de <span className="text-[#7CB9E8]">Distribución</span>
           </h4>
        </div>
        
        <div className="flex bg-slate-50 p-1.5 rounded-2xl border border-slate-100">
           {['MINORISTA', 'MAYORISTA'].map(role => (
             <button
               key={role}
               onClick={() => toggleRole(role)}
               className={`px-5 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${
                 selectedRoles.includes(role)
                 ? 'bg-[#00275B] text-white shadow-lg shadow-[#00275B]/20'
                 : 'text-slate-400 hover:text-slate-600'
               }`}
             >
               {role === 'MINORISTA' ? 'Kioscos' : 'Mayoristas'}
             </button>
           ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
        
        {/* Provincias */}
        <div className="space-y-5">
           <div className="flex justify-between items-center">
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-[#7CB9E8]"></span>
                Seleccionar Provincias
              </p>
              <div className="flex gap-3">
                 <button onClick={selectAllProvinces} className="text-[9px] font-bold text-[#7CB9E8] hover:underline uppercase">Todas</button>
                 <button onClick={clearSelection} className="text-[9px] font-bold text-rose-400 hover:underline uppercase">Limpiar</button>
              </div>
           </div>
           
           <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 max-h-[300px] overflow-y-auto pr-3 custom-scrollbar">
             {provincesData.map(p => (
               <button 
                key={p.id}
                onClick={() => {
                  toggleProvince(p.id);
                  setActiveProvinceForCity(p.id);
                }}
                className={`p-4 rounded-2xl text-[11px] font-black text-left transition-all border ${
                  selectedProvinces.includes(p.id) 
                  ? 'bg-primary border-primary text-white shadow-xl shadow-primary/20' 
                  : 'bg-slate-50 border-slate-100 text-slate-500 hover:border-[#7CB9E8]/40'
                } ${activeProvinceForCity === p.id && !selectedProvinces.includes(p.id) ? 'ring-2 ring-[#7CB9E8]/30' : ''}`}
               >
                 {p.name}
               </button>
             ))}
           </div>
        </div>

        {/* Ciudades */}
        <div className="space-y-5">
           <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-2">
             <span className="w-2 h-2 rounded-full bg-[#7CB9E8]"></span>
             Ciudades y Localidades
           </p>

           <div className="space-y-4">
              {selectedProvinces.length === 0 ? (
                <div className="py-20 text-center border-2 border-dashed border-slate-100 rounded-[2.5rem] bg-slate-50/50">
                   <p className="text-xs font-black text-slate-300 uppercase italic tracking-tighter">Seleccioná una provincia para ver sus ciudades</p>
                </div>
              ) : (
                <>
                  <div className="grid grid-cols-2 gap-2 max-h-[220px] overflow-y-auto pr-3 custom-scrollbar">
                    {availableCities.map(c => (
                      <button 
                        key={c.id}
                        onClick={() => toggleCity(c.id)}
                        className={`p-3.5 rounded-2xl text-[10px] font-bold text-left transition-all border ${
                          selectedCities.includes(c.id) 
                          ? 'bg-[#7CB9E8] border-[#7CB9E8] text-white shadow-lg shadow-[#7CB9E8]/20' 
                          : 'bg-white border-slate-100 text-slate-500 hover:border-[#7CB9E8]/20 shadow-sm'
                        }`}
                      >
                        {c.name}
                      </button>
                    ))}
                  </div>

                  {/* FORMULARIO AGREGAR CIUDAD */}
                  <div className="pt-4 border-t border-slate-50">
                    <p className="text-[9px] font-bold text-slate-400 uppercase mb-3 tracking-widest">¿No encontrás tu ciudad o pueblo?</p>
                    <div className="flex gap-2">
                       <input 
                         type="text" 
                         value={newCityName}
                         onChange={(e) => setNewCityName(e.target.value)}
                         placeholder="Ej: Villa General Belgrano"
                         className="flex-1 bg-slate-50 border border-slate-100 rounded-xl px-4 py-2.5 text-xs outline-none focus:ring-2 focus:ring-[#7CB9E8]/30"
                       />
                       <button 
                         onClick={handleAddCity}
                         className="bg-slate-900 text-white px-4 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-slate-800 disabled:opacity-50"
                         disabled={!newCityName || !activeProvinceForCity}
                       >
                         Agregar
                       </button>
                    </div>
                  </div>
                </>
              )}
           </div>
        </div>

      </div>

      <div className="mt-8 p-6 bg-[#00275B] border border-slate-800 rounded-[2.5rem] shadow-2xl relative overflow-hidden group">
          <div className="absolute top-0 right-0 w-32 h-32 bg-[#7CB9E8]/10 rounded-full blur-3xl -mr-10 -mt-10"></div>
          <div className="relative z-10 flex flex-col md:flex-row justify-between items-center gap-4 text-white">
             <div>
                <p className="text-[10px] font-bold text-[#7CB9E8] uppercase tracking-[0.2em] mb-1">Alcance Geográfico Activo</p>
                <p className="text-[11px] text-slate-300 font-medium">
                  {selectedProvinces.length} Provincias y {selectedCities.length} Localidades seleccionadas.
                </p>
             </div>
             <div className="text-right">
                <p className="text-3xl font-black text-white tracking-widest">
                  {selectedProvinces.length === provincesData.length ? 'NACIONAL' : 'REGIONAL'}
                </p>
             </div>
          </div>
       </div>
    </div>
  );
}


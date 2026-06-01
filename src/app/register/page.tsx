"use client";

import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { registerUser } from '@/app/actions/auth';
import { logger } from '@/lib/client-logger';
import { Role } from '@prisma/client';
import DOMPurify from 'isomorphic-dompurify';
import dynamic from 'next/dynamic';
import { toast } from 'sonner';

const LocationPicker = dynamic(() => import('@/components/shared/LocationPicker'), {
  ssr: false,
  loading: () => (
    <div className="h-64 bg-slate-900 border border-white/5 rounded-2xl animate-pulse flex items-center justify-center font-bold text-slate-500 text-[10px] uppercase tracking-wider">
      Cargando mapa interactivo...
    </div>
  )
});

export default function RegisterPage() {
  const router = useRouter();
  const [formData, setFormData] = useState({
     storeName: '',
     whatsappNumber: '',
      password: '',
      confirmPassword: '',
      city: '',
     role: 'MINORISTA' as Role,
     cuit: '',
     address: '',
     storefrontImageUrl: '',
     referralCode: '',
     provinceId: '',
     cityId: '',
     manualCityName: '', // Campo para ciudad personalizada
     street: '',
     streetNumber: '',
     block: '',
     apartment: '',
     // Campos fábrica (P4)
     legalName: '',
     industrialArea: '',
     hasQualityCertification: false
  });
  const [provinces, setProvinces] = useState<any[]>([]);
  const [cities, setCities] = useState<any[]>([]);
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [geoStatus, setGeoStatus] = useState<'idle' | 'loading' | 'ok' | 'error'>('idle');
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [waitlistStatus, setWaitlistStatus] = useState<{ active: boolean, announcement: string | null }>({ active: false, announcement: null });

  // Cargar provincias al montar
  useEffect(() => {
    // Cargamos todas para poder manejar la lista de espera
    fetch('/api/config/provinces?active=false')
      .then(res => res.json())
      .then(data => setProvinces(data))
      .catch(err => logger.error("Error loading provinces:", err));
  }, []);

  // Cargar ciudades cuando cambia la provincia
  const handleProvinceChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const provinceId = e.target.value;
    const provinceName = provinces.find(p => p.id === provinceId)?.name || '';
    setFormData(prev => ({ ...prev, provinceId, cityId: '', city: provinceName }));
    setCities([]);
    
    if (provinceId) {
      fetch(`/api/config/cities?provinceId=${provinceId}`)
        .then(res => res.json())
        .then(data => setCities(data))
        .catch(err => logger.error("Error loading cities:", err));
    }
  };

  const handleCityChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const cityId = e.target.value;
    if (cityId === 'other') {
      setFormData(prev => ({ ...prev, cityId: 'other', city: 'Otra Ciudad' }));
      return;
    }

    const cityName = cities.find(c => c.id === cityId)?.name || '';
    const cityData = cities.find(c => c.id === cityId);
    
    // Verificar si la ciudad o provincia tienen un anuncio de espera
    const provinceData = provinces.find(p => p.id === formData.provinceId);
    if ((provinceData && !provinceData.active) || (cityData && !cityData.active)) {
      setWaitlistStatus({ 
        active: true, 
        announcement: cityData?.announcement || provinceData?.announcement || null 
      });
    } else {
      setWaitlistStatus({ active: false, announcement: null });
    }

    const provinceName = provinceData?.name || '';
    setFormData(prev => ({ ...prev, cityId, city: `${cityName}${cityName ? ', ' : ''}${provinceName}`, manualCityName: '' }));
  };

  const handleDetectLocation = () => {
    if (!navigator.geolocation) {
      setGeoStatus('error');
      return;
    }
    setGeoStatus('loading');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const newCoords = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        setCoords(newCoords);
        setGeoStatus('ok');
      },
      () => setGeoStatus('error'),
      { timeout: 10000 }
    );
  };

  const handleLocationChange = useCallback((lat: number, lng: number) => {
    setCoords({ lat, lng });
    setGeoStatus('ok');
  }, []);

  // Sincronizar dirección calculada con el estado para el backend
  useEffect(() => {
    const calcAddress = `${formData.street || ''} ${formData.streetNumber || ''}${formData.apartment ? ', Depto ' + formData.apartment : ''}`.trim();
    if (calcAddress && calcAddress !== formData.address) {
      setFormData(prev => ({ ...prev, address: calcAddress }));
    }
  }, [formData.street, formData.streetNumber, formData.apartment]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setFormData(prev => ({ ...prev, storefrontImageUrl: reader.result as string }));
      };
      reader.readAsDataURL(file);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
     e.preventDefault();
     setError("");

     if (formData.password !== formData.confirmPassword) {
       setError("Las contraseñas no coinciden.");
       return;
     }

     setIsLoading(true);

     const res = await registerUser({
       ...formData,
       latitude: coords?.lat,
       longitude: coords?.lng,
     });

     if (res.success) {
        if ((res as any).isWaitlisted) {
          toast.success("¡Te uniste a la lista de espera!", {
            description: "🎉 Te avisaremos por WhatsApp en cuanto abramos en tu zona."
          });
        } else {
          toast.success("¡Registro exitoso!", {
            description: "Ya podés iniciar sesión."
          });
        }
        router.push("/login");
     } else {
        setError(res.error || "Ocurrió un error inesperado.");
        setIsLoading(false);
     }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-white selection:bg-[#7CB9E8]/30 py-20 px-6 relative overflow-hidden">
      
      {/* Background Decorative Elements */}
      <div className="absolute inset-0 z-0">
         <div className="absolute top-[-10%] right-[-10%] w-[50%] h-[50%] bg-[#00275B] rounded-full blur-[120px] opacity-40"></div>
         <div className="absolute bottom-[-10%] left-[-10%] w-[50%] h-[50%] bg-[#00275B] rounded-full blur-[120px] opacity-20"></div>
         <div className="absolute inset-0 opacity-10" style={{ backgroundImage: `radial-gradient(circle at 2px 2px, white 1px, transparent 0)`, backgroundSize: '40px 40px' }}></div>
      </div>

      <div className="max-w-5xl mx-auto relative z-10">
        
        {/* HEADER */}
        <div className="text-center mb-16 animate-in fade-in slide-in-from-top-10 duration-700">
           <div className="inline-flex items-center justify-center w-20 h-20 bg-gradient-to-tr from-[#7CB9E8] to-[#00275B] text-white font-black text-4xl rounded-[2rem] mb-8 shadow-2xl shadow-[#7CB9E8]/20 animate-float">
              M
           </div>
           <h1 className="text-5xl font-black tracking-tighter mb-4 italic uppercase">UNITE A <span className="text-[#7CB9E8]">MiLocal.Ar</span></h1>
           <p className="text-[#7CB9E8]/40 text-[10px] font-black uppercase tracking-[0.4em]">Integrated Commercial Enrollment</p>
        </div>

        <form onSubmit={handleRegister} className="grid grid-cols-1 lg:grid-cols-2 gap-10 items-start animate-in fade-in zoom-in-95 duration-1000">
           
           {/* COL 1: DATOS BÁSICOS */}
           <div className="bg-slate-900/40 backdrop-blur-xl rounded-[3rem] p-10 sm:p-12 space-y-8 border border-white/5">
              <h2 className="text-[10px] font-black text-[#7CB9E8] uppercase tracking-[0.3em] flex items-center gap-4">
                 <span className="w-2 h-2 bg-[#7CB9E8] rounded-full animate-pulse shadow-[0_0_10px_rgba(124,185,232,0.8)]"></span>
                 Información del Negocio
              </h2>

              {error && (
                 <div className="bg-rose-500/10 border border-rose-500/20 text-rose-300 text-[10px] p-5 rounded-2xl font-black uppercase tracking-widest text-center">
                    {error}
                 </div>
              )}

              {waitlistStatus.active && (
                 <div className="bg-[#7CB9E8]/10 border border-[#7CB9E8]/20 p-6 rounded-[2rem] space-y-3 animate-in zoom-in-95 duration-500">
                    <div className="flex items-center gap-3">
                       <span className="text-xl">�Y"�</span>
                       <p className="text-[10px] font-black text-[#7CB9E8] uppercase tracking-widest">Zona en Lanzamiento</p>
                    </div>
                    {waitlistStatus.announcement ? (
                      <div 
                        className="text-white text-xs font-bold leading-relaxed opacity-90"
                        dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(waitlistStatus.announcement) }}
                      />
                    ) : (
                      <p className="text-white text-xs font-bold leading-relaxed opacity-90">
                        Esta zona aún no está activa. ¡Registrate para recibir una notificación apenas abramos!
                      </p>
                    )}
                 </div>
              )}

              <div className="space-y-6">
                  <div className="space-y-2">
                     <label className="block text-[10px] font-black text-[#7CB9E8]/60 uppercase tracking-[0.3em] ml-2">Función en el Sistema</label>
                     {/* Tarjetas visuales de selección de rol */}
                     <div className="grid grid-cols-1 gap-3">
                       {[
                         {
                           value: 'MINORISTA',
                           emoji: '�Y��',
                           label: 'Minorista',
                           desc: 'Soy un comercio minorista. Compro productos al por mayor para vender en mi local.'
                         },
                         {
                           value: 'MAYORISTA',
                           emoji: '�Y"�',
                           label: 'Distribuidor Mayorista / Gran Vendedor',
                           desc: 'Vendo al por mayor, distribuyo productos o soy un vendedor con gran volumen.'
                         },
                         {
                           value: 'FABRICA',
                           emoji: '�Y��',
                           label: 'Fábrica',
                           desc: 'Soy un fabricante o productor. Vendo mis productos a mayoristas y distribuidores.'
                         }
                       ].map((opt) => (
                         <button
                           key={opt.value}
                           type="button"
                           onClick={() => setFormData(prev => ({ ...prev, role: opt.value as Role }))}
                           className={`w-full text-left p-4 rounded-2xl border-2 transition-all flex items-center gap-4 ${
                             formData.role === opt.value
                               ? 'border-[#7CB9E8] bg-[#7CB9E8]/10 text-white'
                               : 'border-white/10 bg-white/5 text-white/60 hover:border-white/20 hover:text-white'
                           }`}
                         >
                           <span className="text-2xl flex-shrink-0">{opt.emoji}</span>
                           <div className="min-w-0">
                             <p className="font-black text-xs uppercase tracking-widest leading-tight">{opt.label}</p>
                             <p className="text-[10px] font-bold mt-1 leading-snug opacity-70">{opt.desc}</p>
                           </div>
                           {formData.role === opt.value && (
                             <span className="ml-auto text-[#7CB9E8] text-lg flex-shrink-0">ño"</span>
                           )}
                         </button>
                       ))}
                     </div>
                  </div>


                 <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                    <div className="space-y-2">
                       <label className="block text-[10px] font-black text-[#7CB9E8]/60 uppercase tracking-[0.3em] ml-2">Nombre Comercial</label>
                       <input 
                         name="storeName" 
                         value={formData.storeName} 
                         onChange={handleChange} 
                         className="w-full bg-white/5 border border-white/10 text-white rounded-2xl px-6 py-5 focus:ring-2 focus:ring-[#7CB9E8] outline-none font-bold text-sm placeholder:text-slate-800"
                         required
                       />
                    </div>
                    <div className="space-y-2">
                       <label className="block text-[10px] font-black text-[#7CB9E8]/60 uppercase tracking-[0.3em] ml-2">Número de WhatsApp</label>
                       <input 
                         name="whatsappNumber" 
                         value={formData.whatsappNumber} 
                         onChange={handleChange} 
                         placeholder="+54 9..."
                         className="w-full bg-white/5 border border-white/10 text-white rounded-2xl px-6 py-5 focus:ring-2 focus:ring-[#7CB9E8] outline-none font-bold text-sm placeholder:text-slate-800"
                         required
                       />
                    </div>
                 </div>

                  <div className="space-y-2">
                        <label className="block text-[10px] font-black text-[#7CB9E8]/60 uppercase tracking-[0.3em] ml-2">PIN de Seguridad (Clave de Acceso)</label>
                        <input 
                          type="password"
                          name="password" 
                          value={formData.password} 
                          onChange={handleChange} 
                          className="w-full bg-white/5 border border-white/10 text-white rounded-2xl px-6 py-5 focus:ring-2 focus:ring-[#7CB9E8] outline-none font-bold text-sm placeholder:text-slate-800"
                          required
                        />
                  </div>

                  <div className="space-y-2">
                        <label className="block text-[10px] font-black text-[#7CB9E8]/60 uppercase tracking-[0.3em] ml-2">Confirmar Contraseña</label>
                        <input 
                          type="password"
                          name="confirmPassword" 
                          placeholder="Repetí tu contraseña"
                          value={formData.confirmPassword} 
                          onChange={handleChange} 
                          className="w-full bg-white/5 border border-white/10 text-white rounded-2xl px-6 py-5 focus:ring-2 focus:ring-[#7CB9E8] outline-none font-bold text-sm placeholder:text-slate-800"
                          required
                        />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                     <div className="space-y-2">
                        <label className="block text-[10px] font-black text-[#7CB9E8]/60 uppercase tracking-[0.3em] ml-2">Provincia</label>
                        <select 
                          name="provinceId" 
                          value={formData.provinceId} 
                          onChange={handleProvinceChange}
                          className="w-full bg-white/5 border border-white/10 text-white rounded-2xl px-6 py-5 focus:ring-2 focus:ring-[#7CB9E8] outline-none font-bold text-sm appearance-none cursor-pointer"
                          required
                        >
                           <option value="" className="bg-slate-900">Seleccionar Provincia...</option>
                           {provinces.map(p => (
                             <option key={p.id} value={p.id} className="bg-slate-900">
                               {p.name} {!p.active ? '(Lista de espera)' : ''}
                             </option>
                           ))}
                        </select>
                     </div>
                     <div className="space-y-2">
                        <label className="block text-[10px] font-black text-[#7CB9E8]/60 uppercase tracking-[0.3em] ml-2">Ciudad</label>
                        <select 
                          name="cityId" 
                          value={formData.cityId} 
                          onChange={handleCityChange}
                          disabled={!formData.provinceId}
                          className="w-full bg-white/5 border border-white/10 text-white rounded-2xl px-6 py-5 focus:ring-2 focus:ring-[#7CB9E8] outline-none font-bold text-sm appearance-none cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed"
                          required
                        >
                           <option value="" className="bg-slate-900">Seleccionar Ciudad...</option>
                           {cities.map(c => (
                             <option key={c.id} value={c.id} className="bg-slate-900">{c.name}</option>
                           ))}
                           {formData.provinceId && (
                             <option value="other" className="bg-slate-900 text-[#7CB9E8] font-bold border-t border-white/10 italic">
                               + Otro... (Agregar ciudad/pueblo)
                             </option>
                           )}
                        </select>

                        {/* Campo para ciudad manual (sólo si se elige "Otro") */}
                        {formData.cityId === 'other' && (
                          <div className="mt-4 animate-in slide-in-from-top-2 duration-300">
                             <input 
                               name="manualCityName" 
                               value={formData.manualCityName} 
                               onChange={handleChange} 
                               placeholder="Nombre de la ciudad o pueblo..."
                               className="w-full bg-[#7CB9E8]/10 border border-[#7CB9E8]/30 text-white rounded-2xl px-6 py-5 focus:ring-2 focus:ring-[#7CB9E8] outline-none font-bold text-sm placeholder:text-[#7CB9E8]/20 shadow-xl shadow-[#7CB9E8]/5"
                               required
                             />
                          </div>
                        )}
                     </div>
                  </div>

                  {/* Detalle de calle y altura */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                    <div className="space-y-2">
                      <label className="block text-[10px] font-black text-[#7CB9E8]/60 uppercase tracking-[0.3em] ml-2">Calle o Manzana</label>
                      <input 
                        name="street" 
                        value={formData.street} 
                        onChange={handleChange} 
                        placeholder="Ej: Av. Principal / Mza 4"
                        className="w-full bg-white/5 border border-white/10 text-white rounded-2xl px-6 py-5 focus:ring-2 focus:ring-[#7CB9E8] outline-none font-bold text-sm placeholder:text-slate-800"
                        required
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <label className="block text-[10px] font-black text-[#7CB9E8]/60 uppercase tracking-[0.3em] ml-2">Altura</label>
                        <input 
                          name="streetNumber" 
                          value={formData.streetNumber} 
                          onChange={handleChange} 
                          placeholder="123"
                          className="w-full bg-white/5 border border-white/10 text-white rounded-2xl px-6 py-5 focus:ring-2 focus:ring-[#7CB9E8] outline-none font-bold text-sm placeholder:text-slate-800"
                        />
                      </div>
                      <div className="space-y-2">
                        <label className="block text-[10px] font-black text-[#7CB9E8]/60 uppercase tracking-[0.3em] ml-2">Depto/Bloque</label>
                        <input 
                          name="apartment" 
                          value={formData.apartment} 
                          onChange={handleChange} 
                          placeholder="4B"
                          className="w-full bg-white/5 border border-white/10 text-white rounded-2xl px-6 py-5 focus:ring-2 focus:ring-[#7CB9E8] outline-none font-bold text-sm placeholder:text-slate-800"
                        />
                      </div>
                    </div>
                  </div>

                 <div className="space-y-2">
                    <label className="block text-[10px] font-black text-[#7CB9E8]/60 uppercase tracking-[0.3em] ml-2">CUIT o CUIL (Opcional)</label>
                    <input 
                      name="cuit" 
                      value={formData.cuit} 
                      onChange={handleChange} 
                      placeholder="XX-XXXXXXXX-X"
                      className="w-full bg-white/5 border border-white/10 text-white rounded-2xl px-6 py-5 focus:ring-2 focus:ring-[#7CB9E8] outline-none font-bold text-sm placeholder:text-slate-800"
                    />
                 </div>

                 {/* CAMPOS ESPECÍFICOS FÁBRICA (P4) */}
                 {formData.role === 'FABRICA' && (
                   <div className="space-y-6 pt-4 border-t border-white/5 animate-in slide-in-from-top-4 duration-500">
                     <div className="space-y-2">
                       <label className="block text-[10px] font-black text-[#7CB9E8] uppercase tracking-[0.3em] ml-2 font-black italic">Razón Social Jurídica</label>
                       <input 
                         name="legalName" 
                         value={formData.legalName} 
                         onChange={handleChange} 
                         placeholder="Ej: Manufactura S.A."
                         className="w-full bg-white/5 border border-white/10 text-white rounded-2xl px-6 py-5 focus:ring-2 focus:ring-[#7CB9E8] outline-none font-bold text-sm placeholder:text-slate-800"
                         required
                       />
                     </div>
                     <div className="space-y-2">
                       <label className="block text-[10px] font-black text-[#7CB9E8]/60 uppercase tracking-[0.3em] ml-2">Complejo / Parque Industrial</label>
                       <input 
                         name="industrialArea" 
                         value={formData.industrialArea} 
                         onChange={handleChange} 
                         placeholder="Ej: Parque Industrial Pilar"
                         className="w-full bg-white/5 border border-white/10 text-white rounded-2xl px-6 py-5 focus:ring-2 focus:ring-[#7CB9E8] outline-none font-bold text-sm placeholder:text-slate-800"
                       />
                     </div>
                     <div className="flex items-center gap-4 bg-white/5 p-6 rounded-2xl border border-white/10">
                        <input 
                          type="checkbox"
                          id="hasQualityCertification"
                          checked={formData.hasQualityCertification}
                          onChange={(e) => setFormData(prev => ({ ...prev, hasQualityCertification: e.target.checked }))}
                          className="w-6 h-6 rounded-lg bg-slate-800 border-white/10 text-[#7CB9E8] focus:ring-0 focus:ring-offset-0 transition-all cursor-pointer"
                        />
                        <label htmlFor="hasQualityCertification" className="text-[10px] font-black uppercase tracking-widest text-[#7CB9E8]/20 cursor-pointer">
                          Poseo Certificación de Calidad (ISO/IRAM)
                        </label>
                     </div>
                   </div>
                 )}
              </div>
           </div>

           {/* COL 2: UBICACI�"N Y FOTO */}
           <div className="space-y-10">
               {/* UBICACI�"N CON MAPA (OpenStreetMap) */}
                 <div className="bg-slate-900/40 backdrop-blur-xl border border-white/5 rounded-[3rem] p-10 sm:p-12 space-y-8 shadow-2xl">
                    <h2 className="text-[10px] font-black text-[var(--orange)] uppercase tracking-[0.3em] flex items-center gap-4">
                       <span className="w-2 h-2 bg-[var(--orange)] rounded-full animate-pulse shadow-[0_0_10px_rgba(255,102,0,0.8)]"></span>
                       Punto de Control Logístico
                    </h2>

                    <div className="space-y-6">
                       <div className="space-y-2">
                           <label className="block text-[10px] font-black text-[#7CB9E8]/60 uppercase tracking-[0.3em] ml-2">Domicilio / Dirección del Local</label>
                           <input 
                             name="address" 
                             value={formData.address || ''} 
                             onChange={handleChange} 
                             placeholder="Se autocompletará con los datos anteriores..."
                             className="w-full bg-white/5 border border-white/10 text-white/50 rounded-2xl px-6 py-5 focus:ring-2 focus:ring-[var(--orange)] outline-none font-bold text-sm placeholder:text-slate-800 transition-all"
                             readOnly
                           />
                       </div>

                     <div className="space-y-4">
                        <label className="block text-[10px] font-black text-[#7CB9E8]/60 uppercase tracking-[0.3em] ml-2">Seleccioná tu ubicación exacta en el mapa</label>
                        <LocationPicker 
                          onChange={handleLocationChange} 
                        />
                     </div>
                      
                     {coords && (
                       <div className="bg-emerald-500/5 border border-emerald-500/10 rounded-2xl p-6 text-center animate-in fade-in zoom-in-95">
                          <p className="text-[10px] font-black text-emerald-400 uppercase tracking-widest mb-1">Coordenadas de Nodo</p>
                          <p className="text-emerald-300 font-mono text-xs tracking-tighter">{coords.lat.toFixed(6)}, {coords.lng.toFixed(6)}</p>
                       </div>
                     )}
                  </div>
               </div>

              {/* FOTO DE FACHADA */}
              <div className="bg-slate-900/40 backdrop-blur-xl border border-white/5 rounded-[3rem] p-10 sm:p-12 shadow-2xl">
                 <h2 className="text-[10px] font-black text-[#7CB9E8] uppercase tracking-[0.3em] flex items-center gap-4 mb-8">
                    <span className="w-2 h-2 bg-[#7CB9E8] rounded-full animate-pulse shadow-[0_0_10px_rgba(124,185,232,0.8)]"></span>
                    Fachada Digital
                 </h2>
                 <div className="flex flex-col items-center gap-8">
                    <div className="relative group">
                       <div className="absolute inset-0 bg-[#7CB9E8] rounded-full blur-2xl opacity-20 group-hover:opacity-40 transition-opacity"></div>
                       {formData.storefrontImageUrl ? (
                          <img src={formData.storefrontImageUrl} className="relative w-32 h-32 rounded-[2rem] object-cover border-4 border-white/10 shadow-2xl" alt="Preview"/>
                       ) : (
                          <div className="relative w-32 h-32 bg-white/5 border border-white/10 rounded-[2rem] flex items-center justify-center text-4xl opacity-20 group-hover:opacity-40 transition-opacity">�Y��</div>
                       )}
                    </div>
                    <label className="bg-white hover:bg-[#7CB9E8] text-[#001D44] px-10 py-4 rounded-2xl font-black text-[10px] uppercase tracking-widest cursor-pointer transition-all shadow-xl active:scale-95">
                       {formData.storefrontImageUrl ? 'Reemplazar' : '[ Vincular Imagen ]'}
                       <input type="file" accept="image/*" onChange={handleImageChange} className="hidden" />
                    </label>
                 </div>
              </div>

               {/* Referral Code (P19) */}
               <div className="bg-slate-900/40 backdrop-blur-xl border border-white/5 rounded-[3rem] p-10 sm:p-12 shadow-2xl">
                  <h2 className="text-[10px] font-black text-[#7CB9E8] uppercase tracking-[0.3em] flex items-center gap-4 mb-4">
                     <span className="w-2 h-2 bg-emerald-500 rounded-full animate-bounce shadow-[0_0_10px_rgba(16,185,129,0.8)]"></span>
                     Invitación
                  </h2>
                  <div className="space-y-2">
                    <label className="block text-[10px] font-black text-[#7CB9E8]/60 uppercase tracking-[0.3em] ml-2">¿Tenés un código de referido?</label>
                    <input
                      name="referralCode"
                      value={formData.referralCode}
                      onChange={(e) => setFormData({ ...formData, referralCode: e.target.value.toUpperCase() })}
                      placeholder="Ej: REF123XYZ"
                      className="w-full bg-white/5 border border-white/10 text-white rounded-2xl px-6 py-5 focus:ring-2 focus:ring-[#7CB9E8] outline-none font-bold text-sm placeholder:text-slate-800"
                    />
                    <p className="text-[9px] font-bold text-slate-500 ml-2 italic">Si te invitaron, ambos ganarán 50 puntos de lealtad.</p>
                  </div>
               </div>

              {/* BOT�"N FINAL */}
              <button 
                type="submit" 
                disabled={isLoading}
                className={`w-full font-black text-xs py-8 rounded-[2rem] transition-all shadow-2xl active:scale-95 disabled:opacity-50 uppercase tracking-[0.3em] ${
                  waitlistStatus.active 
                    ? 'bg-[#7CB9E8]/20 border-2 border-[#7CB9E8]/30 text-[#7CB9E8] hover:bg-[#7CB9E8] hover:text-white' 
                    : 'bg-[#7CB9E8] hover:bg-white text-[#00275B] shadow-[#7CB9E8]/20'
                }`}
              >
                 {isLoading ? 'Registrando Nodo...' : waitlistStatus.active ? '[ UNIRME A LA LISTA DE ESPERA ]' : '[ CREAR CUENTA COMERCIAL ]'}
              </button>
           </div>
        </form>

        <div className="mt-16 text-center text-white/20 font-black text-[10px] tracking-[0.4em] uppercase pb-20">
           ¿Ya tenés cuenta? 
           <Link href="/login" className="text-[#7CB9E8] hover:text-white transition-colors underline ml-3 underline-offset-4">Iniciar Sesión</Link>
        </div>
      </div>
    </div>
  );
}


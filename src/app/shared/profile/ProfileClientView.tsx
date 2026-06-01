"use client";

// TODO (FUTURO-03): Agregar campo de email editable en el perfil.
// Requiere: validación de formato, unicidad (email @unique en schema),
// y verificación via link enviado por Resend.

import React, { useState, useEffect } from 'react';
import DashboardLayout from '@/components/shared/DashboardLayout';
import { updateUserProfile } from '@/app/actions/profile';
import LoyaltyBadge from '@/components/shared/LoyaltyBadge';
import { getOrCreateReferralCode } from '@/app/actions/growth';
import { Copy, Gift, Award, Star } from 'lucide-react';
import { toast } from 'sonner';
import Link from 'next/link';
import NotificationSettings from '@/components/profile/NotificationSettings';
import { getOptimizedImageUrl, IMAGE_SIZES } from '@/lib/image-utils';

interface ProfileClientViewProps {
  initialUser: any;
}

export default function ProfileClientView({ initialUser }: ProfileClientViewProps) {
  const [user, setUser] = useState(initialUser);
  const [provinces, setProvinces] = useState<any[]>([]);
  const [cities, setCities] = useState<any[]>([]);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [referralCode, setReferralCode] = useState<string>('');
  const [message, setMessage] = useState<{ type: 'success' | 'error', text: string } | null>(null);
  const [isLocating, setIsLocating] = useState(false);
  const [resolvedLocationName, setResolvedLocationName] = useState('');

  useEffect(() => {
    fetch('/api/config/provinces')
      .then(res => res.json())
      .then(data => setProvinces(data))
      .catch(() => { /* provincias no disponibles �?" mostrar selector vacío */ });

    // Obtener código de referido
    getOrCreateReferralCode(user.id).then(res => {
      if (res.success && res.code) setReferralCode(res.code);
    });
  }, []);

  useEffect(() => {
    if (user.provinceId) {
      fetch(`/api/config/cities?provinceId=${user.provinceId}`)
        .then(res => res.json())
        .then(data => setCities(data))
        .catch(() => { /* ciudades no disponibles �?" mostrar selector vacío */ });
    }
  }, [user.provinceId]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setUser((prev: any) => ({ ...prev, [name]: value }));
  };

  const handleProvinceChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const provinceId = e.target.value;
    const provinceName = provinces.find(p => p.id === provinceId)?.name || '';
    setUser((prev: any) => ({ ...prev, provinceId, cityId: '', city: provinceName }));
    setCities([]);
  };

  const handleCityChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const cityId = e.target.value;
    const cityName = cities.find(c => c.id === cityId)?.name || '';
    const provinceName = provinces.find(p => p.id === user.provinceId)?.name || '';
    setUser((prev: any) => ({ ...prev, cityId, city: `${cityName}${cityName ? ', ' : ''}${provinceName}` }));
  };

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setSelectedFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setUser((prev: any) => ({ ...prev, storefrontImageUrl: reader.result as string }));
      };
      reader.readAsDataURL(file);
    }
  };

  const detectLocation = () => {
    if (!navigator.geolocation) {
      toast.error("Tu navegador no soporta geolocalización.");
      return;
    }
    setIsLocating(true);
    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const lat = position.coords.latitude;
        const lng = position.coords.longitude;
        setUser((prev: any) => ({ ...prev, latitude: lat, longitude: lng }));
        
        try {
          const response = await fetch(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}`, {
            headers: { 'Accept-Language': 'es' }
          });
          const data = await response.json();
          if (data && data.display_name) {
            setResolvedLocationName(data.display_name);
            toast.success("Ubicación detectada exitosamente.");
          } else {
            setResolvedLocationName(`Lat: ${lat.toFixed(4)}, Lng: ${lng.toFixed(4)}`);
          }
        } catch (err) {
          setResolvedLocationName(`Lat: ${lat.toFixed(4)}, Lng: ${lng.toFixed(4)}`);
          toast.success("Ubicación detectada.");
        } finally {
          setIsLocating(false);
        }
      },
      (error) => {
        toast.error("No se pudo obtener la ubicación. Por favor, permití el acceso al GPS.");
        setIsLocating(false);
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  // Autogenerar dirección concatenada si no se editó manualmente
  const generatedAddress = `${user.street || ''} ${user.streetNumber || ''}${user.apartment ? ', Depto ' + user.apartment : ''}${user.block ? ', Mza ' + user.block : ''}`.trim();

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    setMessage(null);

    const formData = new FormData();
    formData.append("userId", user.id);
    formData.append("storeName", user.storeName);
    formData.append("whatsappNumber", user.whatsappNumber);
    formData.append("city", user.city);
    formData.append("cityId", user.cityId || "");
    formData.append("provinceId", user.provinceId || "");
    formData.append("cuit", user.cuit || "");
    formData.append("address", user.address || generatedAddress);
    formData.append("street", user.street || "");
    formData.append("streetNumber", user.streetNumber || "");
    formData.append("block", user.block || "");
    formData.append("apartment", user.apartment || "");
    formData.append("latitude", user.latitude ? String(user.latitude) : "");
    formData.append("longitude", user.longitude ? String(user.longitude) : "");
    formData.append("storefrontImageUrl", user.storefrontImageUrl || "");
    
    if (selectedFile) {
      formData.append("imageFile", selectedFile);
    }

    const result = await updateUserProfile(formData);

    if (result.success) {
      setMessage({ type: 'success', text: 'Configuración actualizada correctamente.' });
      if (result.user) setUser(result.user);
    } else {
      setMessage({ type: 'error', text: 'Falla en actualización: ' + result.error });
    }
    setIsSaving(false);
  };

  return (
    <DashboardLayout role={user.role} userName={user.storeName}>
      <div className="max-w-5xl mx-auto py-6 md:py-12 px-4 md:px-6">
        
        <header className="mb-8 md:mb-12 animate-in fade-in slide-in-from-top-4 duration-500">
           <h1 className="text-2xl md:text-3xl lg:text-4xl font-black text-slate-900 tracking-tighter italic">GESTI�"N DE <span className="text-[#7CB9E8]">PERFIL</span></h1>
           <div className="flex items-center gap-3 mt-2 md:mt-4">
              <span className="w-1.5 h-1.5 rounded-full bg-[#7CB9E8] animate-pulse"></span>
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.3em]">Identidad y Configuración de Acceso a la Red</p>
           </div>
        </header>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 lg:gap-10">
           
           {/* AVATAR & STATS */}
           <div className="space-y-6 md:space-y-8 animate-in fade-in slide-in-from-left-4 duration-700">
              <div className="bg-white border border-slate-200 rounded-[2rem] md:rounded-[3rem] p-6 md:p-10 flex flex-col items-center text-center shadow-2xl shadow-slate-200/50 relative overflow-hidden">
                 <div className="absolute top-0 right-0 w-32 h-32 bg-[#F0F7FF] rounded-full translate-x-10 -translate-y-10 group-hover:scale-150 transition-transform opacity-30"></div>
                 
                 <div className="relative z-10">
                    <div className="relative group">
                       <div className="absolute inset-0 bg-[#7CB9E8] rounded-[2.5rem] blur-2xl opacity-0 group-hover:opacity-20 transition-opacity"></div>
                       {user.storefrontImageUrl ? (
                          <img 
                             src={getOptimizedImageUrl(user.storefrontImageUrl, IMAGE_SIZES.avatar)} 
                             alt="Fachada" 
                             className="relative w-32 h-32 rounded-[2rem] md:rounded-[2.5rem] object-cover shadow-2xl border-4 border-white mb-6 transition-transform group-hover:scale-105"
                             loading="lazy"
                             decoding="async"
                          />
                       ) : (
                          <div className="relative w-32 h-32 rounded-[2rem] md:rounded-[2.5rem] bg-gradient-to-tr from-[#00275B] to-[#7CB9E8] flex items-center justify-center text-4xl font-black text-white mb-6 shadow-2xl">
                             {user.storeName[0]}
                          </div>
                       )}
                    </div>
                    <h2 className="font-black text-2xl text-slate-900 tracking-tight leading-none mb-2">{user.storeName}</h2>
                    <span className="inline-block px-4 py-1.5 bg-slate-900 text-white font-black text-[9px] uppercase tracking-widest rounded-full">
                       {user.role} NODE
                    </span>
                 </div>
                 
                 <div className="w-full mt-8 md:mt-10 pt-6 md:pt-8 border-t border-slate-100 grid grid-cols-2 gap-4 md:gap-6 relative z-10">
                    <div>
                       <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-2">Network XP</p>
                       <div className="flex justify-center">
                          <LoyaltyBadge points={user.loyaltyPoints || 0} showPoints={true} />
                       </div>
                    </div>
                    <div>
                       <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-2">Trust Score</p>
                       <div className="font-black text-emerald-600 text-lg tracking-tighter">
                          {user.reputationScore || 100}%
                          <span className="block text-[8px] text-emerald-500 uppercase tracking-widest mt-0.5">Verified</span>
                       </div>
                    </div>
                 </div>
              </div>

               {/* INVITA Y GANA (P19) */}
               <div className="bg-[#7CB9E8] text-white rounded-[2rem] md:rounded-[2.5rem] p-6 md:p-8 shadow-2xl shadow-[#7CB9E8]/20 relative overflow-hidden group">
                  <div className="absolute -right-4 -bottom-4 w-32 h-32 bg-white/10 rounded-full blur-2xl group-hover:scale-150 transition-transform"></div>
                  <Gift className="w-8 h-8 mb-4 opacity-80" />
                  <h3 className="font-black text-xs uppercase tracking-[0.2em] mb-2">Invita y Gana</h3>
                  <p className="text-[10px] font-bold opacity-80 leading-relaxed mb-6">Comparte tu código y ambos ganarán 50 puntos de lealtad cuando tu invitado se registre.</p>
                  
                  <div className="bg-white/10 rounded-2xl p-4 flex items-center justify-between border border-white/20 min-h-[44px]">
                     <span className="font-mono font-black text-sm tracking-widest">{referralCode || 'GENERANDO...'}</span>
                     <button 
                        onClick={() => {
                           if (referralCode) {
                              navigator.clipboard.writeText(referralCode);
                              toast.success("Código copiado");
                           }
                        }}
                        className="p-2 hover:bg-white/20 rounded-lg transition-all min-h-[44px] min-w-[44px] flex items-center justify-center"
                     >
                        <Copy className="w-4 h-4" />
                     </button>
                  </div>
               </div>

               {/* RECOMPENSAS / BADGES (P20) */}
               <div className="bg-white border border-slate-200 rounded-[2rem] md:rounded-[2.5rem] p-6 md:p-8 shadow-xl">
                  <div className="flex items-center justify-between mb-6">
                     <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-2">
                        <Award className="w-4 h-4 text-[#7CB9E8]" /> Mis Medallas
                     </h3>
                     <span className="text-[9px] font-black text-[#7CB9E8] uppercase">3 / 12</span>
                  </div>

                  <div className="grid grid-cols-4 gap-4">
                     {[
                        { icon: <Star />, color: 'text-amber-500', bg: 'bg-amber-50', label: 'Pionero', active: true },
                        { icon: <Gift />, color: 'text-rose-500', bg: 'bg-rose-50', label: 'Invitador', active: user.loyaltyPoints > 50 },
                        { icon: <Award />, color: 'text-[#7CB9E8]', bg: 'bg-[#F0F7FF]', label: 'Cumplido', active: user.reputationScore >= 100 },
                        { icon: <Star />, color: 'text-slate-300', bg: 'bg-slate-50', label: 'Mayorista', active: false },
                     ].map((badge, i) => (
                        <div key={i} className={`flex flex-col items-center gap-2 ${!badge.active ? 'grayscale opacity-30' : ''}`}>
                           <div className={`w-12 h-12 rounded-2xl ${badge.bg} flex items-center justify-center ${badge.color} shadow-sm border border-white/50`}>
                              {React.cloneElement(badge.icon as React.ReactElement<any>, { className: "w-5 h-5" })}
                           </div>
                           <span className="text-[8px] font-black uppercase tracking-tighter text-slate-500">{badge.label}</span>
                        </div>
                     ))}
                  </div>
               </div>

              {/* FOTO DE FACHADA ACTION */}
               {user.role === 'MINORISTA' && (
                 <div className="bg-slate-950 text-white rounded-[2rem] md:rounded-[2.5rem] p-6 md:p-8 shadow-2xl border border-white/5">
                    <p className="text-[10px] font-black uppercase tracking-[0.3em] text-[#7CB9E8] mb-6 underline underline-offset-8">Frente del Comercio</p>
                    <div className="space-y-4">
                       <input 
                          type="file" 
                          accept="image/*"
                          onChange={handleImageChange}
                          className="hidden" 
                          id="photo-upload"
                       />
                       <label 
                          htmlFor="photo-upload"
                          className="block w-full text-center py-4 bg-white/5 hover:bg-white/10 border border-white/10 rounded-2xl text-[10px] font-black cursor-pointer transition-all uppercase tracking-[0.2em] italic min-h-[44px] flex items-center justify-center"
                       >
                          [ ACTUALIZAR IMAGEN ]
                       </label>
                    </div>
                 </div>
               )}
           </div>

           {/* FORM */}
           <div className="lg:col-span-2 animate-in fade-in slide-in-from-right-4 duration-1000">
              <div className="bg-white border border-slate-200 rounded-[2rem] md:rounded-[3.5rem] p-6 sm:p-10 md:p-14 shadow-2xl relative">
                 <form onSubmit={handleSave} className="space-y-12">
                    
                    {message && (
                       <div className={`p-6 rounded-[2rem] font-black text-[10px] uppercase tracking-widest text-center shadow-inner animate-in zoom-in-95 ${message.type === 'success' ? 'bg-emerald-500/10 text-emerald-600 border border-emerald-500/20' : 'bg-rose-500/10 text-rose-600 border border-rose-500/20'}`}>
                          {message.text}
                       </div>
                    )}

                    {/* DATOS BÁSICOS */}
                    <div className="space-y-8">
                       <h3 className="text-xs font-black text-slate-900 uppercase tracking-[0.3em] flex items-center gap-4">
                          <span className="w-1.5 h-6 bg-[#7CB9E8] rounded-full"></span> 
                          Identidad e Información Comercial
                       </h3>
                       <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                          <div className="space-y-2">
                             <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Nombre Comercial</label>
                             <input name="storeName" value={user.storeName} onChange={handleChange} className="w-full px-6 py-5 bg-slate-50 border border-slate-200 rounded-2xl focus:ring-2 focus:ring-[#00275B] outline-none font-bold text-sm transition-all"/>
                          </div>
                          <div className="space-y-2">
                             <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">WhatsApp Seguro</label>
                             <input name="whatsappNumber" value={user.whatsappNumber} onChange={handleChange} className="w-full px-6 py-5 bg-slate-50 border border-slate-200 rounded-2xl focus:ring-2 focus:ring-[#00275B] outline-none font-bold text-sm transition-all"/>
                          </div>
                          
                          <div className="space-y-2">
                             <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Provincia</label>
                             <select name="provinceId" value={user.provinceId || ''} onChange={handleProvinceChange} className="w-full px-6 py-5 bg-slate-50 border border-slate-200 rounded-2xl focus:ring-2 focus:ring-[#00275B] outline-none font-bold text-sm transition-all appearance-none">
                                <option value="">Seleccionar Provincia...</option>
                                {provinces.map(p => (
                                  <option key={p.id} value={p.id}>{p.name}</option>
                                ))}
                             </select>
                          </div>
                          <div className="space-y-2">
                             <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Ciudad</label>
                             <select name="cityId" value={user.cityId || ''} onChange={handleCityChange} disabled={!user.provinceId} className="w-full px-6 py-5 bg-slate-50 border border-slate-200 rounded-2xl focus:ring-2 focus:ring-[#00275B] outline-none font-bold text-sm transition-all appearance-none disabled:opacity-50">
                                <option value="">Seleccionar Ciudad...</option>
                                {cities.map(c => (
                                  <option key={c.id} value={c.id}>{c.name}</option>
                                ))}
                             </select>
                          </div>

                          <div className="space-y-2">
                             <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">CUIT</label>
                             <input name="cuit" value={user.cuit || ''} onChange={handleChange} placeholder="XX-XXXXXXXX-X" className="w-full px-6 py-5 bg-slate-50 border border-slate-200 rounded-2xl focus:ring-2 focus:ring-[#00275B] outline-none font-bold text-sm transition-all"/>
                          </div>
                       </div>
                    </div>

                    {/* UBICACI�"N EXACTA */}
                    <div className="space-y-8">
                       <h3 className="text-xs font-black text-slate-900 uppercase tracking-[0.3em] flex items-center gap-4">
                          <span className="w-1.5 h-6 bg-emerald-500 rounded-full"></span> 
                          Ubicación del Nodo en la Red
                       </h3>
                       <div className="space-y-8">
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                            <div className="space-y-2">
                               <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Calle o Manzana</label>
                               <input name="street" value={user.street || ''} onChange={handleChange} placeholder="Av. Principal / Mza 4" className="w-full px-6 py-5 bg-slate-50 border border-slate-200 rounded-2xl focus:ring-2 focus:ring-emerald-500 outline-none font-bold text-sm transition-all"/>
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                              <div className="space-y-2">
                                 <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Altura</label>
                                 <input name="streetNumber" value={user.streetNumber || ''} onChange={handleChange} placeholder="123" className="w-full px-6 py-5 bg-slate-50 border border-slate-200 rounded-2xl focus:ring-2 focus:ring-emerald-500 outline-none font-bold text-sm transition-all"/>
                              </div>
                              <div className="space-y-2">
                                 <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Depto / Bloque</label>
                                 <input name="apartment" value={user.apartment || ''} onChange={handleChange} placeholder="4B" className="w-full px-6 py-5 bg-slate-50 border border-slate-200 rounded-2xl focus:ring-2 focus:ring-emerald-500 outline-none font-bold text-sm transition-all"/>
                              </div>
                            </div>
                          </div>

                          <div className="space-y-2">
                             <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Domicilio de Entrega</label>
                             <input name="address" value={user.address || generatedAddress} readOnly className="w-full px-6 py-5 bg-slate-50 border border-slate-200 rounded-2xl outline-none font-bold text-sm text-slate-400 transition-all"/>
                          </div>

                          <div className="space-y-4 pt-4 border-t border-slate-100">
                             <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Mi Ubicación</h4>
                             <div className="flex flex-col sm:flex-row gap-4 items-center">
                                <button
                                   type="button"
                                   onClick={detectLocation}
                                   disabled={isLocating}
                                   className="w-full sm:w-auto bg-[#D6EBF7] hover:bg-[#c2e2f3] text-[#4A90B8] font-black uppercase tracking-wider text-[10px] py-4 px-6 rounded-2xl transition-all flex items-center justify-center gap-2"
                                >
                                   <span>{isLocating ? 'Detectando...' : 'Detectar mi ubicación'}</span>
                                </button>
                                <div className="text-left w-full sm:flex-1 text-[11px] font-bold text-slate-500">
                                   {user.latitude && user.longitude ? (
                                     <div>
                                       <p>Coordenadas: <span className="text-slate-800">{Number(user.latitude).toFixed(5)}, {Number(user.longitude).toFixed(5)}</span></p>
                                       {resolvedLocationName && (
                                         <p className="mt-0.5">Ubicación resuelta: <span className="text-slate-800">{resolvedLocationName}</span></p>
                                       )}
                                     </div>
                                   ) : (
                                     <p className="italic">Ubicación geográfica no detectada.</p>
                                   )}
                                </div>
                             </div>
                          </div>
                       </div>
                    </div>

                    <div className="pt-8">
                       <button 
                         type="submit"
                         disabled={isSaving}
                         className="w-full bg-slate-900 hover:bg-[#7CB9E8] text-white font-black py-7 rounded-3xl shadow-2xl shadow-slate-900/20 active:scale-[0.98] transition-all disabled:opacity-50 text-xs uppercase tracking-[0.4em]"
                       >
                         {isSaving ? 'Guardando...' : 'Guardar Cambios'}
                       </button>
                    </div>

                 </form>
              </div>
           </div>

        </div>
      </div>
    </DashboardLayout>
  );
}


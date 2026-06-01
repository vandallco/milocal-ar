"use client";

import React, { useState } from 'react';
import { createFlashDeal } from '@/app/actions/deals';
import RadiusSelector from '@/components/shared/RadiusSelector';
import RegionPicker from '@/components/shared/RegionPicker';
import { Role } from '@prisma/client';
import { LABEL_CLASS } from '@/lib/design-tokens';
import { useFocusTrap } from '@/hooks/use-focus-trap';
import { useEscapeKey } from '@/hooks/use-escape-key';

interface Product {
    id: string;
    productId: string;
    productName: string;
    productBrand: string;
    wholesalePrice: number;
}

interface FlashDealModalProps {
    isOpen: boolean;
    onClose: () => void;
    inventory: Product[];
    profile: any; // UserProfile
}

export default function FlashDealModal({ isOpen, onClose, inventory, profile }: FlashDealModalProps) {
    const [selectedProductId, setSelectedProductId] = useState('');
    const [promoPrice, setPromoPrice] = useState<number | ''>('');
    const [stockLimit, setStockLimit] = useState<number | ''>('');
    const [duration, setDuration] = useState(4); // default 4 hours
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [error, setError] = useState<string | null>(null);

    // Segmentación
    const [targetRoles, setTargetRoles] = useState<Role[]>([Role.MINORISTA]);
    const [targetingMode, setTargetingMode] = useState<'RADIUS' | 'REGIONS'>(profile.role === 'FABRICA' ? 'REGIONS' : 'RADIUS');
    const [radius, setRadius] = useState(profile.defaultDeliveryRadius || 1);
    const [offersDelivery, setOffersDelivery] = useState(true);
    const [deliveryCost, setDeliveryCost] = useState<number | ''>('');
    const [regions, setRegions] = useState<{ provinces: string[], cities: string[] }>({ provinces: [], cities: [] });

    const modalRef = useFocusTrap(isOpen);
    useEscapeKey(onClose, isOpen);

    if (!isOpen) return null;

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!selectedProductId || !promoPrice || !stockLimit) return;

        setIsSubmitting(true);
        setError(null);

        try {
            const result = await createFlashDeal({
                productId: selectedProductId,
                promoPrice: Number(promoPrice),
                stockLimit: Number(stockLimit),
                hoursDuration: duration,
                targetRoles,
                deliveryRadius: (targetingMode === 'RADIUS' && offersDelivery) ? radius : undefined,
                deliveryCost: offersDelivery && deliveryCost !== '' ? Number(deliveryCost) : null,
                targetProvinces: targetingMode === 'REGIONS' ? regions.provinces : undefined,
                targetCities: targetingMode === 'REGIONS' ? regions.cities : undefined
            });

            if (result.success) {
                onClose();
                alert("¡OFERTA FLASH LANZADA CON �?XITO!");
            } else {
                setError(result.error || "Error desconocido");
            }
        } catch (err: any) {
            setError(err.message);
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
            <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" onClick={onClose}></div>
            <div ref={modalRef} role="dialog" aria-modal="true" className="relative w-full max-w-2xl bg-white rounded-modal shadow-2xl border border-white/20 overflow-hidden animate-in zoom-in-95 duration-200 h-[90vh] flex flex-col">
                
                <div className="bg-primary p-8 text-white relative">
                    <div className="absolute top-0 right-0 p-4 opacity-10 text-6xl">�s�</div>
                    <h2 className="text-2xl font-black uppercase tracking-tight italic">Lanzar Oferta Flash</h2>
                    <p className="text-[#7CB9E8] text-[10px] font-black uppercase tracking-[0.2em] mt-1">Impulsa tus ventas hoy</p>
                    <button onClick={onClose} className="absolute top-6 right-6 text-white/50 hover:text-white text-2xl" aria-label="Cerrar modal">&times;</button>
                </div>

                <form onSubmit={handleSubmit} className="p-8 space-y-6 overflow-y-auto flex-1">
                    {error && (
                        <div className="bg-rose-50 border border-rose-100 p-4 rounded-xl text-rose-600 text-xs font-bold">
                            �s�️ {error}
                        </div>
                    )}

                    <div className="space-y-2">
                        <label className={`${LABEL_CLASS} text-slate-400 ml-1`}>Seleccionar Producto</label>
                        <select 
                            value={selectedProductId}
                            onChange={(e) => setSelectedProductId(e.target.value)}
                            className="w-full px-4 py-3.5 bg-slate-50 border border-slate-200 rounded-2xl focus:ring-2 focus:ring-[#7CB9E8] outline-none font-bold text-slate-700 appearance-none"
                            required
                        >
                            <option value="">-- Elige un producto --</option>
                            {inventory.map(item => (
                                <option key={item.productId} value={item.productId}>
                                    {item.productBrand} - {item.productName} (${item.wholesalePrice})
                                </option>
                            ))}
                        </select>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <label className={`${LABEL_CLASS} text-slate-400 ml-1`}>Precio Promo</label>
                            <input 
                                type="number"
                                value={promoPrice}
                                onChange={(e) => setPromoPrice(e.target.value ? Number(e.target.value) : '')}
                                className="w-full px-4 py-3.5 bg-emerald-50 border border-emerald-100 rounded-2xl focus:ring-2 focus:ring-emerald-500 outline-none font-black text-emerald-600"
                                placeholder="$ 0.00"
                                required
                            />
                        </div>
                        <div className="space-y-2">
                            <label className={`${LABEL_CLASS} text-slate-400 ml-1`}>Stock Límite</label>
                            <input 
                                type="number"
                                value={stockLimit}
                                onChange={(e) => setStockLimit(e.target.value ? Number(e.target.value) : '')}
                                className="w-full px-4 py-3.5 bg-slate-50 border border-slate-200 rounded-2xl focus:ring-2 focus:ring-[#7CB9E8] outline-none font-black text-slate-700"
                                placeholder="Cant."
                                required
                            />
                        </div>
                    </div>

                    <div className="space-y-4 pt-4 border-t border-slate-100">
                        <label className={`${LABEL_CLASS} text-slate-400 ml-1`}>¿Quiénes podrán ver esta oferta?</label>
                        <div className="flex gap-4">
                            {[Role.MINORISTA, Role.MAYORISTA].map(role => (
                                <button
                                    key={role}
                                    type="button"
                                    onClick={() => {
                                        setTargetRoles(prev => 
                                            prev.includes(role) ? prev.filter(r => r !== role) : [...prev, role]
                                        );
                                    }}
                                    className={`flex-1 py-4 rounded-2xl text-[10px] font-black transition-all border ${targetRoles.includes(role) ? 'bg-[#7CB9E8] text-white border-[#7CB9E8] shadow-lg' : 'bg-slate-50 text-slate-400 border-slate-100'}`}
                                >
                                    {role === Role.MINORISTA ? '�Y�� MINORISTAS' : '�Y�� MAYORISTAS'}
                                </button>
                            ))}
                        </div>
                    </div>

                    <div className="space-y-4 pt-4 border-t border-slate-100 pb-10">
                        <div className="flex items-center justify-between">
                            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Segmentación Geográfica</label>
                            <div className="flex bg-slate-100 p-1 rounded-xl">
                                <button 
                                  type="button"
                                  onClick={() => setTargetingMode('RADIUS')}
                                  className={`px-3 py-1 text-[8px] font-bold rounded-lg transition-all ${targetingMode === 'RADIUS' ? 'bg-white shadow-sm' : 'text-slate-400'}`}
                                >
                                    RADIO
                                </button>
                                <button 
                                  type="button"
                                  onClick={() => setTargetingMode('REGIONS')}
                                  className={`px-3 py-1 text-[8px] font-bold rounded-lg transition-all ${targetingMode === 'REGIONS' ? 'bg-white shadow-sm' : 'text-slate-400'}`}
                                >
                                    REGIONES
                                </button>
                            </div>
                        </div>

                        {/* ¿Ofrece Reparto? */}
                        <div className="space-y-1.5 pb-2">
                          <label className="text-[10px] font-black uppercase tracking-widest text-slate-500">
                            ¿Ofrecés reparto?
                          </label>
                          <div className="grid grid-cols-2 gap-2">
                            <button
                              type="button"
                              onClick={() => setOffersDelivery(true)}
                              className={`py-3 rounded-2xl text-center text-[9px] font-black uppercase tracking-widest transition-all ${
                                offersDelivery
                                  ? 'bg-emerald-500 text-white'
                                  : 'bg-slate-50 text-slate-400 border border-slate-100'
                              }`}
                            >
                              �Yss Con Reparto
                            </button>
                            <button
                              type="button"
                              onClick={() => setOffersDelivery(false)}
                              className={`py-3 rounded-2xl text-center text-[9px] font-black uppercase tracking-widest transition-all ${
                                !offersDelivery
                                  ? 'bg-primary text-white'
                                  : 'bg-slate-50 text-slate-400 border border-slate-100'
                              }`}
                            >
                              �Y�� Solo Retiro
                            </button>
                          </div>
                        </div>

                        {/* Si ofrece reparto, mostrar costo */}
                        {offersDelivery && (
                          <div className="space-y-1.5 pb-2">
                            <label className="text-[10px] font-black uppercase tracking-widest text-slate-500">
                              Costo de envío
                            </label>
                            <div className="grid grid-cols-2 gap-2">
                              <button
                                type="button"
                                onClick={() => setDeliveryCost('')}
                                className={`py-2.5 rounded-2xl text-center text-[9px] font-black uppercase tracking-widest transition-all ${
                                  deliveryCost === ''
                                    ? 'bg-emerald-500 text-white'
                                    : 'bg-slate-50 text-slate-400 border border-slate-100'
                                }`}
                              >
                                ño. Gratis
                              </button>
                              <button
                                type="button"
                                onClick={() => setDeliveryCost(1500)}
                                className={`py-2.5 rounded-2xl text-center text-[9px] font-black uppercase tracking-widest transition-all ${
                                  deliveryCost !== ''
                                    ? 'bg-amber-500 text-white'
                                    : 'bg-slate-50 text-slate-400 border border-slate-100'
                                }`}
                              >
                                �Y'� Con Costo
                              </button>
                            </div>
                            {deliveryCost !== '' && (
                              <input
                                type="number"
                                value={deliveryCost}
                                onChange={(e) => setDeliveryCost(e.target.value ? Number(e.target.value) : '')}
                                placeholder="Ej: 1500"
                                min="0"
                                className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl text-sm font-black text-slate-900 placeholder:text-slate-300 focus:outline-none focus:ring-2 focus:ring-primary/20"
                              />
                            )}
                          </div>
                        )}

                        {targetingMode === 'RADIUS' && offersDelivery ? (
                            <RadiusSelector 
                                lat={profile.latitude} 
                                lng={profile.longitude} 
                                wholesalerId={profile.id}
                                initialRadius={radius}
                                onChange={setRadius} 
                            />
                        ) : (
                            <RegionPicker 
                                initialRoles={targetRoles} 
                                onChange={(data) => {
                                    setRegions({ provinces: data.provinces, cities: data.cities });
                                    setTargetRoles(data.roles as Role[]);
                                }}
                            />
                        )}
                    </div>

                    <button 
                        type="submit"
                        disabled={isSubmitting}
                        className="w-full bg-primary text-white font-black py-6 rounded-[1.5rem] shadow-xl shadow-[#00275B]/20 active:scale-95 transition-all disabled:opacity-50 uppercase tracking-widest text-[10px] mt-4 z-50 sticky bottom-0"
                    >
                        {isSubmitting ? 'LANZANDO...' : '�Ys? LANZAR OFERTA AHORA'}
                    </button>
                </form>
            </div>
        </div>
    );
}


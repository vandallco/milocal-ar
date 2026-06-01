// src/components/mayorista/offer-form.tsx
"use client";

import { useState, useEffect } from 'react';
import { createOffer } from '@/app/actions/offers/create';
import { Tag, HelpCircle, AlertCircle, CheckCircle2 } from 'lucide-react';

interface OfferFormProps {
  onSuccess?: () => void;
}

export default function OfferForm({ onSuccess }: OfferFormProps) {
  const [products, setProducts] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  
  const [productId, setProductId] = useState('');
  const [productName, setProductName] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [pricePerUnit, setPricePerUnit] = useState(0);
  const [stock, setStock] = useState(100);
  const [minQuantity, setMinQuantity] = useState(1);
  const [description, setDescription] = useState('');
  
  // Canales y Destacados
  const [channels, setChannels] = useState<string[]>(['app_todas']);
  const [featuredEnabled, setFeaturedEnabled] = useState(false);
  const [flashDealEnabled, setFlashDealEnabled] = useState(false);
  
  // Flash Deal Detalle
  const [flashDealPrice, setFlashDealPrice] = useState(0);
  const [flashDealStartAt, setFlashDealStartAt] = useState('');
  const [flashDealDurationMinutes, setFlashDealDurationMinutes] = useState(120);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Cargar productos de inventario y categorías
  useEffect(() => {
    // Cargar productos del inventario del mayorista
    fetch('/api/productos')
      .then(res => res.json())
      .then(data => {
        if (data.products) setProducts(data.products);
      });
      
    // Cargar categorías
    fetch('/api/categories')
      .then(res => res.json())
      .then(data => {
        if (data.categories) setCategories(data.categories);
      });

    // Cargar borrador guardado en localStorage al montar (solo en cliente)
    try {
      const savedDraft = localStorage.getItem('milocal_offer_draft');
      if (savedDraft) {
        const draft = JSON.parse(savedDraft);
        if (draft.productId) setProductId(draft.productId);
        if (draft.productName) setProductName(draft.productName);
        if (draft.categoryId) setCategoryId(draft.categoryId);
        if (draft.pricePerUnit) setPricePerUnit(draft.pricePerUnit);
        if (draft.stock) setStock(draft.stock);
        if (draft.minQuantity) setMinQuantity(draft.minQuantity);
        if (draft.description) setDescription(draft.description);
        if (draft.channels) setChannels(draft.channels);
        if (draft.featuredEnabled !== undefined) setFeaturedEnabled(draft.featuredEnabled);
        if (draft.flashDealEnabled !== undefined) setFlashDealEnabled(draft.flashDealEnabled);
        if (draft.flashDealPrice) setFlashDealPrice(draft.flashDealPrice);
        if (draft.flashDealStartAt) setFlashDealStartAt(draft.flashDealStartAt);
        if (draft.flashDealDurationMinutes) setFlashDealDurationMinutes(draft.flashDealDurationMinutes);
      }
    } catch (e) {
      console.error('Error al cargar el borrador de la oferta:', e);
    }
  }, []);

  // Guardar borrador automáticamente en localStorage cuando cambia el estado
  useEffect(() => {
    // Solo guardamos si el componente ya está montado y no está cargando el estado inicial
    if (!products.length && !categories.length) return;
    
    const draft = {
      productId,
      productName,
      categoryId,
      pricePerUnit,
      stock,
      minQuantity,
      description,
      channels,
      featuredEnabled,
      flashDealEnabled,
      flashDealPrice,
      flashDealStartAt,
      flashDealDurationMinutes,
    };
    try {
      localStorage.setItem('milocal_offer_draft', JSON.stringify(draft));
    } catch (e) {
      console.error('Error al guardar el borrador de la oferta:', e);
    }
  }, [
    productId,
    productName,
    categoryId,
    pricePerUnit,
    stock,
    minQuantity,
    description,
    channels,
    featuredEnabled,
    flashDealEnabled,
    flashDealPrice,
    flashDealStartAt,
    flashDealDurationMinutes,
    products.length,
    categories.length
  ]);

  const handleChannelToggle = (channel: string) => {
    if (channels.includes(channel)) {
      setChannels(channels.filter(c => c !== channel));
    } else {
      setChannels([...channels, channel]);
    }
  };

  // Calcular el costo estimado de créditos
  const getCreditCost = () => {
    let cost = 0;
    if (channels.includes('whatsapp')) cost += 3;
    if (featuredEnabled) cost += 5;
    if (flashDealEnabled) cost += 5;
    return cost;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setSuccess(null);

    try {
      const result = await createOffer({
        productId,
        productName: productId === 'new' ? productName : undefined,
        categoryId: productId === 'new' ? categoryId : undefined,
        pricePerUnit,
        stock,
        minQuantity,
        channels,
        featuredEnabled,
        flashDealEnabled,
        flashDealPrice: flashDealEnabled ? flashDealPrice : undefined,
        flashDealStartAt: flashDealEnabled ? flashDealStartAt || new Date().toISOString() : undefined,
        flashDealDurationMinutes,
        description,
      });

      if (result.success) {
        setSuccess(result.message || '¡Oferta publicada con éxito!');
        // Limpiar el borrador de localStorage
        try {
          localStorage.removeItem('milocal_offer_draft');
        } catch (e) {
          console.error('Error al remover borrador de localStorage:', e);
        }

        // Resetear form
        setProductId('');
        setProductName('');
        setCategoryId('');
        setPricePerUnit(0);
        setStock(100);
        setMinQuantity(1);
        setDescription('');
        setChannels(['app_todas']);
        setFeaturedEnabled(false);
        setFlashDealEnabled(false);
        setFlashDealPrice(0);
        setFlashDealStartAt('');
        
        if (onSuccess) onSuccess();
      } else {
        setError(result.error || 'Ocurrió un error al publicar la oferta.');
      }
    } catch (err: any) {
      setError(err.message || 'Error de servidor.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="bg-white border border-slate-100 rounded-[2.5rem] p-6 shadow-sm space-y-6 max-w-lg mx-auto">
      <div className="flex items-center gap-2 border-b border-slate-100 pb-4 mb-4">
        <Tag className="w-5 h-5 text-[#7BB3D9]" />
        <div>
          <h3 className="text-sm font-black uppercase tracking-tight">Nueva Oferta</h3>
          <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Publicá un producto para tus minoristas</p>
        </div>
      </div>

      {success && (
        <div className="bg-[#22C55E]/15 border border-[#22C55E]/30 text-[#22C55E] text-xs font-bold rounded-2xl p-4 flex gap-2 items-center">
          <CheckCircle2 className="w-5 h-5 shrink-0" />
          <span>{success}</span>
        </div>
      )}

      {error && (
        <div className="bg-[#EF4444]/15 border border-[#EF4444]/30 text-[#EF4444] text-xs font-bold rounded-2xl p-4 flex gap-2 items-center">
          <AlertCircle className="w-5 h-5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Producto */}
      <div className="space-y-2">
        <label className="text-[10px] font-black uppercase tracking-widest text-slate-400">Producto</label>
        <select 
          value={productId}
          onChange={(e) => setProductId(e.target.value)}
          className="w-full text-xs font-bold py-3.5 px-4 bg-slate-50 border border-slate-100 rounded-2xl outline-none focus:ring-2 focus:ring-[#7BB3D9]"
          required
        >
          <option value="">Selecciona un producto del inventario</option>
          {products.map(p => (
            <option key={p.id} value={p.id}>{p.name} ({p.brand})</option>
          ))}
          <option value="new" className="text-[#4A90B8] font-black">+ Crear Producto Nuevo</option>
        </select>
      </div>

      {/* Inputs condicionales para producto nuevo */}
      {productId === 'new' && (
        <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100 space-y-4">
          <div className="space-y-2">
            <label className="text-[9px] font-black uppercase tracking-widest text-slate-400">Nombre del Producto nuevo</label>
            <input 
              type="text" 
              value={productName}
              onChange={(e) => setProductName(e.target.value)}
              placeholder="Ej. Coca Cola Zero 1.5L"
              className="w-full text-xs font-bold py-3.5 px-4 bg-white border border-slate-100 rounded-2xl outline-none"
              required
            />
          </div>

          <div className="space-y-2">
            <label className="text-[9px] font-black uppercase tracking-widest text-slate-400">Categoría</label>
            <select 
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              className="w-full text-xs font-bold py-3.5 px-4 bg-white border border-slate-100 rounded-2xl outline-none"
              required
            >
              <option value="">Selecciona la categoría</option>
              {categories.map(c => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </div>
        </div>
      )}

      {/* Precios y Stock */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="space-y-2">
          <label className="text-[10px] font-black uppercase tracking-widest text-slate-400">Precio normal</label>
          <input 
            type="number" 
            value={pricePerUnit || ''}
            onChange={(e) => setPricePerUnit(Number(e.target.value))}
            placeholder="$"
            className="w-full text-xs font-bold py-3.5 px-4 bg-slate-50 border border-slate-100 rounded-2xl outline-none"
            required
          />
        </div>
        
        <div className="space-y-2">
          <label className="text-[10px] font-black uppercase tracking-widest text-slate-400">Stock</label>
          <input 
            type="number" 
            value={stock || ''}
            onChange={(e) => setStock(Number(e.target.value))}
            className="w-full text-xs font-bold py-3.5 px-4 bg-slate-50 border border-slate-100 rounded-2xl outline-none"
            required
          />
        </div>

        <div className="space-y-2">
          <label className="text-[10px] font-black uppercase tracking-widest text-slate-400">Mín. Compra</label>
          <input 
            type="number" 
            value={minQuantity || ''}
            onChange={(e) => setMinQuantity(Number(e.target.value))}
            className="w-full text-xs font-bold py-3.5 px-4 bg-slate-50 border border-slate-100 rounded-2xl outline-none"
            required
          />
        </div>
      </div>

      <div className="space-y-2">
        <label className="text-[10px] font-black uppercase tracking-widest text-slate-400">Descripción Corta (opcional)</label>
        <textarea 
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          maxLength={200}
          placeholder="Ej: Entrega inmediata, oferta limitada..."
          className="w-full text-xs font-bold py-3 px-4 bg-slate-50 border border-slate-100 rounded-2xl outline-none h-20 resize-none"
        />
      </div>

      {/* Selección de Canales de Venta */}
      <div className="space-y-3">
        <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 block">Canales de Publicación</label>
        <div className="grid grid-cols-3 gap-3">
          <button
            type="button"
            onClick={() => handleChannelToggle('app_todas')}
            className={`py-3.5 px-3 rounded-2xl border text-[10px] font-black uppercase tracking-wider text-center transition-all ${
              channels.includes('app_todas') ? 'border-[#7BB3D9] bg-[#D6EBF7] text-[#4A90B8]' : 'border-slate-100 bg-slate-50 text-slate-400'
            }`}
          >
            Todas (Gratis)
          </button>
          
          <button
            type="button"
            onClick={() => handleChannelToggle('app_cercania')}
            className={`py-3.5 px-3 rounded-2xl border text-[10px] font-black uppercase tracking-wider text-center transition-all ${
              channels.includes('app_cercania') ? 'border-[#7BB3D9] bg-[#D6EBF7] text-[#4A90B8]' : 'border-slate-100 bg-slate-50 text-slate-400'
            }`}
          >
            Cercanía (Gratis)
          </button>

          <button
            type="button"
            onClick={() => handleChannelToggle('whatsapp')}
            className={`py-3.5 px-3 rounded-2xl border text-[10px] font-black uppercase tracking-wider text-center transition-all ${
              channels.includes('whatsapp') ? 'border-[#7BB3D9] bg-[#D6EBF7] text-[#4A90B8]' : 'border-slate-100 bg-slate-50 text-slate-400'
            }`}
          >
            �Y'� WhatsApp (3cr)
          </button>
        </div>
      </div>

      {/* Opciones de Promoción (Destacado y Oferta Flash) */}
      <div className="space-y-4 pt-2 border-t border-slate-100">
        <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 block">Promociones Adicionales</label>
        
        {/* Featured */}
        <label className="flex items-center justify-between bg-slate-50 p-4 rounded-2xl border border-slate-100 min-h-[44px] cursor-pointer">
          <div>
            <span className="text-xs font-black text-slate-800 block">⭐ Destacar en Top 3</span>
            <span className="text-[9px] text-slate-400 font-bold uppercase tracking-wider">Aparece en los primeros resultados. Costo: 5 créditos/día</span>
          </div>
          <input 
            type="checkbox" 
            checked={featuredEnabled}
            onChange={(e) => setFeaturedEnabled(e.target.checked)}
            className="w-6 h-6 rounded border-slate-200 text-[#7BB3D9] focus:ring-[#7BB3D9]"
          />
        </label>

        {/* Flash Deal */}
        <div className="bg-slate-50 p-4 rounded-3xl border border-slate-100 space-y-4">
          <label className="flex items-center justify-between min-h-[44px] cursor-pointer">
            <div>
              <span className="text-xs font-black text-slate-800 block">�Y"� Activar Oferta Flash</span>
              <span className="text-[9px] text-slate-400 font-bold uppercase tracking-wider">Oferta relámpago limitada por tiempo. Costo: 5 créditos/día</span>
            </div>
            <input 
              type="checkbox" 
              checked={flashDealEnabled}
              onChange={(e) => setFlashDealEnabled(e.target.checked)}
              className="w-6 h-6 rounded border-slate-200 text-[#7BB3D9] focus:ring-[#7BB3D9]"
            />
          </label>

          {flashDealEnabled && (
            <div className="grid grid-cols-2 gap-4 pt-2 border-t border-slate-200/60 animate-in fade-in duration-300">
              <div className="space-y-2">
                <label className="text-[9px] font-black uppercase tracking-widest text-slate-400">Precio Especial Flash</label>
                <input 
                  type="number" 
                  value={flashDealPrice || ''}
                  onChange={(e) => setFlashDealPrice(Number(e.target.value))}
                  placeholder="$"
                  className="w-full text-xs font-bold py-3.5 px-4 bg-white border border-slate-100 rounded-2xl outline-none"
                  required
                />
              </div>

              <div className="space-y-2">
                <label className="text-[9px] font-black uppercase tracking-widest text-slate-400">Duración (minutos)</label>
                <select 
                  value={flashDealDurationMinutes}
                  onChange={(e) => setFlashDealDurationMinutes(Number(e.target.value))}
                  className="w-full text-xs font-bold py-3.5 px-4 bg-white border border-slate-100 rounded-2xl outline-none"
                >
                  <option value={60}>60 minutos</option>
                  <option value={120}>120 minutos</option>
                  <option value={180}>180 minutos</option>
                  <option value={240}>240 minutos</option>
                </select>
              </div>

              <div className="space-y-2 col-span-2">
                <label className="text-[9px] font-black uppercase tracking-widest text-slate-400">Fecha/Hora de Inicio</label>
                <input 
                  type="datetime-local" 
                  value={flashDealStartAt}
                  onChange={(e) => setFlashDealStartAt(e.target.value)}
                  className="w-full text-xs font-bold py-3.5 px-4 bg-white border border-slate-100 rounded-2xl outline-none"
                />
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Costo Resumen */}
      <div className="bg-[#D6EBF7]/40 border border-[#7BB3D9]/25 rounded-2xl p-4 space-y-2">
        <div className="flex justify-between items-center">
          <div>
            <span className="text-[10px] font-black text-[#4A90B8] uppercase tracking-wider block">Costo de Publicación</span>
            <span className="text-[9px] text-slate-400 font-bold uppercase tracking-wider">Consume de tu saldo de créditos</span>
          </div>
          <span className="text-base font-black text-[#4A90B8]">{getCreditCost()} créditos</span>
        </div>

        {/* Desglose dinámico en tiempo real */}
        <div className="text-[9px] text-slate-500 font-bold uppercase tracking-wider pt-2 border-t border-[#7BB3D9]/15 space-y-1">
          {channels.includes('whatsapp') && (
            <div className="flex justify-between">
              <span>�Y'� Canal WhatsApp</span>
              <span className="text-[#4A90B8]">+3 créditos</span>
            </div>
          )}
          {featuredEnabled && (
            <div className="flex justify-between">
              <span>⭐ Destacado en Top 3</span>
              <span className="text-[#4A90B8]">+5 créditos</span>
            </div>
          )}
          {flashDealEnabled && (
            <div className="flex justify-between">
              <span>�Y"� Activación Oferta Flash</span>
              <span className="text-[#4A90B8]">+5 créditos</span>
            </div>
          )}
          {getCreditCost() === 0 && (
            <div className="text-slate-400 text-center py-0.5">
              Publicación estándar básica: ¡Gratis!
            </div>
          )}
        </div>
      </div>

      {/* Botón de Envío */}
      <button
        type="submit"
        disabled={loading}
        className="w-full bg-[#7BB3D9] hover:bg-[#4A90B8] text-white font-black uppercase tracking-wider text-xs py-4 rounded-2xl transition-all shadow-md disabled:opacity-50"
      >
        {loading ? 'Publicando...' : 'Publicar Oferta'}
      </button>
    </form>
  );
}


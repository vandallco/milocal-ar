// src/components/shared/ProductDetailModal.tsx
// Modal inline de detalles del producto para Inventario �?" Fase 9
'use client';

import React from 'react';
import { X, Calendar, DollarSign, Package, Radio, Tag, Layers } from 'lucide-react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '@/components/ui/card';

interface ProductDetailModalProps {
  isOpen: boolean;
  onClose: () => void;
  item: {
    id: string;
    wholesalePrice: number | any;
    stockQty: number;
    minStock?: number;
    updatedAt: string | Date;
    channels?: string[];
    product: {
      id: string;
      sku: string;
      name: string;
      brand: string;
      description?: string | null;
      imageUrl?: string | null;
      images?: string[];
      category?: { name: string } | string | any;
      unitOfMeasure?: string | null;
      unitsPerBulk?: number | null;
      suggestedRetailPrice?: number | any;
    };
  } | null;
}

export default function ProductDetailModal({
  isOpen,
  onClose,
  item,
}: ProductDetailModalProps) {
  if (!isOpen || !item) return null;

  const { product, wholesalePrice, stockQty, updatedAt, channels } = item;
  const price = Number(wholesalePrice);
  const categoryName = typeof product.category === 'object' && product.category !== null
    ? product.category.name 
    : String(product.category || 'General');

  // Obtener la imagen
  const imageUrl = product.imageUrl || product.images?.[0] || null;

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div 
        role="dialog" 
        aria-modal="true" 
        className="w-full max-w-lg animate-in fade-in zoom-in-95 duration-200"
      >
        <Card className="rounded-[2.5rem] overflow-hidden border-none shadow-2xl relative">
          
          {/* Cabecera del Modal */}
          <CardHeader className="bg-slate-950 text-white p-6 flex flex-row items-center justify-between">
            <div className="space-y-1">
              <span className="text-[9px] font-black uppercase text-[#7CB9E8] tracking-widest">
                Detalles del Producto
              </span>
              <CardTitle className="text-white text-lg font-black tracking-tight uppercase italic leading-none">
                {product.name}
              </CardTitle>
              <CardDescription className="text-slate-400 text-[10px] font-bold uppercase tracking-wider">
                SKU: {product.sku || 'N/A'}
              </CardDescription>
            </div>
            <button
              onClick={onClose}
              className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-slate-300 hover:text-white transition-all select-none"
              aria-label="Cerrar modal"
            >
              <X className="w-5 h-5" />
            </button>
          </CardHeader>

          <CardContent className="p-6 md:p-8 space-y-6 max-h-[70vh] overflow-y-auto">
            {/* Imagen o Placeholder */}
            <div className="w-full h-48 bg-slate-50 border border-slate-100 rounded-3xl overflow-hidden flex items-center justify-center relative select-none">
              {imageUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img 
                  src={imageUrl} 
                  alt={product.name} 
                  className="max-h-full max-w-full object-contain p-4 transition-transform hover:scale-105 duration-300"
                />
              ) : (
                <div className="flex flex-col items-center justify-center text-slate-300 gap-2">
                  <span className="text-6xl">�Y"�</span>
                  <span className="text-[10px] font-black uppercase tracking-wider">Sin foto disponible</span>
                </div>
              )}
            </div>

            {/* Datos Técnicos */}
            <div className="grid grid-cols-2 gap-4">
              <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100/60 flex items-start gap-3">
                <Tag className="w-4 h-4 text-[#7CB9E8] shrink-0 mt-0.5" />
                <div>
                  <span className="text-[9px] font-black uppercase text-slate-400 tracking-wider block">Marca</span>
                  <span className="text-xs font-black text-slate-800 mt-0.5 block">{product.brand || 'N/A'}</span>
                </div>
              </div>
              <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100/60 flex items-start gap-3">
                <Layers className="w-4 h-4 text-[#7CB9E8] shrink-0 mt-0.5" />
                <div>
                  <span className="text-[9px] font-black uppercase text-slate-400 tracking-wider block">Categoría</span>
                  <span className="text-xs font-black text-slate-800 mt-0.5 block">{categoryName}</span>
                </div>
              </div>
            </div>

            {/* Datos de Negocio */}
            <div className="grid grid-cols-2 gap-4">
              <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100/60 flex items-start gap-3">
                <DollarSign className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                <div>
                  <span className="text-[9px] font-black uppercase text-slate-400 tracking-wider block">Precio Mayorista</span>
                  <span className="text-sm font-black text-emerald-600 mt-0.5 block">${price.toLocaleString('es-AR')}</span>
                </div>
              </div>
              <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100/60 flex items-start gap-3">
                <Package className="w-4 h-4 text-slate-500 shrink-0 mt-0.5" />
                <div>
                  <span className="text-[9px] font-black uppercase text-slate-400 tracking-wider block">Stock en Depósito</span>
                  <span className="text-sm font-black text-slate-800 mt-0.5 block">{stockQty} unidades</span>
                </div>
              </div>
            </div>

            {/* Canal y �sltima actualización */}
            <div className="grid grid-cols-2 gap-4">
              <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100/60 flex items-start gap-3">
                <Radio className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                <div>
                  <span className="text-[9px] font-black uppercase text-slate-400 tracking-wider block">Canal de Venta</span>
                  <div className="flex flex-wrap gap-1 mt-1">
                    {channels && channels.length > 0 ? (
                      channels.map((chan) => (
                        <span 
                          key={chan} 
                          className="bg-white border border-slate-200 text-slate-600 text-[8px] font-black uppercase px-2 py-0.5 rounded-md"
                        >
                          {chan}
                        </span>
                      ))
                    ) : (
                      <span className="bg-white border border-slate-200 text-slate-600 text-[8px] font-black uppercase px-2 py-0.5 rounded-md">Web App</span>
                    )}
                  </div>
                </div>
              </div>
              <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100/60 flex items-start gap-3">
                <Calendar className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                <div>
                  <span className="text-[9px] font-black uppercase text-slate-400 tracking-wider block">�sltima Actualización</span>
                  <span className="text-xs font-black text-slate-500 mt-0.5 block">
                    {new Date(updatedAt).toLocaleDateString('es-AR')}
                  </span>
                </div>
              </div>
            </div>

            {/* Descripción */}
            {product.description && (
              <div className="bg-slate-50 p-5 rounded-3xl border border-slate-100/60">
                <span className="text-[9px] font-black uppercase text-slate-400 tracking-wider block mb-1">Descripción</span>
                <p className="text-xs text-slate-600 leading-relaxed font-normal">{product.description}</p>
              </div>
            )}
          </CardContent>

          <CardFooter className="bg-slate-50 p-6 flex justify-end gap-3 border-t border-slate-100">
            <button
              onClick={onClose}
              className="bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs px-6 py-3 rounded-xl transition-all select-none uppercase tracking-wide shadow"
            >
              Cerrar Detalles
            </button>
          </CardFooter>

        </Card>
      </div>
    </div>
  );
}


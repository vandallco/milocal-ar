// src/components/mayorista/TierPriceModal.tsx
'use client';

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Plus, Trash2, Save, X, Info } from 'lucide-react';

interface Tier {
  minQty: number;
  price: number;
}

export default function TierPriceModal({ 
  product, 
  isOpen, 
  onClose,
  onSave 
}: { 
  product: any; 
  isOpen: boolean; 
  onClose: () => void;
  onSave: (tiers: Tier[]) => void;
}) {
  const [tiers, setTiers] = useState<Tier[]>(product?.tierPrices || []);

  const addTier = () => {
    setTiers([...tiers, { minQty: 1, price: Number(product.wholesalePrice) || 0 }]);
  };

  const removeTier = (index: number) => {
    setTiers(tiers.filter((_, i) => i !== index));
  };

  const updateTier = (index: number, field: keyof Tier, value: number) => {
    const newTiers = [...tiers];
    newTiers[index] = { ...newTiers[index], [field]: value };
    setTiers(newTiers);
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
        <motion.div 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" 
        />
        
        <motion.div 
          initial={{ scale: 0.95, opacity: 0, y: 20 }}
          animate={{ scale: 1, opacity: 1, y: 0 }}
          exit={{ scale: 0.95, opacity: 0, y: 20 }}
          className="relative bg-white w-full max-w-lg rounded-3xl shadow-2xl overflow-hidden"
        >
          <div className="p-6 border-b border-slate-100 flex items-center justify-between">
            <div>
              <h2 className="text-xl font-black text-slate-900">Precios por Volumen</h2>
              <p className="text-xs text-slate-500 mt-1">{product.name} (SKU: {product.sku})</p>
            </div>
            <button onClick={onClose} className="p-2 hover:bg-slate-100 rounded-full transition-colors">
              <X size={20} />
            </button>
          </div>

          <div className="p-6 space-y-6">
            <div className="bg-blue-50 p-4 rounded-2xl flex gap-3 text-blue-700 text-sm">
              <Info className="flex-shrink-0" size={18} />
              <p>Definí precios especiales según la cantidad que compre el cliente. El sistema aplicará automáticamente el mejor precio disponible.</p>
            </div>

            <div className="space-y-3">
              {tiers.length === 0 ? (
                <div className="text-center py-8 bg-slate-50 rounded-2xl border-2 border-dashed border-slate-200">
                  <p className="text-sm text-slate-400">No hay precios por volumen definidos.</p>
                </div>
              ) : (
                tiers.sort((a, b) => a.minQty - b.minQty).map((tier, idx) => (
                  <div key={idx} className="flex items-center gap-3 bg-white border border-slate-200 p-3 rounded-2xl shadow-sm">
                    <div className="flex-1">
                      <label className="text-[10px] font-bold text-slate-400 uppercase mb-1 block">Cant. Mínima</label>
                      <input 
                        type="number" 
                        value={tier.minQty} 
                        onChange={(e) => updateTier(idx, 'minQty', parseInt(e.target.value))}
                        className="w-full text-sm font-bold bg-transparent focus:outline-none"
                      />
                    </div>
                    <div className="w-px h-8 bg-slate-100" />
                    <div className="flex-1">
                      <label className="text-[10px] font-bold text-slate-400 uppercase mb-1 block">Precio Unit.</label>
                      <div className="flex items-center gap-1">
                        <span className="text-sm font-bold text-slate-400">$</span>
                        <input 
                          type="number" 
                          value={tier.price} 
                          onChange={(e) => updateTier(idx, 'price', parseFloat(e.target.value))}
                          className="w-full text-sm font-bold bg-transparent focus:outline-none text-blue-600"
                        />
                      </div>
                    </div>
                    <button 
                      onClick={() => removeTier(idx)}
                      className="p-2 text-slate-300 hover:text-red-500 transition-colors"
                    >
                      <Trash2 size={18} />
                    </button>
                  </div>
                ))
              )}
            </div>

            <button 
              onClick={addTier}
              className="w-full flex items-center justify-center gap-2 py-3 border-2 border-dashed border-slate-200 rounded-2xl text-sm font-bold text-slate-500 hover:border-blue-300 hover:text-blue-600 transition-all"
            >
              <Plus size={18} />
              Agregar Escala
            </button>
          </div>

          <div className="p-6 bg-slate-50 flex gap-3">
            <button 
              onClick={onClose}
              className="flex-1 py-3 bg-white border border-slate-200 rounded-2xl text-sm font-bold text-slate-600 hover:bg-slate-100 transition-colors"
            >
              Cancelar
            </button>
            <button 
              onClick={() => onSave(tiers)}
              className="flex-1 py-3 bg-slate-900 text-white rounded-2xl text-sm font-bold hover:bg-blue-600 transition-all flex items-center justify-center gap-2"
            >
              <Save size={18} />
              Guardar Cambios
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}


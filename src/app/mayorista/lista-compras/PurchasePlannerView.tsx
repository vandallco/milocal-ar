"use client";

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  ShoppingCart, 
  Package, 
  AlertTriangle, 
  ArrowRight, 
  Plus, 
  Minus, 
  Factory,
  CheckCircle2,
  Trash2
} from 'lucide-react';
import { Card, CardContent } from "@/components/ui/card";
import { toast } from 'sonner';

interface RestockItem {
  id: string;
  productId: string;
  name: string;
  sku: string;
  currentStock: number;
  minStock: number;
  suggestedQty: number;
  factory: { id: string, name: string } | null;
  unitPrice: number;
}

interface PurchasePlannerViewProps {
  initialItems: RestockItem[];
}

export default function PurchasePlannerView({ initialItems }: PurchasePlannerViewProps) {
  const [items, setItems] = useState(initialItems);
  const [plannedQtys, setPlannedQtys] = useState<Record<string, number>>(
    initialItems.reduce((acc, item) => ({ ...acc, [item.id]: item.suggestedQty }), {})
  );

  const updateQty = (id: string, delta: number) => {
    setPlannedQtys(prev => ({
      ...prev,
      [id]: Math.max(0, (prev[id] || 0) + delta)
    }));
  };

  const removeItem = (id: string) => {
    setItems(prev => prev.filter(i => i.id !== id));
  };

  const totalCost = items.reduce((sum, item) => sum + (item.unitPrice * (plannedQtys[item.id] || 0)), 0);

  const handleCreateOrders = () => {
    toast.success("Pedidos generados y enviados a las fábricas correspondientes.");
    // Aquí iría la lógica para agrupar por fábrica y crear FactoryOrders
  };

  return (
    <div className="max-w-5xl mx-auto space-y-10 pb-20">
      {/* HEADER */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <h2 className="text-4xl font-black text-slate-900 tracking-tighter italic uppercase">
            Planeador de <span className="text-[#7CB9E8]">Compras</span>
          </h2>
          <p className="text-slate-500 font-bold text-xs uppercase tracking-widest mt-1">
            Abastecimiento Inteligente basado en Stock Crítico
          </p>
        </div>
        
        <div className="bg-white px-8 py-4 rounded-[2rem] shadow-xl shadow-slate-200/50 border border-slate-100 flex items-center gap-6">
           <div className="text-right">
              <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Inversión Estimada</p>
              <p className="text-2xl font-black text-slate-900 tracking-tighter">${totalCost.toLocaleString()}</p>
           </div>
           <button 
             onClick={handleCreateOrders}
             disabled={totalCost === 0}
             className="bg-[#7CB9E8] text-white px-8 py-4 rounded-2xl font-black text-[10px] uppercase tracking-widest hover:bg-slate-900 transition-all shadow-lg shadow-[#7CB9E8]/20 disabled:opacity-50"
           >
             Generar Pedidos
           </button>
        </div>
      </div>

      {items.length === 0 ? (
        <div className="bg-white border-2 border-dashed border-slate-100 rounded-[3rem] p-20 text-center space-y-4">
           <div className="w-16 h-16 bg-emerald-50 text-emerald-500 rounded-full flex items-center justify-center mx-auto">
              <CheckCircle2 size={32} />
           </div>
           <p className="text-slate-400 font-black uppercase text-xs tracking-widest">
             Todo en orden. No hay productos por debajo del stock crítico.
           </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4">
          <AnimatePresence>
            {items.map((item) => (
              <motion.div
                key={item.id}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 20 }}
              >
                <Card className="border-none shadow-sm hover:shadow-xl transition-all duration-300 rounded-[2rem] overflow-hidden">
                  <CardContent className="p-0">
                    <div className="flex flex-col md:flex-row items-center gap-8 p-8">
                      <div className="w-16 h-16 rounded-2xl bg-rose-50 flex items-center justify-center text-rose-500 relative">
                        <Package size={28} />
                        <div className="absolute -top-2 -right-2 bg-rose-500 text-white text-[8px] font-black p-1.5 rounded-lg shadow-lg">
                           BAJO
                        </div>
                      </div>

                      <div className="flex-1 space-y-1">
                        <div className="flex items-center gap-2">
                           <h4 className="font-black text-slate-900 uppercase tracking-tight">{item.name}</h4>
                           <span className="text-[9px] font-black text-slate-300 uppercase tracking-widest">#{item.sku}</span>
                        </div>
                        <div className="flex items-center gap-4">
                           <div className="flex items-center gap-1 text-[10px] font-bold text-slate-400 uppercase">
                              <Factory size={12} /> {item.factory?.name || 'Fábrica Directa'}
                           </div>
                           <div className="flex items-center gap-1 text-[10px] font-black text-rose-500 uppercase">
                              <AlertTriangle size={12} /> Stock: {item.currentStock} / Mín: {item.minStock}
                           </div>
                        </div>
                      </div>

                      <div className="flex flex-col items-center gap-2">
                         <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Cantidad a Pedir</p>
                         <div className="flex items-center bg-slate-50 rounded-2xl p-1 border border-slate-100">
                            <button 
                              onClick={() => updateQty(item.id, -10)}
                              className="w-10 h-10 flex items-center justify-center text-slate-400 hover:text-slate-900 transition-colors"
                            >
                              <Minus size={16} />
                            </button>
                            <input 
                              type="number"
                              value={plannedQtys[item.id] || 0}
                              onChange={(e) => setPlannedQtys(prev => ({ ...prev, [item.id]: parseInt(e.target.value) || 0 }))}
                              className="w-16 bg-transparent border-none text-center font-black text-slate-900 focus:ring-0"
                            />
                            <button 
                              onClick={() => updateQty(item.id, 10)}
                              className="w-10 h-10 flex items-center justify-center text-slate-400 hover:text-slate-900 transition-colors"
                            >
                              <Plus size={16} />
                            </button>
                         </div>
                      </div>

                      <div className="text-right min-w-[120px]">
                         <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">Subtotal</p>
                         <p className="text-xl font-black text-slate-900">${((plannedQtys[item.id] || 0) * item.unitPrice).toLocaleString()}</p>
                      </div>

                      <button 
                        onClick={() => removeItem(item.id)}
                        className="p-4 text-slate-200 hover:text-rose-500 transition-colors"
                      >
                         <Trash2 size={20} />
                      </button>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      )}
    </div>
  );
}


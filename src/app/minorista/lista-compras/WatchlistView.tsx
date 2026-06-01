"use client";

import React, { useState, useEffect } from 'react';
import { useWatchlistStore, WatchlistItem } from '@/store/useWatchlistStore';
import { useCartStore } from '@/store/useCartStore';
import { toast } from 'sonner';
import { 
  Calendar, 
  Trash2, 
  Plus, 
  ShoppingCart, 
  TrendingDown, 
  Calculator,
  Search,
  CheckCircle2
} from 'lucide-react';

export default function WatchlistView() {
  const { items, removeItem, addItem, updateItem, clearList } = useWatchlistStore();
  const addCartItem = useCartStore(state => state.addItem);
  const [newItemName, setNewItemName] = useState('');
  const [selectedDay, setSelectedDay] = useState('Lunes');
  
  const days = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];

  // Función Extra Sugerida: Presupuestador de Optimización
  // En producción esto consultaría los mejores precios reales.
  // Por ahora simulamos un ahorro basado en precios medios.
  const totalEstimated = items.length * 1500; // Simulación
  const potentialSavings = totalEstimated * 0.15; // Simulación del 15%

  const handleAddItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newItemName.trim()) return;
    
    addItem({
      productId: '', // Manual entry for now
      name: newItemName,
      brand: '',
      plannedDay: selectedDay,
      quantity: 1
    });
    setNewItemName('');
    toast.success("Agregado a tu lista");
  };

  const moveAllToCart = () => {
    // En una implementación real, esto buscaría los productos en el catálogo
    // y agregaría las mejores ofertas al carrito.
    toast.info("Buscando las mejores ofertas para tu lista...");
    // Mocking the behavior
    setTimeout(() => {
      toast.success("Se han añadido sugerencias de tu lista al carrito");
    }, 1500);
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8 animate-in fade-in duration-700">
      
      {/* Header Seccion */}
      <header className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-2">
            <div className="w-8 h-8 rounded-xl bg-[#7CB9E8]/10 flex items-center justify-center">
              <Calendar className="w-4 h-4 text-[#7CB9E8]" />
            </div>
            <p className="text-[10px] font-black text-[#7CB9E8] uppercase tracking-[0.2em]">Planeación Semanal</p>
          </div>
          <h1 className="text-3xl font-black text-slate-900 tracking-tighter italic uppercase leading-none">
            Lista de Compras
          </h1>
        </div>
        
        <div className="flex items-center gap-2">
           <div className="bg-white border border-slate-100 rounded-2xl p-3 flex items-center gap-4 shadow-sm">
              <div className="text-right">
                <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest">Presupuesto Estimado</p>
                <p className="text-sm font-black text-slate-900">${totalEstimated.toLocaleString()}</p>
              </div>
              <div className="w-px h-8 bg-slate-100"></div>
              <div className="text-left">
                <p className="text-[8px] font-black text-emerald-500 uppercase tracking-widest">Ahorro con MiLocal</p>
                <p className="text-sm font-black text-emerald-600">-${potentialSavings.toLocaleString()}</p>
              </div>
           </div>
        </div>
      </header>

      {/* Formulario de Entrada Rápida */}
      <section className="bg-white border border-slate-100 rounded-[2.5rem] p-8 shadow-sm">
        <form onSubmit={handleAddItem} className="flex flex-col md:flex-row gap-4">
          <div className="flex-1 relative">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input 
              type="text" 
              placeholder="¿Qué necesitás comprar? (Ej: Harina 000, Coca Cola 1.5L...)"
              className="w-full bg-slate-50 border-none rounded-2xl py-4 pl-12 pr-4 text-sm font-bold text-slate-900 placeholder:text-slate-400 focus:ring-2 focus:ring-[#7CB9E8]/20 transition-all"
              value={newItemName}
              onChange={(e) => setNewItemName(e.target.value)}
            />
          </div>
          <div className="flex gap-2">
            <select 
              className="bg-slate-50 border-none rounded-2xl py-4 px-6 text-xs font-black uppercase text-slate-600 focus:ring-2 focus:ring-[#7CB9E8]/20 transition-all cursor-pointer"
              value={selectedDay}
              onChange={(e) => setSelectedDay(e.target.value)}
            >
              {days.map(d => <option key={d} value={d}>{d}</option>)}
            </select>
            <button 
              type="submit"
              className="bg-slate-900 text-white px-8 py-4 rounded-2xl font-black text-[10px] uppercase tracking-widest hover:bg-[#7CB9E8] transition-all shadow-lg shadow-slate-900/10 active:scale-95"
            >
              Agregar
            </button>
          </div>
        </form>
      </section>

      {/* Grid de Días / Lista */}
      <div className="grid grid-cols-1 md:grid-cols-7 gap-4">
        {days.map(day => {
          const dayItems = items.filter(i => i.plannedDay === day);
          return (
            <div key={day} className={`flex flex-col rounded-[2rem] border transition-all ${dayItems.length > 0 ? 'bg-white border-[#7CB9E8]/20 shadow-md' : 'bg-slate-50/50 border-slate-100 opacity-60'}`}>
              <div className="p-4 border-b border-inherit">
                <p className="text-[9px] font-black text-slate-900 uppercase tracking-widest text-center">{day}</p>
              </div>
              <div className="flex-1 p-3 space-y-2 min-h-[120px]">
                {dayItems.map(item => (
                  <div key={item.id} className="bg-slate-50 rounded-xl p-2 group relative border border-slate-100">
                    <button 
                      onClick={() => removeItem(item.id)}
                      className="absolute -top-1 -right-1 w-5 h-5 bg-rose-500 text-white rounded-full opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center shadow-lg"
                    >
                      <Trash2 size={10} />
                    </button>
                    <p className="text-[10px] font-bold text-slate-700 leading-tight line-clamp-2">{item.name}</p>
                  </div>
                ))}
                {dayItems.length === 0 && (
                  <div className="h-full flex items-center justify-center">
                    <div className="w-1 h-1 rounded-full bg-slate-200"></div>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Acciones de Lote */}
      {items.length > 0 && (
        <div className="flex flex-col md:flex-row items-center justify-between bg-slate-900 rounded-[2.5rem] p-8 text-white shadow-2xl">
          <div className="mb-4 md:mb-0">
            <div className="flex items-center gap-3 mb-2">
              <Calculator className="w-5 h-5 text-[#7CB9E8]" />
              <h3 className="text-lg font-black italic uppercase tracking-tighter">Resumen de Abastecimiento</h3>
            </div>
            <p className="text-xs text-white/50 font-bold max-w-md">
              Tenés {items.length} productos planeados para esta semana. Podemos buscar automáticamente las ofertas más baratas de tus proveedores habituales.
            </p>
          </div>
          <div className="flex gap-3">
             <button 
               onClick={clearList}
               className="px-6 py-4 rounded-2xl border border-white/10 font-black text-[10px] uppercase tracking-widest hover:bg-white/5 transition-all"
             >
               Vaciar Lista
             </button>
             <button 
               disabled
               className="bg-slate-700 text-white/50 px-8 py-4 rounded-2xl font-black text-[10px] uppercase tracking-widest cursor-not-allowed flex items-center gap-2 relative group overflow-hidden"
             >
               <div className="absolute inset-0 bg-gradient-to-r from-amber-400/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity"></div>
               <ShoppingCart className="w-4 h-4" />
               Abastecimiento PRO (Próximamente)
               <span className="ml-2 bg-amber-400 text-slate-900 px-2 py-0.5 rounded-full text-[7px] font-black tracking-normal">PREMIUM</span>
             </button>
          </div>
        </div>
      )}

      {/* Función Extra: Recomendador Inteligente */}
      <section className="bg-[#7CB9E8]/5 border border-[#7CB9E8]/10 rounded-[2.5rem] p-8">
         <div className="flex items-center gap-3 mb-6">
            <div className="w-10 h-10 rounded-2xl bg-white shadow-sm flex items-center justify-center text-[#7CB9E8]">
               <CheckCircle2 className="w-5 h-5" />
            </div>
            <div>
               <h3 className="text-sm font-black text-slate-900 uppercase tracking-widest">Optimización de Pedidos</h3>
               <p className="text-[10px] font-bold text-slate-500 uppercase tracking-tight">Tips basados en tu lista</p>
            </div>
         </div>
         
         <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-white p-4 rounded-2xl border border-[#7CB9E8]/20 flex gap-4 items-center">
               <div className="w-10 h-10 rounded-full bg-emerald-50 flex items-center justify-center text-emerald-500">
                  <TrendingDown className="w-5 h-5" />
               </div>
               <div>
                  <p className="text-[10px] font-black text-slate-900 uppercase">Combo de Limpieza</p>
                  <p className="text-[9px] text-slate-400 font-bold uppercase">Si comprás el Martes, el Mayorista Central ofrece 5% extra en el rubro que tenés anotado.</p>
               </div>
            </div>
            <div className="bg-white p-4 rounded-2xl border border-[#7CB9E8]/20 flex gap-4 items-center">
               <div className="w-10 h-10 rounded-full bg-[#F0F7FF] text-[#7CB9E8] flex items-center justify-center">
                  <ShoppingCart className="w-5 h-5" />
               </div>
               <div>
                  <p className="text-[10px] font-black text-slate-900 uppercase">Ahorro en Envío</p>
                  <p className="text-[9px] text-slate-400 font-bold uppercase">Tu lista suma $12.000. Si agregás 3 packs más de agua, llegás al envío gratis.</p>
               </div>
            </div>
         </div>
      </section>

    </div>
  );
}


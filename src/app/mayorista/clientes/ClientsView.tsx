"use client";

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Search, Users, Star, MessageCircle, MapPin, ChevronRight, TrendingUp, Award, Plus, Filter, UserPlus } from 'lucide-react';
import { addWholesalerClient } from '@/app/actions/mayorista-action';

interface ClientsViewProps {
  initialClients: any[];
}

export default function ClientsView({ initialClients }: ClientsViewProps) {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [showAddModal, setShowAddModal] = useState(false);
  const [newClient, setNewClient] = useState({ name: '', city: '', phone: '', notes: '', isProspect: true });
  const [isSaving, setIsSaving] = useState(false);

  const filteredClients = initialClients.filter(c => 
    c.name.toLowerCase().includes(search.toLowerCase()) ||
    (c.city && c.city.toLowerCase().includes(search.toLowerCase()))
  );

  const handleAddClient = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      await addWholesalerClient(newClient);
      setShowAddModal(false);
      router.refresh();
    } catch (error: any) {
      alert("Error al guardar prospecto");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto p-4 md:p-10 space-y-10 animate-in fade-in slide-in-from-bottom-5 duration-1000">
      {/* HERO SECTION */}
      <div className="relative overflow-hidden bg-slate-950 rounded-[3rem] md:rounded-[4rem] p-8 md:p-12 text-white shadow-2xl group">
        <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-[#7CB9E8]/10 blur-[120px] rounded-full -translate-y-1/2 translate-x-1/2 group-hover:bg-[#7CB9E8]/20 transition-all duration-700"></div>
        <div className="relative z-10 flex flex-col md:flex-row justify-between items-center gap-10">
          <div className="space-y-4 text-center md:text-left">
            <div className="inline-flex items-center gap-2 bg-white/5 border border-white/10 px-4 py-2 rounded-full text-[10px] font-black uppercase tracking-[0.3em] text-[#7CB9E8]">
              <Users className="w-3 h-3" /> CRM Mayorista MiLocal.Ar
            </div>
            <h1 className="text-4xl md:text-6xl font-black tracking-tighter italic uppercase leading-none">
              Gestión de <span className="text-[#7CB9E8]">Cartera</span>
            </h1>
            <p className="text-slate-400 text-[10px] md:text-xs font-black uppercase tracking-[0.2em] max-w-md">Prospectos y Clientes Activos</p>
          </div>
          
          <button 
            onClick={() => setShowAddModal(true)}
            className="bg-white text-slate-950 hover:bg-[#7CB9E8] hover:text-white px-8 py-5 rounded-2xl font-black text-xs uppercase tracking-widest shadow-2xl transition-all active:scale-95 flex items-center gap-3 relative z-20"
          >
            <UserPlus className="w-5 h-5" /> Nuevo Prospecto
          </button>
        </div>
      </div>

      {/* SEARCH & FILTERS */}
      <div className="flex flex-col md:flex-row gap-4 items-center bg-white p-4 rounded-[2.5rem] shadow-sm border border-slate-50">
        <div className="relative flex-1 group">
          <Search className="absolute left-6 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-[#7CB9E8] transition-colors w-4 h-4" />
          <input 
            type="text" 
            placeholder="Buscar por Nombre, Ciudad o ID..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-slate-50 border-none focus:ring-2 focus:ring-[#7CB9E8] rounded-2xl py-4 pl-14 pr-8 text-xs font-black uppercase tracking-widest outline-none transition-all"
          />
        </div>
        <button className="p-4 bg-slate-50 text-slate-400 rounded-2xl hover:text-[#7CB9E8] transition-colors">
          <Filter className="w-5 h-5" />
        </button>
      </div>

      {/* CLIENTS GRID */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
        {filteredClients.length === 0 ? (
          <div className="col-span-full py-32 text-center bg-white border-4 border-dashed border-slate-100 rounded-[4rem]">
            <Users className="w-20 h-20 text-slate-100 mx-auto mb-6" />
            <p className="text-xl font-black text-slate-300 uppercase tracking-widest italic">No se encontraron registros</p>
          </div>
        ) : (
          filteredClients.map((client) => (
            <div key={client.id} className="group bg-white rounded-[3rem] p-8 shadow-sm hover:shadow-2xl transition-all duration-500 border border-slate-50 flex flex-col relative overflow-hidden">
               <div className="absolute top-0 right-0 w-32 h-32 bg-slate-50 rounded-full translate-x-1/2 -translate-y-1/2 group-hover:bg-[#7CB9E8]/20 transition-colors"></div>
               
               <header className="flex justify-between items-start relative z-10 mb-8">
                  <div className={`w-16 h-16 rounded-2xl flex items-center justify-center text-white text-2xl font-black transition-colors shadow-xl ${client.isProspect ? 'bg-amber-500' : 'bg-slate-950 group-hover:bg-[#7CB9E8]'}`}>
                    {client.name.charAt(0)}
                  </div>
                  {client.isProspect ? (
                    <span className="bg-amber-100 text-amber-600 px-3 py-1 rounded-full text-[8px] font-black uppercase tracking-widest">Prospecto</span>
                  ) : (
                    <span className="bg-emerald-100 text-emerald-600 px-3 py-1 rounded-full text-[8px] font-black uppercase tracking-widest">Activo</span>
                  )}
               </header>

               <div className="flex-1 space-y-2 relative z-10">
                  <h3 className="text-2xl font-black text-slate-900 uppercase tracking-tight leading-none group-hover:text-[#7CB9E8] transition-colors">{client.name}</h3>
                  <div className="flex items-center gap-1.5 text-slate-400 text-[10px] font-black uppercase tracking-widest">
                    <MapPin className="w-3 h-3 text-[#7CB9E8]" /> {client.city || 'Ciudad no definida'}
                  </div>
               </div>

               <div className="mt-8 pt-6 border-t border-slate-50 relative z-10">
                  {client.phone && (
                    <div className="flex items-center justify-between">
                       <p className="text-[10px] font-black text-slate-400 uppercase">Contacto</p>
                       <p className="text-xs font-black text-slate-900">{client.phone}</p>
                    </div>
                  )}
                  {client.notes && (
                    <p className="text-[10px] font-bold text-slate-400 mt-4 italic line-clamp-2">
                       &quot;{client.notes}&quot;
                    </p>
                  )}
               </div>

               <div className="mt-6 flex gap-2 relative z-10">
                  {client.phone && (
                    <a 
                      href={`https://wa.me/${client.phone}`} 
                      target="_blank" 
                      className="flex-1 bg-emerald-500 hover:bg-emerald-600 text-white rounded-2xl py-4 flex items-center justify-center gap-2 text-[10px] font-black uppercase tracking-widest shadow-lg shadow-emerald-500/10 transition-all active:scale-95"
                    >
                      <MessageCircle className="w-4 h-4" /> WhatsApp
                    </a>
                  )}
                  <button className="p-4 bg-slate-950 text-white rounded-2xl hover:bg-[#7CB9E8] transition-all shadow-xl active:scale-95">
                    <ChevronRight className="w-5 h-5" />
                  </button>
               </div>
            </div>
          ))
        )}
      </div>

      {/* MODAL AGREGAR */}
      {showAddModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-950/80 backdrop-blur-md" onClick={() => setShowAddModal(false)}></div>
          <div className="bg-white rounded-[3rem] w-full max-w-lg shadow-[0_0_100px_rgba(0,0,0,0.5)] relative z-10 overflow-hidden animate-in zoom-in-95 duration-300">
            <header className="bg-slate-950 p-10 text-white relative">
              <h3 className="text-3xl font-black tracking-tighter italic uppercase">Nuevo <span className="text-[#7CB9E8]">Prospecto</span></h3>
              <p className="text-[10px] font-black text-white/40 uppercase tracking-[0.3em] mt-2">Agregar cliente potencial a la cartera</p>
            </header>

            <form onSubmit={handleAddClient} className="p-10 space-y-6">
              <div className="space-y-2">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-2">Nombre del Comercio/Local</label>
                <input 
                  required
                  className="w-full bg-slate-50 border-none rounded-2xl py-5 px-6 font-bold text-sm focus:ring-2 focus:ring-[#7CB9E8] outline-none"
                  value={newClient.name}
                  onChange={e => setNewClient({...newClient, name: e.target.value})}
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-2">Ciudad</label>
                  <input 
                    className="w-full bg-slate-50 border-none rounded-2xl py-5 px-6 font-bold text-sm focus:ring-2 focus:ring-[#7CB9E8] outline-none"
                    value={newClient.city}
                    onChange={e => setNewClient({...newClient, city: e.target.value})}
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-2">WhatsApp</label>
                  <input 
                    className="w-full bg-slate-50 border-none rounded-2xl py-5 px-6 font-bold text-sm focus:ring-2 focus:ring-[#7CB9E8] outline-none"
                    value={newClient.phone}
                    placeholder="Ej: 54911..."
                    onChange={e => setNewClient({...newClient, phone: e.target.value})}
                  />
                </div>
              </div>
              <div className="space-y-2">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-2">Notas / Referencias</label>
                <textarea 
                  className="w-full bg-slate-50 border-none rounded-2xl py-5 px-6 font-bold text-sm focus:ring-2 focus:ring-[#7CB9E8] outline-none h-24 resize-none"
                  value={newClient.notes}
                  onChange={e => setNewClient({...newClient, notes: e.target.value})}
                />
              </div>

              <button 
                type="submit"
                disabled={isSaving}
                className="w-full bg-[#7CB9E8] hover:bg-[#7CB9E8]/80 text-white py-6 rounded-3xl font-black text-xs uppercase tracking-[0.3em] shadow-2xl shadow-[#7CB9E8]/20 transition-all active:scale-95 disabled:bg-slate-200"
              >
                {isSaving ? 'Guardando...' : 'Confirmar Alta'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}


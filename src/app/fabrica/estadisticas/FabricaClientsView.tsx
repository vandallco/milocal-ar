"use client";

import React from 'react';
import { motion } from 'framer-motion';
import { 
  Users, 
  MessageCircle, 
  MapPin, 
  TrendingUp, 
  Calendar,
  ChevronRight,
  UserCheck
} from 'lucide-react';
import { Card, CardContent } from "@/components/ui/card";

interface FabricaClientsViewProps {
  clients: any[];
}

export default function FabricaClientsView({ clients }: FabricaClientsViewProps) {
  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-3xl font-black text-slate-900 tracking-tighter italic">Clientes <span className="text-[#7CB9E8]">Distribución</span></h2>
        <p className="text-slate-500 font-bold text-sm">Mayoristas que comercializan tus productos.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {clients.map((client, idx) => (
          <motion.div
            key={client.id}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: idx * 0.05 }}
          >
            <Card className="border-none shadow-xl shadow-slate-200/50 rounded-3xl overflow-hidden group hover:scale-[1.02] transition-all duration-300">
              <CardContent className="p-0">
                <div className="p-8 space-y-6">
                  {/* Header: Name & City */}
                  <div className="flex justify-between items-start">
                    <div className="flex items-center gap-4">
                      <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-[#7CB9E8] to-[#00275B] text-white flex items-center justify-center font-black text-xl shadow-lg shadow-[#7CB9E8]/30">
                        {client.name?.[0] || 'D'}
                      </div>
                      <div>
                        <h4 className="text-xl font-black text-slate-900 tracking-tight">{client.name}</h4>
                        <div className="flex items-center gap-1 text-slate-400 font-bold text-xs uppercase tracking-widest">
                          <MapPin size={12} className="text-[#7CB9E8]" /> {client.city || 'Argentina'}
                        </div>
                      </div>
                    </div>
                    <Badge className="bg-[#F0F7FF] text-[#7CB9E8] px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest flex items-center gap-1 border border-[#7CB9E8]/20">
                      <UserCheck size={12} /> Activo
                    </Badge>
                  </div>

                  {/* Stats Grid */}
                  <div className="grid grid-cols-2 gap-4">
                    <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 space-y-1">
                      <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-1">
                        <TrendingUp size={10} /> Compra Total
                      </p>
                      <p className="text-lg font-black text-slate-900">${client.totalPurchased.toLocaleString('es-AR')}</p>
                    </div>
                    <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 space-y-1">
                      <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-1">
                        <Calendar size={10} /> �sltimo Pedido
                      </p>
                      <p className="text-sm font-black text-slate-900">
                        {new Date(client.lastOrder).toLocaleDateString('es-AR', { day: '2-digit', month: 'short' })}
                      </p>
                    </div>
                  </div>

                  {/* Footer: Contacts */}
                  <div className="pt-4 flex items-center gap-3">
                    <button className="flex-1 bg-[#25D366] text-white py-3 rounded-2xl font-black text-xs uppercase tracking-widest flex items-center justify-center gap-2 hover:bg-[#128C7E] transition-all shadow-lg shadow-green-500/20">
                      <MessageCircle size={18} /> WhatsApp
                    </button>
                    <button className="p-3 rounded-2xl bg-slate-50 text-slate-400 hover:text-[#7CB9E8] hover:bg-[#7CB9E8]/10 transition-all">
                      <ChevronRight size={20} strokeWidth={3} />
                    </button>
                  </div>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        ))}

        {clients.length === 0 && (
          <div className="col-span-full p-20 text-center space-y-4 border-2 border-dashed border-slate-100 rounded-[2.5rem]">
            <div className="w-20 h-20 bg-slate-50 rounded-full flex items-center justify-center mx-auto text-slate-200">
              <Users size={40} />
            </div>
            <p className="text-slate-400 font-bold">No se han registrado compras de mayoristas todavía.</p>
          </div>
        )}
      </div>
    </div>
  );
}

// Simple Badge if not imported
const Badge = ({ children, className }: any) => (
  <div className={className}>{children}</div>
);


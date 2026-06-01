"use client";

import React, { useState } from 'react';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useMessagePanel } from '@/hooks/use-message-panel';
import { Button } from '@/components/ui/button';

interface WhatsAppEntry {
  to: string;
  type: string;
  status: string;
  lastAttempt: string | null;
  body: string | null;
}

interface MessageCenterClientProps {
  userId: string;
  orderChats: any[];
  preSaleChats: any[];
  recentWhatsApp?: WhatsAppEntry[];
}

/** Ofusca número de teléfono para privacidad (Ley 25.326) */
function obfuscatePhone(phone: string): string {
  if (!phone) return '***';
  const clean = phone.replace(/\D/g, '');
  if (clean.length <= 6) return '***';
  return `${clean.slice(0, 3)}···${clean.slice(-3)}`;
}

export default function MessageCenterClient({ userId, orderChats, preSaleChats, recentWhatsApp = [] }: MessageCenterClientProps) {
  const [activeTab, setActiveTab] = useState<'orders' | 'pre-sale' | 'whatsapp'>('orders');
  const { openPanel } = useMessagePanel();

  return (
    <div className="max-w-5xl mx-auto p-6 md:p-10">
      
      {/* HEADER */}
      <header className="mb-10 flex items-center gap-5">
        <div className="w-16 h-16 bg-slate-950 rounded-[2rem] flex items-center justify-center text-3xl shadow-xl shadow-slate-950/20 text-white">�Y-�️</div>
        <div>
          <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Centro de Comunicaciones</p>
          <h1 className="text-3xl font-black text-slate-900 tracking-tight">Mis <span className="text-[#7CB9E8] italic">Conversaciones</span></h1>
        </div>
      </header>

      {/* TABS */}
      <nav className="flex gap-8 border-b border-slate-200 mb-8 overflow-x-auto">
        <button
          onClick={() => setActiveTab('orders')}
          className={`pb-4 px-2 text-[10px] font-black uppercase tracking-[0.2em] transition-all border-b-2 ${
            activeTab === 'orders' ? 'border-slate-950 text-slate-950' : 'border-transparent text-slate-400 hover:text-slate-600'
          }`}
        >
          �Y"� Pedidos
        </button>
        <button
          onClick={() => setActiveTab('pre-sale')}
          className={`pb-4 px-2 text-[10px] font-black uppercase tracking-[0.2em] transition-all border-b-2 ${
            activeTab === 'pre-sale' ? 'border-slate-950 text-slate-950' : 'border-transparent text-slate-400 hover:text-slate-600'
          }`}
        >
          �Y"� Consultas Preventa
        </button>
        <button
          onClick={() => setActiveTab('whatsapp')}
          className={`pb-4 px-2 text-[10px] font-black uppercase tracking-[0.2em] transition-all border-b-2 ${
            activeTab === 'whatsapp' ? 'border-slate-950 text-slate-950' : 'border-transparent text-slate-400 hover:text-slate-600'
          }`}
        >
          �Y"� WhatsApp
          {recentWhatsApp.length > 0 && (
            <span className="ml-1.5 text-[8px] bg-emerald-100 text-emerald-700 px-1.5 py-0.5 rounded-full font-black">
              {recentWhatsApp.length}
            </span>
          )}
        </button>
      </nav>

      <div className="space-y-6">
        
        {/* ORDER CHATS */}
        {activeTab === 'orders' && (
          <div className="grid grid-cols-1 gap-4">
            {orderChats.length === 0 ? (
              <p className="text-center py-20 text-slate-300 font-bold uppercase text-[10px]">No tienes chats de pedidos activos.</p>
            ) : orderChats.map((chat: any) => (
              <Card key={chat.id} className="p-6 rounded-[2rem] border-slate-100 flex flex-col md:flex-row items-center justify-between gap-6 hover:shadow-lg transition-all">
                <div className="flex items-center gap-5">
                   <div className="w-12 h-12 bg-slate-100 rounded-2xl flex items-center justify-center text-xl text-slate-400 italic font-black">
                      #{chat.orderId.slice(0, 2)}
                   </div>
                   <div>
                     <p className="text-[10px] font-black text-slate-400 uppercase mb-1">Pedido ID: {chat.orderId.slice(0, 8)}</p>
                     <p className="font-black text-slate-900">Conversación sobre logística/pago</p>
                     <p className="text-xs text-slate-500 font-medium truncate max-w-xs mt-1">
                        {chat.messages?.[0]?.content || 'Sin mensajes aún'}
                     </p>
                   </div>
                </div>

                <div className="flex items-center gap-4">
                  <Badge className="bg-[#F0F7FF] text-[#7CB9E8] border-none font-black text-[9px] uppercase">{chat.status}</Badge>
                  <Button 
                    onClick={() => openPanel(chat.orderId, 'order')}
                    className="bg-slate-900 text-white rounded-xl text-[10px] font-black uppercase tracking-widest px-6 py-5 hover:bg-[#7CB9E8] hover:text-[#00275B] transition-all shadow-xl"
                  >
                    �Y'� Abrir Chat
                  </Button>
                </div>
              </Card>
            ))}
          </div>
        )}

        {/* PRE-SALE CHATS */}
        {activeTab === 'pre-sale' && (
          <div className="grid grid-cols-1 gap-4">
            {preSaleChats.length === 0 ? (
              <p className="text-center py-20 text-slate-300 font-bold uppercase text-[10px]">No tienes consultas de productos preventa.</p>
            ) : preSaleChats.map((chat: any) => (
              <Card key={chat.id} className="p-6 rounded-[2rem] border-slate-100 flex flex-col md:flex-row items-center justify-between gap-6 hover:shadow-lg transition-all">
                <div className="flex items-center gap-5">
                   <div className="w-14 h-14 bg-amber-50 rounded-2xl overflow-hidden flex items-center justify-center text-xl border border-amber-100">
                      {chat.product?.images?.[0] ? (
                        <img src={chat.product.images[0]} alt={chat.product.name} className="w-full h-full object-cover" />
                      ) : (
                        "📷"
                      )}
                   </div>
                   <div>
                     <p className="text-[10px] font-black text-amber-600 uppercase mb-1">Consulta de Producto</p>
                     <p className="font-black text-slate-900 truncate max-w-[250px]">{chat.product?.name || `ID: ${chat.id.slice(0, 8)}`}</p>
                     <p className="text-xs text-slate-500 font-medium truncate max-w-xs mt-1 italic">
                        &quot;{chat.messages?.[0]?.content || 'Sin mensajes aún'}&quot;
                     </p>
                   </div>
                </div>

                <div className="flex items-center gap-4">
                   <div className="text-right hidden sm:block mr-4">
                      <p className="text-[9px] font-black text-slate-300 uppercase tracking-widest">Mensajes</p>
                      <p className="font-black text-slate-950">{chat.messageCount}</p>
                   </div>
                   <Button 
                     onClick={() => openPanel(chat.id, 'pre-sale')}
                     className="bg-slate-900 text-white rounded-xl text-[10px] font-black uppercase tracking-widest px-6 py-5 hover:bg-[#7CB9E8] hover:text-[#00275B] transition-all shadow-xl"
                   >
                     �Y'� Ver Consulta
                   </Button>
                </div>
              </Card>
            ))}
          </div>
        )}
        {/* WHATSAPP CONVERSATIONS */}
        {activeTab === 'whatsapp' && (
          <div className="grid grid-cols-1 gap-4">
            {recentWhatsApp.length === 0 ? (
              <p className="text-center py-20 text-slate-300 font-bold uppercase text-[10px]">No hay mensajes de WhatsApp recientes.</p>
            ) : recentWhatsApp.map((entry, idx) => {
              const waLink = `https://wa.me/${entry.to.replace(/\D/g, '')}`;
              const statusColor: Record<string, string> = {
                sent: 'bg-emerald-50 text-emerald-700',
                COMPLETADO: 'bg-[#F0F7FF] text-[#7CB9E8]',
                failed: 'bg-rose-50 text-rose-600',
                pending: 'bg-amber-50 text-amber-600',
              };
              const statusLabel: Record<string, string> = {
                sent: 'Enviado',
                COMPLETADO: 'Entregado',
                failed: 'Fallido',
                pending: 'Pendiente',
              };

              return (
                <Card key={idx} className="p-5 rounded-[2rem] border-slate-100 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 hover:shadow-lg transition-all">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 bg-emerald-50 rounded-2xl flex items-center justify-center text-xl border border-emerald-100 shrink-0">
                      �Y"�
                    </div>
                    <div>
                      <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-0.5">WhatsApp Saliente</p>
                      <p className="font-black text-slate-900 text-sm">{obfuscatePhone(entry.to)}</p>
                      <div className="flex items-center gap-2 mt-0.5 flex-wrap">
                        <span className={`text-[9px] font-black px-2 py-0.5 rounded-full uppercase ${statusColor[entry.status] || 'bg-slate-100 text-slate-500'}`}>
                          {statusLabel[entry.status] || entry.status}
                        </span>
                        <span className="text-[9px] text-slate-300 font-bold uppercase tracking-wider">
                          {entry.type}
                        </span>
                        {entry.lastAttempt && (
                          <span className="text-[9px] text-slate-300 font-bold">
                            · {new Date(entry.lastAttempt).toLocaleDateString('es-AR')}
                          </span>
                        )}
                      </div>
                      {entry.body && (
                        <p className="text-xs text-slate-400 font-medium mt-1 truncate max-w-xs italic">
                          &quot;{entry.body.slice(0, 80)}{entry.body.length > 80 ? '�?�' : ''}&quot;
                        </p>
                      )}
                    </div>
                  </div>

                  <a
                    href={waLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="shrink-0 bg-emerald-500 hover:bg-emerald-600 text-white text-[10px] font-black uppercase tracking-widest px-5 py-3 rounded-xl transition-all shadow-md shadow-emerald-500/20 flex items-center gap-2"
                  >
                    <span>�Y'�</span> Abrir WA
                  </a>
                </Card>
              );
            })}
          </div>
        )}

      </div>
    </div>
  );
}


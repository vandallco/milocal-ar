'use client';

import React, { useState, useEffect, useRef } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { sendOrderMessage, getOrderMessages } from '@/app/actions/chat';

interface OrderChatDialogProps {
  orderId: string;
  senderId: string;
  wholesalerName: string;
  userRole?: string;
}

export default function OrderChatDialog({ orderId, senderId, wholesalerName, userRole }: OrderChatDialogProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [chatStatus, setChatStatus] = useState<'OPEN' | 'CLOSED_FOR_VENDOR' | 'CLOSED'>('OPEN');
  const [messages, setMessages] = useState<any[]>([]);
  const [newMsg, setNewMsg] = useState('');
  const [loading, setLoading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  const isReadOnly = chatStatus === 'CLOSED' || (chatStatus === 'CLOSED_FOR_VENDOR' && userRole === 'MAYORISTA');

  useEffect(() => {
    if (isOpen) {
      loadMessages();
      // FIX-19f: Detener polling si el chat está cerrado
      if (chatStatus === 'OPEN') {
        const interval = setInterval(loadMessages, 5000); 
        return () => clearInterval(interval);
      }
    }
  }, [isOpen, chatStatus]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const loadMessages = async () => {
    const res = await getOrderMessages(orderId);
    setMessages(res.messages);
    setChatStatus(res.status as any);
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMsg.trim() || chatStatus === 'CLOSED') return;

    setLoading(true);
    const res = await sendOrderMessage(orderId, newMsg);
    if (res.success) {
      setNewMsg('');
      loadMessages();
    }
    setLoading(false);
  };

  if (!isOpen) {
    return (
      <Button 
        onClick={() => setIsOpen(true)}
        className="bg-slate-900 text-white rounded-xl text-[10px] font-black uppercase tracking-widest px-6 py-5 hover:bg-[#7CB9E8] hover:text-[#00275B] transition-all shadow-xl"
      >
        �Y'� Chat Pedido
      </Button>
    );
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm animate-in fade-in duration-300">
      <Card className="w-full max-w-lg h-[600px] flex flex-col rounded-[2.5rem] border-none shadow-2xl overflow-hidden bg-white">
        
        {/* Header */}
        <div className="bg-slate-900 p-6 flex justify-between items-center bg-gradient-to-r from-slate-900 to-[#00275B]">
          <div className="flex items-center gap-4">
            <div className="w-10 h-10 bg-white/10 rounded-xl flex items-center justify-center text-xl">�Y'�</div>
            <div>
              <p className="text-[9px] font-black text-[#7CB9E8] uppercase tracking-widest">Chat con Proveedor</p>
              <h3 className="text-white font-black uppercase text-sm tracking-tight">{wholesalerName}</h3>
            </div>
          </div>
          <button onClick={() => setIsOpen(false)} className="text-white/40 hover:text-white transition-colors">ño.</button>
        </div>

        {/* Messages */}
        <div 
          ref={scrollRef}
          className="flex-1 overflow-y-auto p-6 space-y-4 bg-slate-50/50"
        >
          {messages.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center p-10">
              <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center text-2xl mb-4">ñ</div>
              <p className="text-slate-400 font-bold text-xs uppercase tracking-widest">Inicia la conversación sobre el pedido #{orderId.slice(0,8)}</p>
            </div>
          ) : messages.map((m) => {
            const isMe = m.senderId === senderId;
            return (
              <div key={m.id} className={`flex ${isMe ? 'justify-end' : 'justify-start'}`}>
                <div className={`max-w-[80%] p-4 rounded-2xl text-sm font-medium ${
                  isMe ? 'bg-[#00275B] text-white rounded-tr-none shadow-md' : 'bg-white border border-slate-100 text-slate-900 rounded-tl-none shadow-sm'
                }`}>
                  <p className="leading-relaxed">{m.content}</p>
                  <p className={`text-[8px] mt-2 font-black uppercase tracking-tighter ${isMe ? 'text-white/40' : 'text-slate-400'}`}>
                    {new Date(m.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </p>
                </div>
              </div>
            )
          })}
        </div>

        {/* Input */}
        <form onSubmit={handleSend} className="p-4 border-t border-slate-100 bg-white flex gap-2">
          <Input 
            value={newMsg}
            onChange={(e) => setNewMsg(e.target.value)}
            placeholder="Escribe un mensaje..."
            className="flex-1 rounded-xl border-slate-100 font-bold text-sm bg-slate-50 focus:bg-white focus:border-slate-900 transition-all py-6"
          />
          <Button 
            type="submit" 
            disabled={loading || !newMsg.trim()}
            className="bg-slate-900 text-white rounded-xl font-black text-[10px] uppercase tracking-widest px-8 shadow-lg active:scale-95 transition-all"
          >
            {loading ? '...' : 'ENVIAR �s�'}
          </Button>
        </form>
      </Card>
    </div>
  );
}


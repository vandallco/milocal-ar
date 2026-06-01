'use client';

import React, { useState, useEffect, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { sendOrderMessage, getOrderMessages } from '@/app/actions/chat';
import { getPreSaleMessages, sendPreSaleMessage } from '@/app/actions/chat';
import { useSession } from 'next-auth/react';

interface ChatWindowProps {
  chatId: string;
  type: 'order' | 'pre-sale';
}

export default function ChatWindow({ chatId, type }: ChatWindowProps) {
  const [messages, setMessages] = useState<any[]>([]);
  const [newMsg, setNewMsg] = useState('');
  const [loading, setLoading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  const { data: session } = useSession();
  const currentUserId = session?.user?.id;
  
  useEffect(() => {
    if (chatId) {
      loadMessages();
      const POLL_INTERVAL = process.env.NODE_ENV === 'production' ? 10000 : 5000;
      const interval = setInterval(loadMessages, POLL_INTERVAL);
      return () => clearInterval(interval);
    }
  }, [chatId, type]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const loadMessages = async () => {
    if (type === 'order') {
      const history = await getOrderMessages(chatId);
      if (history && 'messages' in history) {
        setMessages(history.messages);
      }
    } else {
      const history = await getPreSaleMessages(chatId);
      setMessages(history);
    }
  };


  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMsg.trim()) return;

    setLoading(true);
    if (type === 'order') {
      const res = await sendOrderMessage(chatId, newMsg);
      if (res.success) {
        setNewMsg('');
        loadMessages();
      }
    } else {
      const res = await sendPreSaleMessage(chatId, newMsg);
      if (res.success) {
        setNewMsg('');
        loadMessages();
      }
    }
    setLoading(false);
  };

  return (
    <div className="flex flex-col h-full bg-white">
      {/* Header Inline */}
      <div className="bg-slate-900 p-4 shrink-0 flex items-center justify-between shadow-md z-10">
        <div>
          <p className="text-[10px] font-black text-[#7CB9E8] uppercase tracking-widest">
            {type === 'order' ? 'Chat de Pedido' : 'Consulta Preventa'}
          </p>
          <h3 className="text-white font-black text-sm tracking-tight">#{chatId.slice(0,8)}</h3>
        </div>
      </div>

      {/* Messages */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-4 bg-slate-50">
        {messages.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center p-6">
            <div className="w-12 h-12 bg-slate-100 rounded-full flex items-center justify-center text-xl mb-4">�Y'�</div>
            <p className="text-slate-400 font-bold text-xs uppercase tracking-widest">Inicia la conversación</p>
          </div>
        ) : messages.map((m) => {
          const isMe = currentUserId ? m.senderId === currentUserId : false;
          
          return (
            <div key={m.id} className={`flex ${isMe ? 'justify-end' : 'justify-start'} flex-col gap-1`}>
              <div className={`
                ${isMe ? 'bg-slate-900 text-white border-transparent rounded-tr-none' : 'bg-white border-slate-200 text-slate-900 rounded-tl-none'}
                border p-3 rounded-2xl shadow-sm text-sm font-medium w-fit max-w-[90%]
              `}>
                <p className="leading-relaxed">{m.content}</p>
                <p className={`text-[9px] mt-1 font-black uppercase ${isMe ? 'text-slate-400' : 'text-slate-400'}`}>
                  {new Date(m.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </p>
              </div>
            </div>
          )
        })}
      </div>

      {/* Input */}
      <form onSubmit={handleSend} className="p-4 border-t border-slate-200 bg-white flex gap-2 shrink-0">
        <Input 
          value={newMsg}
          onChange={(e) => setNewMsg(e.target.value)}
          placeholder="Escribe un mensaje..."
          className="flex-1 rounded-xl bg-slate-50 focus:bg-white text-sm py-5"
        />
        <Button 
          type="submit" 
          disabled={loading || !newMsg.trim()}
          className="bg-slate-900 text-white rounded-xl font-black text-[10px] uppercase px-6"
        >
          {loading ? '...' : 'ENVIAR'}
        </Button>
      </form>
    </div>
  );
}


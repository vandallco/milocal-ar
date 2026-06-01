'use client';

import React, { useState, useEffect, useRef } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { sendPreSaleInquiry } from '@/app/actions/chat';
import { useSession } from 'next-auth/react';

interface PreSaleChatDialogProps {
  productId: string;
  sellerId: string;
  sellerName: string;
  productName: string;
}

export default function PreSaleChatDialog({ productId, sellerId, sellerName, productName }: PreSaleChatDialogProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [content, setContent] = useState('');
  const [loading, setLoading] = useState(false);
  const { data: session } = useSession();

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!content.trim()) return;

    setLoading(true);

    const res = await sendPreSaleInquiry({
      sellerId,
      productId,
      content: `Hola! Estoy consultando por ${productName}: ${content}`
    });

    if (res.success) {
      alert("Consulta enviada con éxito. Verás la respuesta en tu centro de mensajes.");
      setIsOpen(false);
      setContent('');
    } else {
      alert(res.error);
    }
    setLoading(false);
  };

  if (!isOpen) {
    return (
      <button 
        onClick={() => setIsOpen(true)}
        className="w-full mt-2 py-3 rounded-xl border border-slate-200 text-[10px] font-black uppercase text-slate-400 hover:bg-slate-50 hover:text-slate-600 transition-all"
      >
        �Y-�️ Consultar Stock/Precio
      </button>
    );
  }

  return (
    <div className="fixed inset-0 z-[100000] flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm animate-in fade-in duration-300">
      <Card className="w-full max-w-md p-8 rounded-[2.5rem] bg-white border-none shadow-2xl">
        <div className="mb-6">
          <div className="w-12 h-12 bg-[#F0F7FF] rounded-2xl flex items-center justify-center text-2xl mb-4 text-[#7CB9E8]">�Y'�</div>
          <h3 className="text-xl font-black text-slate-900 uppercase tracking-tight">Preguntar al Vendedor</h3>
          <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mt-1">
            Proveedor: {sellerName}
          </p>
          <p className="text-sm font-bold text-slate-600 mt-4 px-4 py-3 bg-slate-50 rounded-2xl border border-slate-100">
             &quot;Hola! Estoy consultando por <span className="text-slate-900">{productName}</span>...&quot;
          </p>
        </div>

        <form onSubmit={handleSend} className="space-y-4">
          <textarea 
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="Escribe tu consulta específica (ej: ¿Tienen 50 bultos para mañana?)"
            className="w-full h-32 p-4 rounded-2xl border-2 border-slate-100 font-medium text-sm focus:border-slate-900 outline-none transition-all resize-none"
            required
          />
          <div className="flex gap-3">
             <Button 
               type="button"
               variant="ghost"
               onClick={() => setIsOpen(false)}
               className="flex-1 rounded-xl font-black text-[10px] uppercase tracking-widest py-6"
             >
                CANCELAR
             </Button>
             <Button 
               type="submit" 
               disabled={loading || !content.trim()}
               className="flex-[2] bg-slate-900 text-white rounded-xl font-black text-[10px] uppercase tracking-widest py-6 shadow-xl active:scale-95"
             >
                {loading ? 'ENVIANDO...' : 'ENVIAR CONSULTA �s�'}
             </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}


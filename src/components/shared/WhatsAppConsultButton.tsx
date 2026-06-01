"use client";

import React from 'react';
import { MessageCircle } from 'lucide-react';

interface WhatsAppConsultButtonProps {
  wholesalerNumber: string;
  productName: string;
  variant?: 'floating' | 'inline';
}

/**
 * FIX-20a: Botón "Consultar por WhatsApp"
 * Permite al comprador iniciar una charla directa con el vendedor.
 */
export default function WhatsAppConsultButton({ 
  wholesalerNumber, 
  productName,
  variant = 'inline'
}: WhatsAppConsultButtonProps) {
  
  const cleanNumber = wholesalerNumber.replace(/\D/g, '');
  const message = `Hola! Vengo de MiLocal.Ar y quería consultarte por el producto: ${productName}`;
  const link = `https://wa.me/${cleanNumber}?text=${encodeURIComponent(message)}`;

  if (variant === 'floating') {
    return (
      <a 
        href={link} 
        target="_blank" 
        rel="noopener noreferrer"
        className="fixed bottom-6 right-6 z-[100] bg-[#25D366] text-white p-4 rounded-full shadow-2xl hover:scale-110 active:scale-90 transition-all group animate-bounce-subtle"
      >
        <MessageCircle size={28} className="fill-white/10" />
        <span className="absolute right-full mr-4 bg-slate-900 text-white px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none">
          Consultar por WhatsApp
        </span>
      </a>
    );
  }

  return (
    <a 
      href={link} 
      target="_blank" 
      rel="noopener noreferrer"
      className="flex items-center justify-center gap-3 bg-emerald-50 text-emerald-600 border border-emerald-100 px-6 py-4 rounded-2xl font-black text-[10px] uppercase tracking-[0.15em] hover:bg-emerald-600 hover:text-white transition-all active:scale-95 w-full group shadow-sm hover:shadow-emerald-200"
    >
      <MessageCircle size={16} className="group-hover:fill-white/20" />
      Consultar WhatsApp
    </a>
  );
}


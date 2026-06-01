'use client';

import React from 'react';
import { useMessagePanel } from '@/hooks/use-message-panel';
import ChatWindow from './chat-window';
import { X } from 'lucide-react';

export default function MessagePanel() {
  const { isOpen, activeChatId, chatType, closePanel } = useMessagePanel();

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100] flex justify-end">
      {/* Backdrop */}
      <div 
        className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm transition-opacity" 
        onClick={closePanel} 
      />

      {/* Slide-in Panel */}
      <div className="relative w-full max-w-[400px] h-full bg-white shadow-2xl flex flex-col animate-in slide-in-from-right duration-300 border-l border-slate-200">
        
        {/* Panel Header */}
        <div className="flex items-center justify-between p-4 bg-white border-b border-slate-100 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-slate-900 rounded-lg flex items-center justify-center text-white text-sm">�Y-�️</div>
            <h2 className="font-black text-slate-900 uppercase tracking-tight text-sm">Mensajes</h2>
          </div>
          <button 
            onClick={closePanel} 
            className="p-2 text-slate-400 hover:text-slate-900 hover:bg-slate-100 rounded-full transition-colors"
            title="Cerrar panel"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Panel Content */}
        <div className="flex-1 overflow-hidden flex flex-col">
          {activeChatId && chatType ? (
            <ChatWindow chatId={activeChatId} type={chatType} />
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center p-8 text-center bg-slate-50">
              <div className="w-16 h-16 bg-slate-200 rounded-2xl flex items-center justify-center text-3xl mb-4">�Y"�</div>
              <p className="text-slate-900 font-black text-sm uppercase mb-2">Selecciona un chat</p>
              <p className="text-slate-500 text-xs font-medium">Inicia una conversación desde un pedido o producto para verla aquí.</p>
            </div>
          )}
        </div>

      </div>
    </div>
  );
}


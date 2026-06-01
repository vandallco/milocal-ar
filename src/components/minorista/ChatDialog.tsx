"use client";

import { useState, useRef, useEffect } from 'react';
import { getOrderMessages, sendOrderMessage } from '@/app/actions/chat';
import { useAudioRecorder } from '@/hooks/useAudioRecorder';
const Mic = ({ className }: { className?: string }) => <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" x2="12" y1="19" y2="22"/></svg>;
const MicOff = ({ className }: { className?: string }) => <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><line x1="2" y1="2" x2="22" y2="22"/><path d="M18.89 13.23A7.12 7.12 0 0 0 19 12v-2"/><path d="M5 10v2a7 7 0 0 0 12 5"/><path d="M12 2a3 3 0 0 1 3 3v7"/><path d="M12 19v3"/><line x1="2" y1="2" x2="22" y2="22"/></svg>;
const Send = ({ className }: { className?: string }) => <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><path d="m22 2-7 20-4-9-9-4Z"/><path d="M22 2 11 13"/></svg>;

export default function ChatDialog({ 
  orderId, 
  wholesalerName, 
  onClose 
}: { 
  orderId: string; 
  wholesalerName: string; 
  onClose: () => void;
}) {
  const [messages, setMessages] = useState<any[]>([]);
  const [newMessage, setNewMessage] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isSending, setIsSending] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  const { isRecording, isTranscribing, transcript, error: audioError, startRecording, stopRecording, resetTranscript } = useAudioRecorder();

  const supportsAudio = typeof window !== 'undefined' && (window.SpeechRecognition || window.webkitSpeechRecognition);

  useEffect(() => {
    fetchMessages();
    const interval = setInterval(fetchMessages, 5000); // Poll every 5s
    return () => clearInterval(interval);
  }, [orderId]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const fetchMessages = async () => {
    try {
      const data = await getOrderMessages(orderId);
      if (data && 'messages' in data) {
        setMessages(data.messages);
      }
    } catch (error: any) {

      console.error("Error fetching messages:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessage.trim() || isSending) return;

    try {
      setIsSending(true);
      const result = await sendOrderMessage(orderId, newMessage);
      if (result.success) {
        setNewMessage("");
        fetchMessages();
      }
    } finally {
      setIsSending(false);
    }
  };

  const handleSendVoiceMessage = async () => {
    if (!transcript.trim()) return;
    setIsSending(true);
    try {
      const result = await sendOrderMessage(orderId, `[�YZ� Audio] ${transcript.trim()}`);
      if (result.success) {
        resetTranscript();
        fetchMessages();
      }
    } finally {
      setIsSending(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-slate-950/60 backdrop-blur-sm" onClick={onClose}></div>
      <div className="relative w-full max-w-lg bg-white rounded-modal shadow-2xl flex flex-col h-[600px] overflow-hidden animate-in zoom-in-95 duration-200 border border-slate-200">
        
        {/* Header */}
        <div className="p-6 border-b border-slate-100 bg-slate-50 flex justify-between items-center">
          <div>
            <h3 className="font-black text-slate-900 uppercase tracking-tight flex items-center gap-2 text-lg">
               �Y'� Chat con {wholesalerName}
            </h3>
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-0.5">Pedido #{orderId.slice(0, 8).toUpperCase()}</p>
          </div>
          <button onClick={onClose} className="w-10 h-10 bg-white hover:bg-slate-200 rounded-xl flex items-center justify-center font-black text-lg transition-all shadow-sm border border-slate-100">&times;</button>
        </div>

        {/* Messages area */}
        <div 
          ref={scrollRef}
          className="flex-1 overflow-y-auto p-6 space-y-4 bg-slate-50/50"
        >
          {isLoading ? (
            <div className="flex justify-center py-10">
              <span className="animate-spin text-2xl">⏳</span>
            </div>
          ) : messages.length === 0 ? (
            <div className="text-center py-10 opacity-40">
              <p className="text-sm font-bold uppercase tracking-widest">Sin mensajes aún</p>
              <p className="text-xs">Iniciá la conversación con tu proveedor</p>
            </div>
          ) : (
            messages.map((msg) => {
              const isMe = msg.sender.role === 'MINORISTA';
              return (
                <div key={msg.id} className={`flex ${isMe ? 'justify-end' : 'justify-start'}`}>
                  <div className={`max-w-[80%] p-4 rounded-2xl shadow-sm ${
                    isMe 
                    ? 'bg-slate-900 text-white rounded-tr-none' 
                    : 'bg-white text-slate-800 rounded-tl-none border border-slate-100'
                  }`}>
                    <p className="text-xs font-black opacity-50 uppercase tracking-widest mb-1">
                      {isMe ? 'Tú' : msg.sender.storeName}
                    </p>
                    <p className="text-sm font-medium">{msg.content}</p>
                    <p className="text-[9px] mt-2 opacity-50 text-right">
                      {new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </p>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Input area */}
        <form onSubmit={handleSend} className="p-6 bg-white border-t border-slate-100">
 
           {/* Indicador de grabación activa */}
           {isRecording && (
             <div className="px-4 pb-3 flex items-center gap-3">
               <div className="flex items-center gap-2">
                 <div className="w-2.5 h-2.5 rounded-full bg-rose-500 animate-pulse"></div>
                 <span className="text-[10px] font-black text-rose-500 uppercase tracking-widest">Grabando...</span>
               </div>
               {transcript && (
                 <p className="text-xs text-slate-400 italic truncate flex-1">{transcript}</p>
               )}
             </div>
           )}
 
           {/* Preview del transcript cuando hay texto y NO se está grabando */}
           {transcript && !isRecording && (
             <div className="px-4 pb-3 flex items-center gap-3">
               <span className="text-[10px] font-black text-emerald-500 uppercase tracking-widest">Transcripción:</span>
               <p className="text-xs text-slate-600 italic flex-1">{transcript}</p>
               <button
                 type="button"
                 onClick={resetTranscript}
                 className="text-[9px] font-black text-slate-400 hover:text-rose-500 uppercase tracking-widest"
               >
                 Descartar
               </button>
             </div>
           )}
 
           {/* Error de audio */}
           {audioError && (
             <div className="px-4 pb-3">
               <p className="text-[10px] font-bold text-rose-500">{audioError}</p>
             </div>
           )}
 
           <div className="flex gap-3 items-center">
             <input 
               type="text" 
               value={newMessage}
               onChange={(e) => setNewMessage(e.target.value)}
               placeholder="Escribí un mensaje..."
               className="flex-1 bg-slate-50 border border-slate-200 rounded-2xl px-6 py-4 outline-none focus:ring-2 focus:ring-[#7CB9E8]/20 focus:border-[#7CB9E8] font-medium text-sm transition-all"
             />
 
             {/* Botón de Micrófono */}
             {supportsAudio && (
               <button 
                 type="button"
                 onClick={isRecording ? stopRecording : startRecording}
                 disabled={isSending}
                 className={`w-14 h-14 rounded-2xl flex items-center justify-center shadow-lg transition-all active:scale-95 disabled:opacity-50 ${
                   isRecording 
                     ? 'bg-rose-500 text-white shadow-rose-500/30 animate-pulse' 
                     : 'bg-slate-100 text-slate-500 hover:bg-slate-200 hover:text-slate-700'
                 }`}
                 title={isRecording ? 'Detener grabación' : 'Grabar mensaje de voz'}
               >
                 {isRecording ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
               </button>
             )}
 
             {/* Botón de enviar texto */}
             <button 
               type="submit"
               disabled={!newMessage.trim() || isSending}
               className="bg-slate-900 text-white w-14 h-14 rounded-2xl flex items-center justify-center shadow-lg hover:bg-[#7CB9E8] transition-all disabled:opacity-50 active:scale-95"
             >
               <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m22 2-7 20-4-9-9-4Z"/><path d="M22 2 11 13"/></svg>
             </button>
 
             {/* Botón de enviar audio (solo si hay transcript y no está grabando) */}
             {transcript && !isRecording && (
               <button 
                 type="button"
                 onClick={handleSendVoiceMessage}
                 disabled={isSending}
                 className="bg-emerald-500 text-white w-14 h-14 rounded-2xl flex items-center justify-center shadow-lg hover:bg-emerald-600 transition-all active:scale-95 disabled:opacity-50"
                 title="Enviar mensaje de voz"
               >
                 <Send className="w-5 h-5" />
               </button>
             )}
           </div>
        </form>
      </div>
    </div>
  );
}


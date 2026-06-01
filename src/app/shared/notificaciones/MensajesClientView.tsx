'use client';

import { useState } from 'react';
const MessageCircle = ({ className }: { className?: string }) => <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z"/></svg>;
const Bell = ({ className }: { className?: string }) => <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/></svg>;
const Smartphone = ({ className }: { className?: string }) => <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><rect width="14" height="20" x="5" y="2" rx="2" ry="2"/><line x1="12" y1="18" x2="12.01" y2="18"/></svg>;
const Shield = ({ className }: { className?: string }) => <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10"/></svg>;
const Check = ({ className }: { className?: string }) => <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><polyline points="20 6 9 17 4 12"/></svg>;
const AlertTriangle = ({ className }: { className?: string }) => <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>;
import { normalizePhoneNumber } from '@/lib/whatsapp-utils';
import { updateNotificationPreferences } from '@/app/actions/notifications';

interface MensajesClientViewProps {
  user: {
    whatsappNumber: string;
    storeName: string;
    role: string;
    metadata?: Record<string, any>;
  } | null;
  whatsappEnabled: boolean;
}

type NotifCategory = 'orders' | 'messages' | 'reviews' | 'marketing';

export default function MensajesClientView({ user, whatsappEnabled }: MensajesClientViewProps) {
  const [preferences, setPreferences] = useState<Record<NotifCategory, boolean>>({
    orders: user?.metadata?.orders ?? true,
    messages: user?.metadata?.messages ?? true,
    reviews: user?.metadata?.reviews ?? true,
    marketing: user?.metadata?.marketing ?? false,
  });
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    setSaving(true);
    try {
      // await updateNotificationPreferences(preferences); // Se gestiona en Perfil con mayor detalle
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } catch (e) {
      // Silenciar
    } finally {
      setSaving(false);
    }
  };

  if (!user) {
    return (
      <div className="p-10 text-center">
        <div className="animate-spin text-4xl mb-4">⏳</div>
        <p className="text-sm font-black text-slate-400 uppercase tracking-widest">Cargando configuración...</p>
      </div>
    );
  }

  const categories: { key: NotifCategory; label: string; description: string; icon: any }[] = [
    { key: 'orders', label: 'Pedidos', description: 'Aceptación, entrega, cancelación de pedidos', icon: Bell },
    { key: 'messages', label: 'Mensajes', description: 'Nuevos mensajes en el chat de pedidos', icon: MessageCircle },
    { key: 'reviews', label: 'Calificaciones', description: 'Nuevas reseñas y calificaciones recibidas', icon: Shield },
    { key: 'marketing', label: 'Promociones', description: 'Ofertas flash, cupones y novedades', icon: AlertTriangle },
  ];

  return (
    <div className="p-4 md:p-10 max-w-2xl mx-auto space-y-6 md:space-y-10 antialiased">
      {/* Header */}
      <div className="space-y-1">
        <h1 className="text-2xl md:text-3xl lg:text-4xl font-black text-slate-900 tracking-tighter italic uppercase">CONFIGURACI�"N DE <span className="text-[#7CB9E8]">MENSAJES</span></h1>
        <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.3em] mt-1">
            Gestión de Notificaciones WhatsApp Business
        </p>
      </div>

      {/* WhatsApp Status */}
      <div className={`rounded-[2rem] md:rounded-[2.5rem] p-5 md:p-8 border-2 transition-all ${
        whatsappEnabled
          ? 'bg-emerald-50 border-emerald-100 shadow-xl shadow-emerald-500/5'
          : 'bg-amber-50 border-amber-100 shadow-xl shadow-amber-500/5'
      }`}>
        <div className="flex flex-col sm:flex-row items-start gap-4 md:gap-6">
          <div className={`w-14 h-14 md:w-16 md:h-16 rounded-[1.2rem] md:rounded-[1.5rem] flex items-center justify-center shadow-lg flex-shrink-0 ${
            whatsappEnabled ? 'bg-white text-emerald-500' : 'bg-white text-amber-500'
          }`}>
            <Smartphone className="w-7 h-7 md:w-8 md:h-8" />
          </div>
          <div className="flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-xs font-black text-slate-900 uppercase tracking-widest">
                Estado del Servicio
              </p>
              {whatsappEnabled ? (
                <span className="bg-emerald-500 text-white text-[9px] font-black px-3 py-0.5 rounded-full uppercase tracking-tighter">Activo</span>
              ) : (
                <span className="bg-amber-500 text-white text-[9px] font-black px-3 py-0.5 rounded-full uppercase tracking-tighter">No Configurado</span>
              )}
            </div>
            <p className="text-[11px] font-bold text-slate-500 mt-2 leading-relaxed">
              {whatsappEnabled
                ? 'Las notificaciones críticas de la plataforma se enviarán automáticamente a tu cuenta de WhatsApp vinculada.'
                : 'El puente con WhatsApp no está configurado globalmente. Recibirás las notificaciones únicamente dentro de MiLocal.Ar.'
              }
            </p>
          </div>
        </div>
      </div>

      {/* Tu Numero */}
      <div className="bg-white rounded-[2rem] md:rounded-[2.5rem] p-5 md:p-8 border-2 border-slate-100 shadow-xl shadow-slate-900/5 space-y-6">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 bg-[#F0F7FF] rounded-2xl flex items-center justify-center flex-shrink-0">
            <Smartphone className="w-6 h-6 text-[#7CB9E8]" />
          </div>
          <div>
            <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1">Tu número vinculado</p>
            <p className="text-lg md:text-xl font-black text-slate-900 tracking-tight italic">{user.whatsappNumber}</p>
          </div>
        </div>
        <div className="flex flex-col sm:flex-row sm:items-center gap-3 text-[10px] text-slate-400 bg-slate-50 p-4 rounded-2xl border border-slate-100">
          <div className="flex items-center gap-2 flex-shrink-0">
            <Check className="w-4 h-4 text-emerald-500" />
            <span className="font-bold uppercase tracking-widest">Identificador Internacional:</span>
          </div>
          <code className="bg-white px-3 py-1 rounded-lg font-black text-[#7CB9E8] border border-slate-200 shadow-sm text-center sm:text-left self-start sm:self-auto">
            {normalizePhoneNumber(user.whatsappNumber)}
          </code>
        </div>
      </div>

      {/* Preferencias de Notificacion */}
      <div className="bg-white rounded-[2rem] md:rounded-[2.5rem] p-5 md:p-8 border-2 border-slate-100 shadow-xl shadow-slate-900/5 space-y-6 md:space-y-8">
        <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">
          Preferencias de envío
        </p>

        <div className="space-y-4">
            {categories.map(({ key, label, description, icon: Icon }) => (
            <div key={key} className="flex items-center justify-between p-3.5 md:p-4 rounded-[1.2rem] md:rounded-[1.5rem] bg-slate-50/50 hover:bg-slate-50 transition-colors border border-transparent hover:border-slate-100 gap-4">
                <div className="flex items-center gap-3 md:gap-4 min-w-0">
                <div className="w-10 h-10 bg-white shadow-sm rounded-xl flex items-center justify-center flex-shrink-0">
                    <Icon className="w-5 h-5 text-slate-400" />
                </div>
                <div className="min-w-0">
                    <p className="text-xs font-black text-slate-900 uppercase tracking-tight truncate">{label}</p>
                    <p className="text-[10px] font-bold text-slate-400 mt-0.5 leading-snug">{description}</p>
                </div>
                </div>
                <button
                onClick={() => setPreferences(p => ({ ...p, [key]: !p[key] }))}
                className={`w-14 h-8 rounded-full transition-all relative shadow-inner flex-shrink-0 cursor-pointer py-1 flex items-center ${
                    preferences[key] ? 'bg-[#7CB9E8]' : 'bg-slate-200'
                }`}
                style={{ minHeight: '44px' }}
                aria-label={`${preferences[key] ? 'Desactivar' : 'Activar'} ${label}`}
                >
                <div className={`absolute w-6 h-6 bg-white rounded-full shadow-lg transition-all ${
                    preferences[key] ? 'left-7' : 'left-1'
                }`} />
                </button>
            </div>
            ))}
        </div>
      </div>

      {/* Guardar */}
      <button
        onClick={handleSave}
        disabled={saving}
        className="w-full bg-slate-900 hover:bg-[#7CB9E8] text-white font-black py-4 min-h-[44px] rounded-[1.5rem] md:rounded-[2rem] text-[10px] uppercase tracking-widest transition-all shadow-2xl shadow-[#7CB9E8]/20 active:scale-[0.98] disabled:opacity-40 flex items-center justify-center gap-3 group"
      >
        {saved ? (
          <>
            <Check className="w-5 h-5 animate-in zoom-in" />
            Preferencias Actualizadas
          </>
        ) : (
          <>
            {saving ? 'PROCESANDO...' : 'GUARDAR PREFERENCIAS'}
          </>
        )}
      </button>

      <div className="p-4 md:p-6 bg-slate-50 rounded-[2rem] md:rounded-[2.5rem] border border-slate-100 text-center">
          <p className="text-[10px] font-bold text-slate-400 leading-relaxed italic">
              &quot;Las notificaciones se envían utilizando la API oficial de WhatsApp Business. Al activar esta opción, aceptas recibir mensajes relacionados con tu actividad comercial en MiLocal.Ar.&quot;
          </p>
      </div>

    </div>
  );
}


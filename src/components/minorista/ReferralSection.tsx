"use client";

import React, { useState } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import { Share2, Copy, Users, Sparkles, Gift } from 'lucide-react';

interface ReferralSectionProps {
  referralCode: string | null;
  referralCount: number;
}

/**
 * FIX-23a: Sección de Referidos MiLocal.Ar
 * Permite al usuario copiar su código e invitar a otros negocios.
 */
export default function ReferralSection({ referralCode: initialCode, referralCount }: ReferralSectionProps) {
  const [code, setCode] = useState<string | null>(initialCode);
  const [isGenerating, setIsGenerating] = useState(false);

  const generateCode = async () => {
    setIsGenerating(true);
    try {
      const { generateReferralCodeAction } = await import('@/app/actions/referrals');
      const res = await generateReferralCodeAction();
      if (res.success) {
        setCode(res.code ?? null);
        toast.success("¡Código generado con éxito!");
      } else {
        toast.error("Error al generar el código");
      }
    } catch (err) {
      toast.error("Error de conexión");
    } finally {
      setIsGenerating(false);
    }
  };

  const copyToClipboard = () => {
    if (!code) return;
    const shareLink = `${window.location.origin}/auth/register?ref=${code}`;
    navigator.clipboard.writeText(shareLink);
    toast.success("¡Link de invitación copiado!");
  };

  return (
    <div className="space-y-8">
      {/* Invite Card */}
      <Card className="bg-white border border-slate-100 rounded-[2.5rem] p-10 shadow-xl relative overflow-hidden">
        <div className="absolute top-0 right-0 w-32 h-32 bg-[#7CB9E8]/5 rounded-full -mr-10 -mt-10" />
        
        <div className="flex flex-col md:flex-row gap-10 items-center">
          <div className="flex-1 space-y-4">
             <div className="w-12 h-12 bg-blue-50 rounded-2xl flex items-center justify-center text-blue-600">
                <Users size={28} />
             </div>
             <h2 className="text-3xl font-black text-slate-900 tracking-tighter italic uppercase">
                Invitá a otro <span className="text-[#7CB9E8]">negocio</span>
             </h2>
             <p className="text-sm text-slate-500 font-medium leading-relaxed">
                Por cada colega que se registre con tu código y realice su primera compra, ambos reciben <span className="text-[#00275B] font-black italic">500 puntos</span> de regalo.
             </p>
          </div>

          <div className="w-full md:w-auto flex flex-col gap-4">
             {code ? (
                <div className="flex flex-col gap-2">
                   <div className="bg-slate-50 border-2 border-dashed border-slate-200 rounded-2xl px-6 py-4 flex items-center justify-between gap-4">
                      <span className="font-black text-slate-900 tracking-widest text-lg">{code}</span>
                      <button onClick={copyToClipboard} className="text-[#7CB9E8] hover:text-[#00275B] transition-colors">
                         <Copy size={20} />
                      </button>
                   </div>
                   <Button 
                      onClick={copyToClipboard}
                      className="bg-slate-900 text-white rounded-2xl px-8 py-6 text-[10px] font-black uppercase tracking-widest shadow-xl active:scale-95 transition-all w-full"
                   >
                      <Share2 size={16} className="mr-2" /> Compartir Link
                   </Button>
                </div>
             ) : (
                <Button 
                   onClick={generateCode}
                   disabled={isGenerating}
                   className="bg-[#7CB9E8] text-[#00275B] rounded-2xl px-12 py-8 text-[10px] font-black uppercase tracking-[0.2em] shadow-xl active:scale-95 transition-all"
                >
                   {isGenerating ? 'Generando...' : 'Obtener mi código'}
                </Button>
             )}
          </div>
        </div>
      </Card>

      {/* Stats and Steps */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
         <Card className="p-8 rounded-[2rem] border-slate-100 bg-slate-50/50 flex items-center justify-between">
            <div>
               <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Amigos invitados</p>
               <h4 className="text-4xl font-black text-slate-900">{referralCount}</h4>
            </div>
            <div className="w-16 h-16 bg-white rounded-2xl shadow-sm flex items-center justify-center text-3xl">
               �Y��
            </div>
         </Card>

         <Card className="p-8 rounded-[2rem] border-slate-100 bg-slate-50/50 flex items-center justify-between">
            <div>
               <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Premios acumulados</p>
               <h4 className="text-4xl font-black text-emerald-500">{(referralCount * 500).toLocaleString()} <span className="text-xs">pts</span></h4>
            </div>
            <div className="w-16 h-16 bg-white rounded-2xl shadow-sm flex items-center justify-center text-3xl">
               �YZ�
            </div>
         </Card>
      </div>

      {/* Steps UI */}
      <div className="pt-10">
         <h3 className="text-center text-[10px] font-black text-slate-300 uppercase tracking-[0.5em] mb-10">Cómo funciona</h3>
         <div className="grid grid-cols-1 md:grid-cols-3 gap-10">
            <div className="text-center space-y-4">
               <div className="w-12 h-12 bg-white shadow-md rounded-2xl flex items-center justify-center mx-auto text-blue-600 font-black">1</div>
               <h5 className="text-[10px] font-black text-slate-900 uppercase tracking-widest">Compartí el Link</h5>
               <p className="text-[10px] text-slate-400 font-bold uppercase leading-relaxed">Enviás el enlace de invitación a tu colega.</p>
            </div>
            <div className="text-center space-y-4">
               <div className="w-12 h-12 bg-white shadow-md rounded-2xl flex items-center justify-center mx-auto text-blue-600 font-black">2</div>
               <h5 className="text-[10px] font-black text-slate-900 uppercase tracking-widest">Registro y Compra</h5>
               <p className="text-[10px] text-slate-400 font-bold uppercase leading-relaxed">Tu colega se registra y hace su primer pedido.</p>
            </div>
            <div className="text-center space-y-4">
               <div className="w-12 h-12 bg-white shadow-md rounded-2xl flex items-center justify-center mx-auto text-emerald-500 font-black">3</div>
               <h5 className="text-[10px] font-black text-slate-900 uppercase tracking-widest">Recibí 500 Puntos</h5>
               <p className="text-[10px] text-slate-400 font-bold uppercase leading-relaxed">Acreditamos los puntos automáticamente a ambos.</p>
            </div>
         </div>
      </div>
    </div>
  );
}


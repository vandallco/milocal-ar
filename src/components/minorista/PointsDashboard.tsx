"use client";

import React, { useState } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import { Coins, ArrowRightLeft, Gift, Shield } from 'lucide-react';
import ConfirmDialog from '@/components/shared/ConfirmDialog';

interface PointsDashboardProps {
  initialPoints: number;
  userId: string;
}

/**
 * FIX-22d: Dashboard de Puntos y Fidelización
 * Permite al minorista ver su balance y canjear puntos por crédito.
 */
export default function PointsDashboard({ initialPoints, userId }: PointsDashboardProps) {
  const [points, setPoints] = useState(initialPoints);
  const [isRedeeming, setIsRedeeming] = useState(false);
  const [showConfirmRedeem, setShowConfirmRedeem] = useState(false);

  const handleRedeem = () => {
    if (points < 1000) {
      toast.error("Necesitás al menos 1.000 puntos para canjear.");
      return;
    }
    setShowConfirmRedeem(true);
  };

  const confirmRedeem = async () => {
    setShowConfirmRedeem(false);
    setIsRedeeming(true);
    try {
      // Usamos una server action que crearemos a continuación
      const { redeemPointsAction } = await import('@/app/actions/points');
      const res = await redeemPointsAction(1000);
      
      if (res.success) {
        setPoints(prev => prev - 1000);
        toast.success(`¡�?xito! Se acreditaron $${res.creditAmount} en tu cuenta.`);
      } else {
        toast.error(res.error || "Error al canjear puntos");
      }
    } catch (err) {
      toast.error("Error de conexión");
    } finally {
      setIsRedeeming(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Card */}
      <Card className="bg-gradient-to-br from-slate-900 via-[#00275B] to-slate-900 border-none rounded-[2.5rem] p-8 text-white shadow-2xl relative overflow-hidden group">
        <div className="absolute top-0 right-0 w-64 h-64 bg-[#7CB9E8]/10 rounded-full blur-3xl -mr-20 -mt-20 group-hover:bg-[#7CB9E8]/20 transition-all duration-700" />
        
        <div className="relative z-10 flex flex-col md:flex-row justify-between items-center gap-8">
          <div className="flex items-center gap-6">
            <div className="w-20 h-20 bg-white/10 backdrop-blur-md rounded-3xl flex items-center justify-center shadow-xl border border-white/10">
              <Coins size={40} className="text-[#7CB9E8] animate-pulse" />
            </div>
            <div>
              <p className="text-[10px] font-black text-[#7CB9E8] uppercase tracking-[0.3em] mb-1">MiLocal.Ar Points</p>
              <h2 className="text-5xl font-black tracking-tighter italic">{points.toLocaleString()}</h2>
              <p className="text-white/40 text-[10px] font-bold uppercase tracking-widest mt-1 flex items-center gap-2">
                <Shield size={12} /> Nivel Bronce
              </p>
            </div>
          </div>
          
          <div className="flex flex-col gap-3 w-full md:w-auto">
            <Button 
              onClick={handleRedeem}
              disabled={isRedeeming || points < 1000}
              className="bg-[#7CB9E8] hover:bg-white text-[#00275B] font-black rounded-2xl px-10 py-7 text-[10px] uppercase tracking-widest transition-all active:scale-95 shadow-lg shadow-[#7CB9E8]/20 disabled:opacity-50"
            >
              {isRedeeming ? 'PROCESANDO...' : 'CANJEAR 1.000 PTS'}
            </Button>
            <p className="text-center text-[9px] font-bold text-white/30 uppercase tracking-widest">
              Equivale a $100 ARS en crédito
            </p>
          </div>
        </div>
      </Card>

      {/* Benefits Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white p-6 rounded-[2rem] border border-slate-100 shadow-sm flex items-center gap-4">
           <div className="w-12 h-12 bg-emerald-50 rounded-2xl flex items-center justify-center text-emerald-500">
              <ArrowRightLeft size={24} />
           </div>
           <div>
              <h4 className="text-[10px] font-black text-slate-900 uppercase tracking-widest">Canje Flexible</h4>
              <p className="text-[10px] text-slate-400 font-bold uppercase">Usa puntos como efectivo</p>
           </div>
        </div>
        
        <div className="bg-white p-6 rounded-[2rem] border border-slate-100 shadow-sm flex items-center gap-4">
           <div className="w-12 h-12 bg-amber-50 rounded-2xl flex items-center justify-center text-amber-500">
              <Gift size={24} />
           </div>
           <div>
              <h4 className="text-[10px] font-black text-slate-900 uppercase tracking-widest">Premios Exclusivos</h4>
              <p className="text-[10px] text-slate-400 font-bold uppercase">Accedé a ofertas relámpago</p>
           </div>
        </div>

        <div className="bg-white p-6 rounded-[2rem] border border-slate-100 shadow-sm flex items-center gap-4">
           <div className="w-12 h-12 bg-violet-50 rounded-2xl flex items-center justify-center text-violet-500">
              <Shield size={24} />
           </div>
           <div>
              <h4 className="text-[10px] font-black text-slate-900 uppercase tracking-widest">Seguridad Garantizada</h4>
              <p className="text-[10px] text-slate-400 font-bold uppercase">Tus puntos no vencen</p>
           </div>
        </div>
      </div>
      {showConfirmRedeem && (
        <ConfirmDialog
          isOpen={showConfirmRedeem}
          title="Canjear Puntos"
          description="¿Estás seguro de que querés canjear 1.000 puntos por $100 ARS de crédito en tu billetera virtual?"
          confirmText="Sí, canjear"
          cancelText="Cancelar"
          variant="primary"
          onConfirm={confirmRedeem}
          onCancel={() => setShowConfirmRedeem(false)}
        />
      )}
    </div>
  );
}


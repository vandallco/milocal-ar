// src/components/orders/OrderTimeline.tsx
'use client';

import React from 'react';
import { CheckCircle2, Clock, Truck, Package, ShieldCheck, AlertCircle } from 'lucide-react';
import { OrderStatus } from '@prisma/client';

interface TimelineStep {
  status: OrderStatus | 'PAID' | 'SHIPPED' | 'COMPLETED';
  label: string;
  description: string;
  icon: any;
}

const STEPS: TimelineStep[] = [
  { status: 'PENDING', label: 'Pedido Realizado', description: 'El pedido fue enviado al proveedor', icon: Clock },
  { status: 'ACCEPTED', label: 'Aceptado', description: 'El proveedor aceptó tu pedido', icon: Package },
  { status: 'SENADO', label: 'Seña Pagada', description: 'Se confirmó el pago o seña', icon: ShieldCheck },
  { status: 'EN_CAMINO', label: 'En Camino', description: 'El pedido está siendo enviado', icon: Truck },
  { status: 'COMPLETADO', label: 'Completado', description: '¡Pedido entregado con éxito!', icon: CheckCircle2 },
];

export default function OrderTimeline({ currentStatus, isPaid }: { currentStatus: OrderStatus, isPaid: boolean }) {
  // Mapear el estado actual a un índice de STEPS
  let currentIdx = STEPS.findIndex(s => s.status === currentStatus);
  if (currentStatus === 'ACCEPTED' && isPaid) currentIdx = 2; // Paid (SENADO)
  if (currentStatus === 'EN_CAMINO') currentIdx = 3;
  if (currentStatus === 'COMPLETADO') currentIdx = 4;
  if (currentStatus === 'EN_LOCAL') currentIdx = 4; // También completado para el timeline simplificado

  return (
    <div className="py-8">
      <div className="relative">
        {/* Linea de fondo */}
        <div className="absolute top-5 left-8 right-8 h-1 bg-slate-100 -z-0" />
        
        {/* Linea de progreso */}
        <div 
          className="absolute top-5 left-8 h-1 bg-blue-600 transition-all duration-1000 -z-0" 
          style={{ width: `${(currentIdx / (STEPS.length - 1)) * 100}%` }}
        />

        <div className="flex justify-between relative z-10">
          {STEPS.map((step, idx) => {
            const isCompleted = idx <= currentIdx;
            const isCurrent = idx === currentIdx;
            const Icon = step.icon;

            return (
              <div key={idx} className="flex flex-col items-center text-center max-w-[120px]">
                <div className={`w-10 h-10 rounded-full flex items-center justify-center transition-all duration-500 ${
                  isCompleted ? 'bg-blue-600 text-white shadow-lg shadow-blue-200' : 'bg-white border-2 border-slate-200 text-slate-300'
                } ${isCurrent ? 'ring-4 ring-blue-50' : ''}`}>
                  <Icon size={18} />
                </div>
                <div className="mt-4 space-y-1">
                  <p className={`text-[10px] font-black uppercase tracking-wider ${isCompleted ? 'text-slate-900' : 'text-slate-400'}`}>
                    {step.label}
                  </p>
                  <p className="text-[8px] text-slate-400 leading-tight">
                    {step.description}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {currentStatus === 'CANCELLED' && (
        <div className="mt-8 p-4 bg-red-50 border border-red-100 rounded-2xl flex items-center gap-3 text-red-600 text-xs font-medium">
          <AlertCircle size={16} />
          <span>Este pedido fue cancelado.</span>
        </div>
      )}
    </div>
  );
}


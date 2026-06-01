'use client';

import * as React from 'react';
import { motion } from 'framer-motion';
import { CheckCircle2, Clock, Truck, ShieldCheck, XCircle } from 'lucide-react';
import { cn } from '@/lib/utils';

interface TimelineStep {
  title: string;
  description: string;
  status: 'upcoming' | 'current' | 'completed' | 'failed';
  icon: React.ReactNode;
  date?: string;
}

interface ReservationTimelineProps {
  currentStatus: string;
  createdAt: string;
  updatedAt?: string;
  rejectReason?: string;
}

export default function ReservationTimeline({
  currentStatus,
  createdAt,
  updatedAt,
  rejectReason
}: ReservationTimelineProps) {
  
  const formatDate = (dateStr?: string) => {
    if (!dateStr) return undefined;
    const date = new Date(dateStr);
    return date.toLocaleDateString('es-AR', {
      day: 'numeric',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  // Mapear los pasos según el estado actual de MiLocal.ar
  const getSteps = (): TimelineStep[] => {
    const isRejected = currentStatus === 'rejected' || currentStatus === 'rejected_mayorista';
    const isCancelled = currentStatus === 'cancelled' || currentStatus === 'CANCELLED';

    const steps: TimelineStep[] = [
      {
        title: 'Reserva Realizada',
        description: 'La reserva ha sido registrada y está a la espera de confirmación de stock por el mayorista.',
        status: 'completed',
        icon: <Clock className="w-5 h-5" />,
        date: formatDate(createdAt)
      }
    ];

    // Paso 2: Confirmación
    if (isRejected || isCancelled) {
      steps.push({
        title: isCancelled ? 'Reserva Cancelada' : 'Reserva Rechazada',
        description: rejectReason || 'La reserva fue cancelada/rechazada y el stock ha sido liberado.',
        status: 'failed',
        icon: <XCircle className="w-5 h-5" />,
        date: formatDate(updatedAt || createdAt)
      });
    } else {
      // Paso de Confirmación normal
      const isConfirmed = ['confirmed', 'COMPLETADO', 'COMPLETADO', 'COMPLETADO'].includes(currentStatus);
      steps.push({
        title: 'Confirmada por el Mayorista',
        description: isConfirmed 
          ? 'El mayorista reservó tu mercadería y está preparando el pedido.' 
          : 'A la espera de confirmación de stock.',
        status: isConfirmed ? 'completed' : (currentStatus === 'pending_mayorista' ? 'current' : 'upcoming'),
        icon: <CheckCircle2 className="w-5 h-5" />,
        date: isConfirmed ? formatDate(updatedAt) : undefined
      });

      // Paso de Entrega
      const isCOMPLETADO = ['COMPLETADO', 'COMPLETADO', 'COMPLETADO'].includes(currentStatus);
      steps.push({
        title: 'Entregada y Concretada',
        description: isCOMPLETADO 
          ? 'Mercadería entregada. Se sumaron +10 puntos de lealtad.' 
          : 'Retiro en depósito o envío del pedido.',
        status: isCOMPLETADO ? 'completed' : (currentStatus === 'confirmed' ? 'current' : 'upcoming'),
        icon: <Truck className="w-5 h-5" />,
        date: isCOMPLETADO ? formatDate(updatedAt) : undefined
      });
    }

    return steps;
  };

  const steps = getSteps();

  return (
    <div className="py-4 px-2">
      <div className="flow-root">
        <ul className="-mb-8">
          {steps.map((step, idx) => (
            <li key={idx}>
              <div className="relative pb-8">
                {/* Línea de conexión */}
                {idx !== steps.length - 1 && (
                  <span
                    className={cn(
                      "absolute top-5 left-5 -ml-px h-full w-0.5 bg-slate-200",
                      step.status === 'completed' && "bg-accent"
                    )}
                    aria-hidden="true"
                  />
                )}
                
                <div className="relative flex space-x-4">
                  {/* Icono del Paso */}
                  <div>
                    <motion.span
                      initial={{ scale: 0.9, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      transition={{ delay: idx * 0.1 }}
                      className={cn(
                        "h-10 w-10 rounded-full flex items-center justify-center ring-8 ring-white transition-all",
                        step.status === 'completed' && "bg-primary text-white",
                        step.status === 'current' && "bg-light-racing text-primary border-2 border-accent animate-pulse-slow",
                        step.status === 'upcoming' && "bg-slate-50 text-slate-400 border border-slate-200",
                        step.status === 'failed' && "bg-red-100 text-red-600 border border-red-200"
                      )}
                    >
                      {step.icon}
                    </motion.span>
                  </div>

                  {/* Detalle del Paso */}
                  <div className="flex-1 min-w-0 pt-1.5 flex justify-between space-x-4">
                    <div>
                      <p className={cn(
                        "text-xs font-bold",
                        step.status === 'completed' && "text-slate-800",
                        step.status === 'current' && "text-primary",
                        step.status === 'upcoming' && "text-slate-400",
                        step.status === 'failed' && "text-red-700"
                      )}>
                        {step.title}
                      </p>
                      <p className="text-[11px] text-slate-500 leading-normal mt-0.5">
                        {step.description}
                      </p>
                    </div>
                    {step.date && (
                      <div className="text-right text-[10px] whitespace-nowrap text-slate-400 font-bold uppercase mt-0.5">
                        {step.date}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}


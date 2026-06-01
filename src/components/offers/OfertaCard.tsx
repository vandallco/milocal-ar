'use client';

import React, { useState, useEffect } from 'react';
import { reserveDeal } from '@/app/actions/flash-deals';

interface Product {
  id: string;
  name: string;
  brand: string;
  suggestedRetailPrice: any;
  imageUrl?: string | null;
}

interface Wholesaler {
  storeName: string;
  whatsappNumber: string;
  city: string;
  avgRating: number;
}

interface FlashDeal {
  id: string;
  wholesalerId: string;
  productId: string;
  promoPrice: any; // Decimal de Prisma
  stockLimit: number;
  startsAt: string | Date;
  expiresAt: string | Date;
  isPremium: boolean;
  product: Product;
  wholesaler: Wholesaler;
}

interface OfertaCardProps {
  deal: FlashDeal;
  initialStock?: number; // Para la barra de progreso
  onReserved?: (dealId: string, orderId: string, newStock: number) => void;
}

export default function OfertaCard({ deal, initialStock = 150, onReserved }: OfertaCardProps) {
  const { product, wholesaler, promoPrice, stockLimit, expiresAt, isPremium } = deal;
  const price = Number(promoPrice);
  const suggestedPrice = Number(product.suggestedRetailPrice || price * 1.35);
  const discountPct = Math.round(((suggestedPrice - price) / suggestedPrice) * 100);

  // Estado del temporizador
  const [timeLeft, setTimeLeft] = useState<{ hours: number; minutes: number; seconds: number; isExpired: boolean }>({
    hours: 0,
    minutes: 0,
    seconds: 0,
    isExpired: false,
  });

  // Estado de carga para la reserva
  const [isReserving, setIsReserving] = useState(false);
  const [reserveQty, setReserveQty] = useState(1);
  const [message, setMessage] = useState<{ text: string; type: 'success' | 'error' | null }>({ text: '', type: null });

  useEffect(() => {
    const calculateTimeLeft = () => {
      const difference = +new Date(expiresAt) - +new Date();
      if (difference <= 0) {
        return { hours: 0, minutes: 0, seconds: 0, isExpired: true };
      }

      return {
        hours: Math.floor(difference / (1000 * 60 * 60)),
        minutes: Math.floor((difference / 1000 / 60) % 60),
        seconds: Math.floor((difference / 1000) % 60),
        isExpired: false,
      };
    };

    setTimeLeft(calculateTimeLeft());

    const timer = setInterval(() => {
      setTimeLeft(calculateTimeLeft());
    }, 1000);

    return () => clearInterval(timer);
  }, [expiresAt]);

  const handleReserve = async () => {
    if (timeLeft.isExpired) {
      setMessage({ text: 'Esta oferta ha finalizado.', type: 'error' });
      return;
    }

    if (stockLimit <= 0) {
      setMessage({ text: 'Esta oferta se encuentra agotada.', type: 'error' });
      return;
    }

    setIsReserving(true);
    setMessage({ text: '', type: null });

    try {
      const res = await reserveDeal(deal.id, reserveQty);
      if (res.success && res.orderId) {
        setMessage({ text: '¡Reserva exitosa! Redirigiendo a tu pedido...', type: 'success' });
        if (onReserved) {
          onReserved(deal.id, res.orderId, res.updatedStock ?? (stockLimit - reserveQty));
        }
        // Redirección suave al panel de pedidos del minorista
        setTimeout(() => {
          window.location.href = `/minorista/pedidos?tab=reservas`;
        }, 1500);
      } else {
        setMessage({ text: res.error || 'Ocurrió un error al reservar.', type: 'error' });
      }
    } catch (err: any) {
      setMessage({ text: err.message || 'Error en la conexión.', type: 'error' });
    } finally {
      setIsReserving(false);
    }
  };

  const isCriticalStock = stockLimit < 20;
  const totalHoursLeft = timeLeft.hours;
  const isUrgentTime = totalHoursLeft < 2 && !timeLeft.isExpired;

  // Cálculo del porcentaje de stock de la barra
  const stockPercentage = Math.min(100, Math.max(0, (stockLimit / initialStock) * 100));

  return (
    <div
      className={`group relative overflow-hidden rounded-3xl transition-all duration-500 hover:-translate-y-2 hover:shadow-2xl ${
        isPremium
          ? 'bg-gradient-to-br from-[#00275B] via-[#00377B] to-[#0A479F] border-2 border-amber-400/50 shadow-amber-500/10'
          : 'bg-white border border-slate-100 shadow-xl'
      }`}
    >
      {/* Badges de Estado */}
      <div className="absolute top-4 left-4 z-10 flex flex-col gap-2">
        {isPremium && (
          <span className="inline-flex items-center gap-1 bg-gradient-to-r from-amber-400 via-yellow-500 to-amber-600 text-[#00275B] text-[9px] font-black uppercase tracking-wider px-3 py-1.5 rounded-full shadow-lg shadow-amber-500/20 border border-yellow-300">
            ⭐ PREMIUM SLOT
          </span>
        )}
        {isCriticalStock && stockLimit > 0 && (
          <span className="inline-flex items-center gap-1 bg-rose-500 text-white text-[9px] font-black uppercase tracking-wider px-3 py-1.5 rounded-full shadow-lg shadow-rose-500/25 animate-pulse">
            �Y"� ¡�sltimas unidades!
          </span>
        )}
        {isUrgentTime && (
          <span className="inline-flex items-center gap-1 bg-orange-500 text-white text-[9px] font-black uppercase tracking-wider px-3 py-1.5 rounded-full shadow-lg shadow-orange-500/25 animate-pulse">
            ⏳ ¡Se acaba!
          </span>
        )}
        {timeLeft.isExpired && (
          <span className="inline-flex items-center gap-1 bg-slate-600 text-white text-[9px] font-black uppercase tracking-wider px-3 py-1.5 rounded-full shadow-lg">
            ⏹️ Finalizado
          </span>
        )}
        {stockLimit <= 0 && (
          <span className="inline-flex items-center gap-1 bg-rose-600 text-white text-[9px] font-black uppercase tracking-wider px-3 py-1.5 rounded-full shadow-lg">
            �Ys� Agotado
          </span>
        )}
      </div>

      {/* Badge de Descuento */}
      {discountPct > 0 && (
        <div className="absolute top-4 right-4 z-10">
          <div className="bg-gradient-to-br from-red-500 to-rose-600 text-white font-black text-xs px-3 py-2 rounded-2xl shadow-xl flex items-center justify-center border border-red-400">
            -{discountPct}% OFF
          </div>
        </div>
      )}

      {/* Área de Imagen 16:10 */}
      <div className="relative w-full aspect-[16/10] bg-slate-50 overflow-hidden flex items-center justify-center border-b border-slate-100 flex-shrink-0">
        {product.imageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img 
            src={product.imageUrl} 
            alt={product.name} 
            className="max-h-full max-w-full object-contain p-4 group-hover:scale-105 transition-transform duration-300"
          />
        ) : (
          <div className="flex flex-col items-center justify-center gap-1 text-slate-350">
            <span className="text-3xl">�Y"�</span>
            <span className="text-[9px] font-black uppercase tracking-wider text-slate-400">Sin Foto</span>
          </div>
        )}
      </div>

      {/* Contenido Visual Superior */}
      <div className={`p-6 pt-4 flex flex-col ${isPremium ? 'text-white' : 'text-slate-800'}`}>
        <p className={`text-[10px] font-black uppercase tracking-widest ${isPremium ? 'text-[#7CB9E8]' : 'text-slate-400'}`}>
          {product.brand}
        </p>
        <h3 className="text-lg font-black tracking-tight italic uppercase mt-1 leading-snug group-hover:text-[#7CB9E8] transition-colors">
          {product.name}
        </h3>
        
        {/* Distribuidor Info */}
        <div className="flex items-center gap-2 mt-3">
          <span className={`text-[10px] font-bold ${isPremium ? 'text-white/60' : 'text-slate-500'}`}>
            Mayorista: <span className="font-extrabold underline">{wholesaler.storeName}</span>
          </span>
          <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${
            isPremium ? 'bg-white/10 text-[#7CB9E8]' : 'bg-slate-100 text-slate-600'
          }`}>
            �Y"� {wholesaler.city}
          </span>
        </div>

        {/* Sección de Precios */}
        <div className="mt-6 flex items-baseline gap-3">
          <span className="text-3xl font-black tracking-tighter italic">
            ${price.toLocaleString('es-AR')}
          </span>
          {suggestedPrice > price && (
            <span className={`text-xs line-through font-bold ${isPremium ? 'text-white/40' : 'text-slate-400'}`}>
              ${suggestedPrice.toLocaleString('es-AR')}
            </span>
          )}
        </div>
      </div>

      {/* Separador e Indicadores en Tiempo Real */}
      <div className={`px-6 py-4 border-t ${isPremium ? 'border-white/10 bg-white/[0.02]' : 'border-slate-100 bg-slate-50/50'}`}>
        
        {/* Temporizador */}
        <div className="flex items-center justify-between mb-4">
          <span className={`text-[10px] font-black uppercase tracking-wider ${isPremium ? 'text-white/40' : 'text-slate-400'}`}>
            Vence en:
          </span>
          {timeLeft.isExpired ? (
            <span className="text-xs font-black text-rose-500 uppercase tracking-widest">Oferta Terminada</span>
          ) : (
            <div className={`flex items-center gap-1 text-sm font-extrabold ${isUrgentTime ? 'text-red-500 animate-pulse' : isPremium ? 'text-[#7CB9E8]' : 'text-slate-800'}`}>
              <span>{String(timeLeft.hours).padStart(2, '0')}h</span>
              <span>:</span>
              <span>{String(timeLeft.minutes).padStart(2, '0')}m</span>
              <span>:</span>
              <span>{String(timeLeft.seconds).padStart(2, '0')}s</span>
            </div>
          )}
        </div>

        {/* Barra de Progreso de Stock */}
        <div className="space-y-1.5">
          <div className="flex justify-between items-center text-[10px] font-bold">
            <span className={isPremium ? 'text-white/60' : 'text-slate-500'}>Stock disponible:</span>
            <span className={isCriticalStock ? 'text-rose-500 font-extrabold' : isPremium ? 'text-white' : 'text-slate-800'}>
              {stockLimit} unidades
            </span>
          </div>
          <div className={`w-full h-2 rounded-full overflow-hidden ${isPremium ? 'bg-white/10' : 'bg-slate-200'}`}>
            <div
              className={`h-full rounded-full transition-all duration-1000 ${
                isCriticalStock
                  ? 'bg-gradient-to-r from-rose-500 to-red-600'
                  : 'bg-gradient-to-r from-[#7CB9E8] to-[#0A479F]'
              }`}
              style={{ width: `${stockPercentage}%` }}
            />
          </div>
        </div>
      </div>

      {/* Acción y Control de Reserva */}
      <div className="p-6 pt-4">
        {stockLimit > 0 && !timeLeft.isExpired ? (
          <div className="flex flex-col gap-3">
            {/* Input de cantidad a reservar */}
            <div className="flex items-center justify-between gap-3">
              <span className={`text-[10px] font-black uppercase tracking-wider ${isPremium ? 'text-white/40' : 'text-slate-400'}`}>
                Cantidad:
              </span>
              <div className="flex items-center border border-slate-200 rounded-xl overflow-hidden bg-white">
                <button
                  type="button"
                  onClick={() => setReserveQty(Math.max(1, reserveQty - 1))}
                  className="px-4 py-2.5 min-h-[44px] min-w-[44px] flex items-center justify-center text-slate-500 hover:bg-slate-100 font-black select-none"
                >
                  -
                </button>
                <span className="px-4 text-xs font-bold text-slate-800">{reserveQty}</span>
                <button
                  type="button"
                  onClick={() => setReserveQty(Math.min(stockLimit, reserveQty + 1))}
                  className="px-4 py-2.5 min-h-[44px] min-w-[44px] flex items-center justify-center text-slate-500 hover:bg-slate-100 font-black select-none"
                >
                  +
                </button>
              </div>
            </div>

            {/* Botón de Reserva Atómica */}
            <button
              onClick={handleReserve}
              disabled={isReserving}
              className={`w-full py-4 rounded-2xl font-black text-[10px] uppercase tracking-widest transition-all duration-300 transform active:scale-95 flex items-center justify-center gap-2 ${
                isPremium
                  ? 'bg-gradient-to-r from-amber-400 via-yellow-500 to-amber-500 text-[#00275B] hover:shadow-lg hover:shadow-amber-400/25 hover:brightness-110'
                  : 'bg-[#00275B] text-white hover:bg-[#00377B] hover:shadow-lg'
              }`}
            >
              {isReserving ? (
                <>
                  <div className="w-4 h-4 rounded-full border-2 border-current border-t-transparent animate-spin" />
                  Reservando...
                </>
              ) : (
                'Reservar Oferta Flash'
              )}
            </button>
          </div>
        ) : (
          <button
            disabled
            className="w-full py-4 bg-slate-100 text-slate-400 rounded-2xl font-black text-[10px] uppercase tracking-widest cursor-not-allowed"
          >
            No Disponible
          </button>
        )}

        {/* Mensaje de feedback */}
        {message.text && (
          <div
            className={`mt-4 p-3 rounded-2xl text-[10px] font-bold text-center border ${
              message.type === 'success'
                ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                : 'bg-rose-500/10 text-rose-400 border-rose-500/20'
            }`}
          >
            {message.text}
          </div>
        )}
      </div>
    </div>
  );
}


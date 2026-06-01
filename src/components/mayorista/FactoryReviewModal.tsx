"use client";

import React, { useState } from 'react';
const Star = ({ className }: { className?: string }) => <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>;
const X = ({ className }: { className?: string }) => <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>;
const Check = ({ className }: { className?: string }) => <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><polyline points="20 6 9 17 4 12"/></svg>;
const Loader2 = ({ className }: { className?: string }) => <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><path d="M21 12a9 9 0 1 1-6.219-8.56"/></svg>;
import { createFactoryReview } from '@/app/actions/factory-orders';

interface FactoryReviewModalProps {
  factoryOrderId: string;
  reviewedName: string;
  isOpen: boolean;
  onClose: () => void;
  onSubmitted: () => void;
}

export default function FactoryReviewModal({
  factoryOrderId,
  reviewedName,
  isOpen,
  onClose,
  onSubmitted
}: FactoryReviewModalProps) {
  const [rating, setRating] = useState(0);
  const [hoverRating, setHoverRating] = useState(0); // B13: Hover preview
  const [comment, setComment] = useState('');
  const [deliveryOnTime, setDeliveryOnTime] = useState(true);
  const [conditionOk, setConditionOk] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = async () => {
    if (rating === 0) {
      setError("Por favor, selecciona una puntuación.");
      return;
    }

    setIsSubmitting(true);
    setError(null);

    try {
      const result = await createFactoryReview({
        factoryOrderId,
        rating,
        comment,
        deliveryOnTime,
        conditionOk
      });

      if (result.success) {
        onSubmitted();
        onClose();
      } else {
        setError(result.error || "Error al enviar la reseña");
      }
    } catch (err) {
      setError("Ocurrió un error inesperado.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const getRatingText = (r: number) => {
    switch (r) {
      case 1: return "Malo �Y~z";
      case 2: return "Regular �Y~�";
      case 3: return "Bueno �YT,";
      case 4: return "Muy bueno �Y~S";
      case 5: return "Excelente �Y��";
      default: return "Sugerencia: " + (hoverRating > 0 ? getRatingTextOnly(hoverRating) : "Selecciona una opción");
    }
  };

  const getRatingTextOnly = (r: number) => {
    switch (r) {
      case 1: return "Malo";
      case 2: return "Regular";
      case 3: return "Bueno";
      case 4: return "Muy bueno";
      case 5: return "Excelente";
      default: return "";
    }
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 antialiased">
      <div className="absolute inset-0 bg-slate-950/60 backdrop-blur-sm" onClick={onClose} />
      
      <div className="relative bg-white w-full max-w-md rounded-[3rem] shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200">
        
        {/* Header */}
        <div className="bg-gradient-to-br from-[#7CB9E8] to-[#00275B] p-8 text-white relative">
          <button onClick={onClose} className="absolute top-6 right-6 p-2 hover:bg-white/10 rounded-full transition-colors">
            <X className="w-5 h-5" />
          </button>
          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 bg-white/10 rounded-xl flex items-center justify-center">
              <Star className="w-5 h-5 text-[#7CB9E8]" />
            </div>
            <p className="text-[10px] font-black uppercase tracking-[0.3em] opacity-60">Reputación de Fábrica</p>
          </div>
          <h2 className="text-2xl font-black tracking-tight leading-tight uppercase italic">
            Calificar Pedido <span className="text-white/80">de Fábrica</span>
          </h2>
          <p className="text-white/70 text-sm font-bold mt-2">Valora tu experiencia con {reviewedName}</p>
        </div>

        {/* Content */}
        <div className="p-8 space-y-8">
          
          {/* Stars */}
          <div className="text-center space-y-4">
            <div className="flex justify-center gap-2">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  onClick={() => setRating(star)}
                  onMouseEnter={() => setHoverRating(star)}
                  onMouseLeave={() => setHoverRating(0)}
                  className={`w-12 h-12 rounded-2xl flex items-center justify-center transition-all ${
                    (hoverRating || rating) >= star ? 'bg-[#7CB9E8] text-white scale-110 shadow-lg shadow-[#7CB9E8]/20' : 'bg-slate-50 text-slate-300 hover:bg-slate-100'
                  }`}
                >
                  <Star className={`w-6 h-6 ${(hoverRating || rating) >= star ? 'fill-current' : ''}`} />
                </button>
              ))}
            </div>
            <p className="text-[10px] font-black uppercase tracking-widest text-[#7CB9E8]">
               {hoverRating > 0 ? getRatingText(hoverRating) : getRatingText(rating)}
            </p>
          </div>

          {/* Textarea */}
          <div className="space-y-2">
            <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-2">Comentarios (Opcional)</label>
            <textarea
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="¿Qué te pareció la calidad y el tiempo de respuesta?"
              className="w-full bg-slate-50 border-none rounded-[2rem] p-6 text-sm font-bold text-slate-700 placeholder:text-slate-300 focus:ring-4 focus:ring-[#7CB9E8]/10 min-h-[120px] transition-all resize-none"
              maxLength={500}
            />
          </div>

          {/* Toggles */}
          <div className="grid grid-cols-1 gap-3">
            <button
              onClick={() => setDeliveryOnTime(!deliveryOnTime)}
              className={`flex items-center justify-between p-4 rounded-2xl border-2 transition-all ${
                deliveryOnTime ? 'border-[#7CB9E8] bg-[#F0F7FF]' : 'border-slate-100 bg-white'
              }`}
            >
              <span className={`text-[10px] font-black uppercase tracking-widest ${deliveryOnTime ? 'text-[#00275B]' : 'text-slate-400'}`}>Entrega en tiempo y forma</span>
              <div className={`w-6 h-6 rounded-lg flex items-center justify-center ${deliveryOnTime ? 'bg-[#7CB9E8] text-white' : 'bg-slate-100'}`}>
                {deliveryOnTime && <Check className="w-4 h-4" />}
              </div>
            </button>

            <button
              onClick={() => setConditionOk(!conditionOk)}
              className={`flex items-center justify-between p-4 rounded-2xl border-2 transition-all ${
                conditionOk ? 'border-[#7CB9E8] bg-[#F0F7FF]' : 'border-slate-100 bg-white'
              }`}
            >
              <span className={`text-[10px] font-black uppercase tracking-widest ${conditionOk ? 'text-[#00275B]' : 'text-slate-400'}`}>Productos en buen estado</span>
              <div className={`w-6 h-6 rounded-lg flex items-center justify-center ${conditionOk ? 'bg-[#7CB9E8] text-white' : 'bg-slate-100'}`}>
                {conditionOk && <Check className="w-4 h-4" />}
              </div>
            </button>
          </div>

          {error && (
            <div className="bg-rose-50 text-rose-600 p-4 rounded-2xl text-[10px] font-black uppercase tracking-widest text-center">
              �s�️ {error}
            </div>
          )}

          {/* Action */}
          <button
            onClick={handleSubmit}
            disabled={isSubmitting}
            className="w-full bg-[#00275B] hover:bg-[#7CB9E8] disabled:bg-slate-400 text-white font-black py-6 rounded-[2rem] text-[11px] uppercase tracking-[0.3em] transition-all transform active:scale-[0.98] shadow-xl shadow-slate-200 flex items-center justify-center gap-2 cursor-pointer"
          >
            {isSubmitting ? <Loader2 className="w-5 h-5 animate-spin" /> : "[ ENVIAR CALIFICACIÓN ]"}
          </button>


        </div>
      </div>
    </div>
  );
}


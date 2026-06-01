"use client";

import React, { useState } from 'react';
import { createReview } from '@/app/actions/reviews';

const Star = ({ className }: { className?: string }) => <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>;
const Send = ({ className }: { className?: string }) => <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg>;
const X = ({ className }: { className?: string }) => <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>;
const Truck = ({ className }: { className?: string }) => <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><rect width="16" height="12" x="2" y="6" rx="2"/><path d="M18 10h2l2 2v4"/><path d="M6 18h4"/><path d="M14 18h4"/><circle cx="6" cy="18" r="2"/><circle cx="18" cy="18" r="2"/></svg>;
const Package = ({ className }: { className?: string }) => <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><path d="m7.5 4.27 9 5.15"/><path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"/><path d="m3.3 7 8.7 5 8.7-5"/><path d="M12 22V12"/></svg>;
const Check = ({ className }: { className?: string }) => <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><polyline points="20 6 9 17 4 12"/></svg>;

interface ReviewModalProps {
  orderId: string;
  wholesalerName: string;
  isOpen: boolean;
  onClose: () => void;
  onSubmitted: () => void;
}

export default function ReviewModal({ orderId, wholesalerName, isOpen, onClose, onSubmitted }: ReviewModalProps) {
  const [rating, setRating] = useState(0);
  const [hoverRating, setHoverRating] = useState(0);
  const [comment, setComment] = useState('');
  const [deliveryOnTime, setDeliveryOnTime] = useState(true);
  const [conditionOk, setConditionOk] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (rating === 0) { setError('Seleccioná una calificación'); return; }

    setIsSubmitting(true);
    setError('');

    const result = await createReview({
      orderId,
      rating,
      comment: comment.trim() || undefined,
      deliveryOnTime,
      conditionOk,
    });

    if (result.success) {
      onSubmitted();
      onClose();
    } else {
      setError(result.error || 'Error al enviar la calificación.');
    }
    setIsSubmitting(false);
  };

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-white rounded-[2rem] w-full max-w-md shadow-2xl overflow-hidden animate-in zoom-in-95 fade-in duration-300">
        {/* Header */}
        <div className="bg-gradient-to-r from-slate-900 to-slate-800 p-6 text-white">
          <button onClick={onClose} className="absolute top-4 right-4 w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center transition-colors cursor-pointer">
            <X className="w-4 h-4" />
          </button>
          <h2 className="text-lg font-black tracking-tight">Calificar Pedido</h2>
          <p className="text-slate-300 text-xs font-bold mt-1">Tu opinión sobre {wholesalerName}</p>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          {error && (
            <div className="bg-rose-50 border border-rose-200 text-rose-600 text-xs font-bold p-3 rounded-xl">{error}</div>
          )}

          {/* Star Rating */}
          <div className="text-center">
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3">Tu calificación</p>
            <div className="flex justify-center gap-2">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setRating(star)}
                  onMouseEnter={() => setHoverRating(star)}
                  onMouseLeave={() => setHoverRating(0)}
                  className="transition-all active:scale-90 cursor-pointer"
                >
                  <Star
                    className={`w-10 h-10 transition-colors ${
                      star <= (hoverRating || rating)
                        ? 'text-amber-400 fill-amber-400 drop-shadow-[0_0_8px_rgba(251,191,36,0.4)]'
                        : 'text-slate-200'
                    }`}
                  />
                </button>
              ))}
            </div>
            {rating > 0 && (
              <p className="text-xs font-bold text-slate-500 mt-2">
                {rating === 1 && 'Malo'}
                {rating === 2 && 'Regular'}
                {rating === 3 && 'Bueno'}
                {rating === 4 && 'Muy bueno'}
                {rating === 5 && 'Excelente'}
              </p>
            )}
          </div>

          {/* Checkboxes */}
          <div className="space-y-3">
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Detalle del servicio</p>
            <label className="flex items-center gap-3 p-3 bg-slate-50 rounded-xl border border-slate-100 cursor-pointer hover:border-emerald-300 transition-colors">
              <input
                type="checkbox"
                checked={deliveryOnTime}
                onChange={(e) => setDeliveryOnTime(e.target.checked)}
                className="w-5 h-5 rounded accent-emerald-500"
              />
              <Truck className="w-4 h-4 text-slate-400" />
              <span className="text-sm font-bold text-slate-700">Entrega en tiempo y forma</span>
            </label>
            <label className="flex items-center gap-3 p-3 bg-slate-50 rounded-xl border border-slate-100 cursor-pointer hover:border-emerald-300 transition-colors">
              <input
                type="checkbox"
                checked={conditionOk}
                onChange={(e) => setConditionOk(e.target.checked)}
                className="w-5 h-5 rounded accent-emerald-500"
              />
              <Package className="w-4 h-4 text-slate-400" />
              <span className="text-sm font-bold text-slate-700">Productos en buen estado</span>
            </label>
          </div>

          {/* Comment */}
          <div>
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Comentario (opcional)</p>
            <textarea
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Contá cómo fue tu experiencia..."
              maxLength={500}
              className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#7CB9E8]/30 focus:border-[#7CB9E8] resize-none h-24 transition-all"
            />
            <p className="text-[9px] text-slate-300 mt-1 text-right">{comment.length}/500</p>
          </div>

          {/* Submit */}
          <button
            type="submit"
            disabled={isSubmitting || rating === 0}
            className="w-full bg-slate-900 hover:bg-[#7CB9E8] disabled:bg-slate-300 text-white font-black py-4 rounded-2xl text-xs uppercase tracking-widest transition-all active:scale-[0.98] disabled:cursor-not-allowed shadow-xl flex items-center justify-center gap-2"
          >
            {isSubmitting ? 'Enviando...' : <><Check className="w-4 h-4" /> Enviar Calificación</>}
          </button>
        </form>
      </div>
    </div>
  );
}


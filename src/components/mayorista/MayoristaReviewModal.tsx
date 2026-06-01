"use client";

import React, { useState } from 'react';
const Star = ({ className }: { className?: string }) => <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>;
const X = ({ className }: { className?: string }) => <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>;
const Check = ({ className }: { className?: string }) => <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><polyline points="20 6 9 17 4 12"/></svg>;
import { createReview } from '@/app/actions/reviews';
import { LABEL_CLASS } from '@/lib/design-tokens';
import { useFocusTrap } from '@/hooks/use-focus-trap';
import { useEscapeKey } from '@/hooks/use-escape-key';

interface MayoristaReviewModalProps {
  orderId: string;
  retailerName: string;
  isOpen: boolean;
  onClose: () => void;
  onSubmitted: () => void;
}

export default function MayoristaReviewModal({ orderId, retailerName, isOpen, onClose, onSubmitted }: MayoristaReviewModalProps) {
  const [rating, setRating] = useState(0);
  const [hoverRating, setHoverRating] = useState(0);
  const [comment, setComment] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');

  const modalRef = useFocusTrap(isOpen);
  useEscapeKey(onClose, isOpen);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (rating === 0) { setError('Seleccioná una calificación'); return; }
    setIsSubmitting(true);
    setError('');
    const result = await createReview({ orderId, rating, comment: comment.trim() || undefined, deliveryOnTime: true, conditionOk: true });
    if (result.success) { onSubmitted(); onClose(); }
    else { setError(result.error || 'Error al enviar.'); }
    setIsSubmitting(false);
  };

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={onClose} />
      <div ref={modalRef} role="dialog" aria-modal="true" className="relative bg-white rounded-card w-full max-w-md shadow-2xl overflow-hidden animate-in zoom-in-95 fade-in duration-300">
        <div className="bg-[#00275B] p-6 text-white">
          <button onClick={onClose} className="absolute top-4 right-4 w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center transition-colors cursor-pointer" aria-label="Cerrar modal">
            <X className="w-4 h-4" />
          </button>
          <h2 className="text-lg font-black tracking-tight uppercase italic">Calificar Minorista</h2>
          <p className="text-[#7CB9E8] text-xs font-bold mt-1">Tu experiencia con {retailerName}</p>
        </div>
        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          {error && (
            <div className="bg-rose-50 border border-rose-200 text-rose-600 text-xs font-bold p-3 rounded-xl">{error}</div>
          )}
          <div className="text-center">
            <p className={`${LABEL_CLASS} text-slate-400 mb-3`}>Calificación del cliente</p>
            <div className="flex justify-center gap-2">
              {[1, 2, 3, 4, 5].map((star) => (
                <button key={star} type="button" onClick={() => setRating(star)} onMouseEnter={() => setHoverRating(star)} onMouseLeave={() => setHoverRating(0)} className="transition-all active:scale-90 cursor-pointer" aria-label={`Calificar con ${star} estrellas`}>
                  <Star className={`w-10 h-10 transition-colors ${star <= (hoverRating || rating) ? 'text-[#FF5C39] fill-[#FF5C39] drop-shadow-[0_0_8px_rgba(255,92,57,0.4)]' : 'text-slate-200'}`} />
                </button>
              ))}
            </div>
            {rating > 0 && (
              <p className="text-xs font-bold text-slate-500 mt-2">
                {rating === 1 && 'Malo �?" No recomiendo'}
                {rating === 2 && 'Regular �?" Con reservas'}
                {rating === 3 && 'Bueno �?" Cumplió lo esperado'}
                {rating === 4 && 'Muy bueno �?" Cliente confiable'}
                {rating === 5 && 'Excelente �?" Cliente top'}
              </p>
            )}
          </div>
          <div>
            <p className={`${LABEL_CLASS} text-slate-400 mb-2`}>Comentario (opcional)</p>
            <textarea value={comment} onChange={(e) => setComment(e.target.value)} placeholder="¿Cómo fue la experiencia con este minorista? Puntualidad, pago..." maxLength={500} className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#7CB9E8]/30 focus:border-[#7CB9E8]/40 resize-none h-24 transition-all" />
            <p className="text-[9px] text-slate-300 mt-1 text-right">{comment.length}/500</p>
          </div>
          <button type="submit" disabled={isSubmitting || rating === 0} className="w-full bg-[#00275B] hover:bg-[#7CB9E8] disabled:bg-slate-300 text-white font-black py-4 rounded-2xl text-xs uppercase tracking-widest transition-all active:scale-[0.98] disabled:cursor-not-allowed shadow-xl flex items-center justify-center gap-2">
            {isSubmitting ? 'Enviando...' : <><Check className="w-4 h-4" /> Calificar Cliente</>}
          </button>
        </form>

      </div>
    </div>
  );
}


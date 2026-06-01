'use client';

import { useState } from 'react';
const X = ({ className }: { className?: string }) => <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>;
const Check = ({ className }: { className?: string }) => <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><polyline points="20 6 9 17 4 12"/></svg>;
const Loader2 = ({ className }: { className?: string }) => <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={`${className} animate-spin`}><path d="M21 12a9 9 0 1 1-6.219-8.56"/></svg>;
const AlertCircle = ({ className }: { className?: string }) => <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>;
const Ticket = ({ className }: { className?: string }) => <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><path d="M2 9a3 3 0 0 1 0 6v2a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-2a3 3 0 0 1 0-6V7a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2Z"/><path d="M13 5v2"/><path d="M13 17v2"/><path d="M13 11v2"/></svg>;
import { validateCoupon } from '@/app/actions/coupons';
import { useCartStore } from '@/store/useCartStore';

export default function CouponInput() {
  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const { couponCode, couponInfo, setCoupon, clearCoupon, getTotalPrice } = useCartStore();

  const handleApply = async () => {
    if (!code.trim()) return;

    setLoading(true);
    setError('');

    try {
      const result = await validateCoupon(code);

      if (result.valid && result.coupon) {
        const subtotal = getTotalPrice();
        if (result.coupon.minOrderAmount && subtotal < result.coupon.minOrderAmount) {
          setError(`Pedido mínimo: $${result.coupon.minOrderAmount.toLocaleString('es-AR')}`);
          return;
        }

        setCoupon(result.coupon.code, result.coupon);
        setCode('');
      } else {
        setError(result.error || 'Cupón inválido');
      }
    } catch (e: any) {
      setError(e.message || 'Error al validar cupón');
    } finally {
      setLoading(false);
    }
  };

  const handleRemove = () => {
    clearCoupon();
    setError('');
  };

  // Si ya hay cupón aplicado, mostrar badge
  if (couponCode && couponInfo) {
    const discountLabel =
      couponInfo.type === 'PERCENTAGE'
        ? `${couponInfo.value}% OFF`
        : `$${couponInfo.value.toLocaleString('es-AR')} OFF`;

    return (
      <div className="flex items-center justify-between bg-emerald-50 border border-emerald-200 rounded-2xl px-4 py-3 shadow-sm shadow-emerald-500/5">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 bg-emerald-500 rounded-xl flex items-center justify-center">
            <Check className="w-4 h-4 text-white" />
          </div>
          <div>
            <span className="text-xs font-black text-emerald-700 uppercase tracking-widest block">
              {couponCode}
            </span>
            <span className="text-[10px] text-emerald-500 font-black uppercase tracking-tighter leading-none">{discountLabel}</span>
          </div>
        </div>
        <button
          onClick={handleRemove}
          className="w-8 h-8 flex items-center justify-center text-emerald-400 hover:text-red-500 transition-colors"
          aria-label="Quitar cupón"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    );
  }

  // Formulario de entrada
  return (
    <div className="space-y-2">
      <div className="flex items-center gap-2">
        <div className="flex-1 relative">
          <Ticket className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-300" />
          <input
            type="text"
            value={code}
            onChange={(e) => { setCode(e.target.value.toUpperCase()); setError(''); }}
            onKeyDown={(e) => e.key === 'Enter' && handleApply()}
            placeholder="CÓDIGO DE CUPÓN"
            className="w-full pl-10 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl text-xs font-black tracking-widest text-slate-900 placeholder:text-slate-300 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary/30 transition-all font-mono"
          />
        </div>
        <button
          onClick={handleApply}
          disabled={loading || !code.trim()}
          className="bg-primary text-white font-black py-3 px-6 rounded-2xl text-[9px] uppercase tracking-[0.2em] hover:bg-slate-800 transition-all disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-1.5 shadow-lg shadow-primary/10 active:scale-95"
          aria-label="Aplicar cupón"
        >
          {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />}
          Aplicar
        </button>
      </div>
      {error && (
        <div className="flex items-center gap-1.5 text-red-500 px-1">
          <AlertCircle className="w-3.5 h-3.5" />
          <span className="text-[10px] font-black uppercase tracking-tight">{error}</span>
        </div>
      )}
    </div>
  );
}


'use client';

import { useState } from 'react';
const X = ({ className }: { className?: string }) => <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>;
const Ticket = ({ className }: { className?: string }) => <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><path d="M2 9a3 3 0 0 1 0 6v2a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-2a3 3 0 0 1 0-6V7a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2Z"/><path d="M13 5v2"/><path d="M13 17v2"/><path d="M13 11v2"/></svg>;
const Calendar = ({ className }: { className?: string }) => <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><rect width="18" height="18" x="3" y="4" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>;
const Percent = ({ className }: { className?: string }) => <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><line x1="19" y1="5" x2="5" y2="19"/><circle cx="6.5" cy="6.5" r="2.5"/><circle cx="17.5" cy="17.5" r="2.5"/></svg>;
const DollarSign = ({ className }: { className?: string }) => <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><line x1="12" y1="1" x2="12" y2="23"/><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/></svg>;
const Truck = ({ className }: { className?: string }) => <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><path d="M14 18V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v11a1 1 0 0 0 1 1h2"/><path d="M15 18H9"/><path d="M19 18h2a1 1 0 0 0 1-1v-5l-4-4h-3v9z"/><circle cx="7" cy="18" r="2"/><circle cx="17" cy="18" r="2"/></svg>;
const Loader2 = ({ className }: { className?: string }) => <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={`${className} animate-spin`}><path d="M21 12a9 9 0 1 1-6.219-8.56"/></svg>;
import { createCoupon } from '@/app/actions/coupons';
import { useFocusTrap } from '@/hooks/use-focus-trap';
import { useEscapeKey } from '@/hooks/use-escape-key';

interface CouponModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export default function CouponModal({ isOpen, onClose, onSuccess }: CouponModalProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [form, setForm] = useState({
    code: '',
    description: '',
    type: 'PERCENTAGE' as 'PERCENTAGE' | 'FIXED_AMOUNT' | 'FREE_SHIPPING',
    value: '',
    minOrderAmount: '',
    maxDiscount: '',
    maxUsesTotal: '',
    maxUsesPerUser: '',
    hoursDuration: '168', // 7 días default
    targetRoles: ['MINORISTA'],
  });

  const modalRef = useFocusTrap(isOpen);
  useEscapeKey(onClose, isOpen);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const startsAt = new Date().toISOString();
      const expiresAt = new Date(Date.now() + parseInt(form.hoursDuration) * 3600000).toISOString();

      await createCoupon({
        code: form.code,
        description: form.description || undefined,
        type: form.type,
        value: parseFloat(form.value || '0'),
        minOrderAmount: form.minOrderAmount ? parseFloat(form.minOrderAmount) : undefined,
        maxDiscount: form.maxDiscount ? parseFloat(form.maxDiscount) : undefined,
        maxUsesTotal: form.maxUsesTotal ? parseInt(form.maxUsesTotal) : undefined,
        maxUsesPerUser: form.maxUsesPerUser ? parseInt(form.maxUsesPerUser) : undefined,
        startsAt,
        expiresAt,
        targetRoles: form.targetRoles,
      });

      onSuccess();
      onClose();
      // Reset form
      setForm({
        code: '', description: '', type: 'PERCENTAGE', value: '',
        minOrderAmount: '', maxDiscount: '', maxUsesTotal: '',
        maxUsesPerUser: '', hoursDuration: '168', targetRoles: ['MINORISTA'],
      });
    } catch (e: any) {
      setError(e.message || 'Error al crear cupón');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/40 backdrop-blur-md p-4 animate-in fade-in duration-300">
      <div ref={modalRef} role="dialog" aria-modal="true" className="relative w-full max-w-lg bg-white rounded-modal shadow-2xl border border-slate-100 overflow-hidden animate-in zoom-in-95 duration-200 max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="bg-primary p-6 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 bg-white/10 rounded-2xl flex items-center justify-center">
              <Ticket className="w-6 h-6 text-white" />
            </div>
            <div>
              <h2 className="text-sm font-black text-white uppercase tracking-[0.2em]">Crear Cupón</h2>
              <p className="text-[10px] text-[#7CB9E8] font-black uppercase tracking-widest mt-0.5">Generá incentivos de compra</p>
            </div>
          </div>
          <button onClick={onClose} className="w-10 h-10 flex items-center justify-center text-white/50 hover:text-white transition-colors" aria-label="Cerrar">
            <X className="w-6 h-6" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-8 space-y-6 overflow-y-auto">
          {/* Code */}
          <div className="space-y-1.5">
            <label className="text-[10px] font-black uppercase tracking-widest text-slate-500 ml-1">Código Promocional</label>
            <input
              type="text"
              value={form.code}
              onChange={(e) => setForm(f => ({ ...f, code: e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '') }))}
              placeholder="EJ: VERANO2025"
              className="w-full px-5 py-4 bg-slate-50 border border-slate-200 rounded-2xl text-sm font-black tracking-[0.2em] text-slate-900 placeholder:text-slate-300 focus:outline-none focus:ring-4 focus:ring-primary/5 focus:border-primary/30 transition-all font-mono"
              required
            />
          </div>

          {/* Description */}
          <div className="space-y-1.5">
            <label className="text-[10px] font-black uppercase tracking-widest text-slate-500 ml-1">Descripción Interna</label>
            <input
              type="text"
              value={form.description}
              onChange={(e) => setForm(f => ({ ...f, description: e.target.value }))}
              placeholder="Descuento especial por apertura"
              className="w-full px-5 py-4 bg-slate-50 border border-slate-200 rounded-2xl text-sm font-bold text-slate-700 placeholder:text-slate-300 focus:outline-none focus:ring-4 focus:ring-primary/5 focus:border-primary/30 transition-all uppercase tracking-tight"
            />
          </div>

          {/* Type selector */}
          <div className="space-y-2.5">
            <label className="text-[10px] font-black uppercase tracking-widest text-slate-500 ml-1">Tipo de Descuento</label>
            <div className="grid grid-cols-3 gap-3">
              {[
                { type: 'PERCENTAGE', icon: Percent, label: 'Porcentaje' },
                { type: 'FIXED_AMOUNT', icon: DollarSign, label: 'Monto Fijo' },
                { type: 'FREE_SHIPPING', icon: Truck, label: 'Envío Gratis' },
              ].map(({ type, icon: Icon, label }) => (
                <button
                  key={type}
                  type="button"
                  onClick={() => setForm(f => ({ ...f, type: type as any }))}
                  className={`py-4 rounded-2xl flex flex-col items-center gap-2 transition-all border-2 ${
                    form.type === type
                      ? 'bg-primary border-primary text-white shadow-lg shadow-primary/20 scale-[1.02]'
                      : 'bg-slate-50 border-transparent text-slate-400 hover:border-slate-200'
                  }`}
                >
                  <Icon className="w-5 h-5" />
                  <span className="text-[8px] font-black uppercase tracking-widest leading-none text-center">{label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Value */}
          {form.type !== 'FREE_SHIPPING' && (
            <div className="space-y-1.5">
              <label className="text-[10px] font-black uppercase tracking-widest text-slate-500 ml-1">
                {form.type === 'PERCENTAGE' ? 'Valor del Descuento (%)' : 'Monto del Descuento ($)'}
              </label>
              <div className="relative">
                <div className="absolute left-5 top-1/2 -translate-y-1/2">
                   {form.type === 'PERCENTAGE' ? <Percent className="w-4 h-4 text-slate-400" /> : <DollarSign className="w-4 h-4 text-slate-400" />}
                </div>
                <input
                  type="number"
                  value={form.value}
                  onChange={(e) => setForm(f => ({ ...f, value: e.target.value }))}
                  placeholder={form.type === 'PERCENTAGE' ? '15' : '5000'}
                  min="0"
                  max={form.type === 'PERCENTAGE' ? '100' : undefined}
                  className="w-full pl-12 pr-5 py-4 bg-slate-50 border border-slate-200 rounded-2xl text-lg font-black text-slate-900 focus:outline-none focus:ring-4 focus:ring-primary/5 focus:border-primary/30 transition-all"
                  required
                />
              </div>
            </div>
          )}

          {/* Conditions Grid */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-[10px] font-black uppercase tracking-widest text-slate-500 ml-1">Pedido Mínimo ($)</label>
              <input
                type="number"
                value={form.minOrderAmount}
                onChange={(e) => setForm(f => ({ ...f, minOrderAmount: e.target.value }))}
                placeholder="Sin mínimo"
                className="w-full px-5 py-4 bg-slate-50 border border-slate-200 rounded-2xl text-sm font-black text-slate-700 focus:outline-none focus:ring-4 focus:ring-primary/5 focus:border-primary/30"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-[10px] font-black uppercase tracking-widest text-slate-500 ml-1">Tope Descuento ($)</label>
              <input
                type="number"
                value={form.maxDiscount}
                onChange={(e) => setForm(f => ({ ...f, maxDiscount: e.target.value }))}
                placeholder="Sin tope"
                className="w-full px-5 py-4 bg-slate-50 border border-slate-200 rounded-2xl text-sm font-black text-slate-700 focus:outline-none focus:ring-4 focus:ring-primary/5 focus:border-primary/30"
              />
            </div>
          </div>

          {/* Usage Limits Grid */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-[10px] font-black uppercase tracking-widest text-slate-500 ml-1">Usos Totales</label>
              <input
                type="number"
                value={form.maxUsesTotal}
                onChange={(e) => setForm(f => ({ ...f, maxUsesTotal: e.target.value }))}
                placeholder="Ilimitado"
                className="w-full px-5 py-4 bg-slate-50 border border-slate-200 rounded-2xl text-sm font-black text-slate-700 focus:outline-none focus:ring-4 focus:ring-primary/5 focus:border-primary/30"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-[10px] font-black uppercase tracking-widest text-slate-500 ml-1">Usos por Usuario</label>
              <input
                type="number"
                value={form.maxUsesPerUser}
                onChange={(e) => setForm(f => ({ ...f, maxUsesPerUser: e.target.value }))}
                placeholder="Ilimitado"
                className="w-full px-5 py-4 bg-slate-50 border border-slate-200 rounded-2xl text-sm font-black text-slate-700 focus:outline-none focus:ring-4 focus:ring-primary/5 focus:border-primary/30"
              />
            </div>
          </div>

          {/* Duration Selector */}
          <div className="space-y-2">
            <label className="text-[10px] font-black uppercase tracking-widest text-slate-500 ml-1 flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5" />
              Período de Validez
            </label>
            <div className="grid grid-cols-2 gap-3">
              {[
                { val: '24', label: '24 Horas' },
                { val: '72', label: '3 Días' },
                { val: '168', label: '1 Semana' },
                { val: '720', label: '1 Mes' },
              ].map(({ val, label }) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => setForm(f => ({ ...f, hoursDuration: val }))}
                  className={`py-3 rounded-xl text-[9px] font-black uppercase tracking-widest transition-all border ${
                    form.hoursDuration === val
                      ? 'bg-slate-900 border-slate-900 text-white'
                      : 'bg-white border-slate-200 text-slate-400 hover:border-slate-900 hover:text-slate-900'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {/* Error Message */}
          {error && (
            <div className="bg-red-50 border-l-4 border-red-500 p-4 rounded-r-2xl animate-in shake duration-300">
              <div className="flex items-center gap-2">
                <X className="w-4 h-4 text-red-500" />
                <p className="text-[10px] font-black text-red-600 uppercase tracking-tight">{error}</p>
              </div>
            </div>
          )}

          {/* Submit Action */}
          <button
            type="submit"
            disabled={loading}
            className="w-full bg-slate-900 text-white font-black py-5 rounded-2xl text-[10px] uppercase tracking-[0.3em] hover:bg-black transition-all disabled:opacity-40 flex items-center justify-center gap-3 shadow-2xl shadow-slate-900/20 active:scale-95 group"
          >
            {loading ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : (
              <>
                <Ticket className="w-5 h-5 transition-transform group-hover:rotate-12" />
                Emitir Cupón Ahora
              </>
            )}
          </button>
        </form>
      </div>
    </div>
  );
}


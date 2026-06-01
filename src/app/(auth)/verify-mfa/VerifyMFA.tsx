'use client';

import { useState } from 'react';
import { verifyMFACodeAction } from '@/app/actions/mfa';
import { useSession, signOut } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { ShieldCheck, ShieldAlert, Key, LogOut } from 'lucide-react';

interface VerifyMFAProps {
  userName: string;
  role: 'MAYORISTA' | 'ADMIN';
}

export default function VerifyMFA({ userName, role }: VerifyMFAProps) {
  const { update } = useSession();
  const router = useRouter();
  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [useRecovery, setUseRecovery] = useState(false);

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!code) {
      toast.error('Por favor, ingresá el código.');
      return;
    }

    setLoading(true);
    setError('');
    try {
      const res = await verifyMFACodeAction(code);
      if (res.success) {
        toast.success('¡Doble factor verificado con éxito!');
        // Actualizar sesión NextAuth
        await update({ mfaVerified: true });
        
        // Redirigir según el rol
        if (role === 'ADMIN') {
          router.push('/admin');
        } else if (role === 'MAYORISTA') {
          router.push('/mayorista');
        } else {
          router.push('/');
        }
        router.refresh();
      }
    } catch (e: any) {
      setError(e.message || 'Código de seguridad incorrecto.');
      toast.error(e.message || 'Error de verificación.');
    } finally {
      setLoading(false);
    }
  };

  const handleSignOut = () => {
    signOut({ callbackUrl: '/login' });
  };

  return (
    <div className="min-h-screen bg-slate-950 text-white flex items-center justify-center p-6 selection:bg-[#7CB9E8]/30 overflow-hidden relative">
      {/* Decorative Orbs */}
      <div className="absolute inset-0 z-0">
        <div className="absolute top-[-10%] left-[-10%] w-[50%] h-[50%] bg-[#00275B] rounded-full blur-[120px] opacity-40"></div>
        <div className="absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] bg-[#00275B] rounded-full blur-[120px] opacity-20"></div>
      </div>

      <div className="glass-dark w-full max-w-xl rounded-[3.5rem] p-12 sm:p-16 shadow-2xl relative z-10 border border-white/5 animate-in fade-in zoom-in-95 duration-500">
        
        {/* Header Icon */}
        <div className="text-center mb-10">
          <div className="inline-flex items-center justify-center w-20 h-20 bg-gradient-to-tr from-[#7CB9E8] to-[#00275B] text-white rounded-[2.2rem] mb-6 shadow-2xl shadow-[#7CB9E8]/15 animate-pulse">
            <ShieldCheck className="w-10 h-10 text-[#7CB9E8]" />
          </div>
          <h1 className="text-3xl font-black text-white tracking-tighter mb-2 italic">Verificación <span className="text-[#7CB9E8]">2FA</span></h1>
          <p className="text-slate-400 text-xs font-semibold leading-relaxed max-w-sm mx-auto">
            Esta cuenta está protegida perimetralmente. Ingresá el código de verificación generado por tu aplicación móvil.
          </p>
        </div>

        {/* Form */}
        <form onSubmit={handleVerify} className="space-y-6">
          
          {error && (
            <div className="bg-rose-500/10 border border-rose-500/20 text-rose-300 text-xs p-4 rounded-2xl text-center font-black uppercase tracking-widest flex items-center justify-center gap-2">
              <ShieldAlert className="w-4 h-4" /> {error}
            </div>
          )}

          <div className="space-y-2">
            <label className="block text-[10px] font-black text-[#7CB9E8]/60 uppercase tracking-[0.3em] ml-2 text-center">
              {useRecovery ? 'Código de Recuperación (Backup)' : 'Código de Seguridad (6 dígitos)'}
            </label>
            <input 
              type="text" 
              placeholder={useRecovery ? "XXXX-XXXX" : "000 000"}
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              className="w-full bg-white/5 border border-white/10 text-white rounded-2xl px-6 py-5 focus:outline-none focus:ring-2 focus:ring-[#7CB9E8] font-bold text-center placeholder:text-slate-700 transition-all text-lg tracking-[0.25em]"
              required
              disabled={loading}
              autoFocus
            />
          </div>

          <button 
            type="submit" 
            disabled={loading}
            className="w-full bg-[#7CB9E8] hover:bg-white text-[#00275B] font-black text-xs py-5 rounded-2xl transition-all disabled:opacity-50 mt-8 shadow-2xl shadow-[#7CB9E8]/20 uppercase tracking-[0.2em] active:scale-95 flex items-center justify-center gap-2"
          >
            {loading ? "Verificando..." : "[ CONFIRMAR CÓDIGO ]"}
          </button>
        </form>

        {/* Options */}
        <div className="flex flex-col gap-4 mt-8 pt-6 border-t border-white/5 text-center">
          <button
            onClick={() => {
              setUseRecovery(!useRecovery);
              setCode('');
              setError('');
            }}
            className="text-[10px] font-black text-[#7CB9E8] uppercase tracking-widest hover:text-white transition-colors"
          >
            {useRecovery ? 'Usar código TOTP normal' : '¿Perdiste tu dispositivo? Usá un código de recuperación'}
          </button>

          <button 
            onClick={handleSignOut}
            className="inline-flex items-center justify-center gap-2 text-[10px] font-black text-slate-500 uppercase tracking-widest hover:text-rose-400 transition-colors mt-2"
          >
            <LogOut className="w-4 h-4" /> Cancelar y salir
          </button>
        </div>

      </div>
      <p className="absolute bottom-8 text-[8px] font-black text-white/10 uppercase tracking-[0.5em] z-10">MiLocal.Ar SECURITY CONTROL �?� v3.1</p>
    </div>
  );
}


'use client';

import { useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { generateMFASecretAction, verifyAndEnableMFAAction, disableMFAAction } from '@/app/actions/mfa';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { ShieldCheck, ShieldAlert, Key, Clipboard, ChevronLeft, Printer, RefreshCw } from 'lucide-react';
import Link from 'next/link';

interface SetupMFAProps {
  userName: string;
  role: 'MAYORISTA' | 'ADMIN';
  initiallyEnabled: boolean;
}

export default function SetupMFA({ userName, role, initiallyEnabled }: SetupMFAProps) {
  const { data: session, update } = useSession();
  const router = useRouter();
  const [isEnabled, setIsEnabled] = useState(initiallyEnabled);
  const [step, setStep] = useState<1 | 2 | 3>(1); // 1: Intro, 2: Setup, 3: Recovery Codes
  const [loading, setLoading] = useState(false);
  const [secret, setSecret] = useState('');
  const [uri, setUri] = useState('');
  const [code, setCode] = useState('');
  const [recoveryCodes, setRecoveryCodes] = useState<string[]>([]);

  // Iniciar configuración (Paso 2)
  const handleStartSetup = async () => {
    setLoading(true);
    try {
      const res = await generateMFASecretAction();
      setSecret(res.secret);
      setUri(res.uri);
      setStep(2);
    } catch (e: any) {
      toast.error(e.message || 'Error al iniciar la configuración.');
    } finally {
      setLoading(false);
    }
  };

  // Verificar código y activar MFA (Paso 3)
  const handleVerifyAndEnable = async () => {
    if (!code || code.length !== 6) {
      toast.error('Ingresá un código válido de 6 dígitos.');
      return;
    }
    setLoading(true);
    try {
      const res = await verifyAndEnableMFAAction(code, secret);
      if (res.success) {
        setRecoveryCodes(res.recoveryCodes);
        setIsEnabled(true);
        // Actualizar sesión NextAuth client-side
        await update({ mfaEnabled: true, mfaVerified: true });
        toast.success('¡Doble factor de autenticación activado con éxito!');
        setStep(3);
      }
    } catch (e: any) {
      toast.error(e.message || 'Código incorrecto. Intentá nuevamente.');
    } finally {
      setLoading(false);
    }
  };

  // Desactivar 2FA
  const handleDisableMFA = async () => {
    const confirm = window.confirm('¿Estás seguro de que quieres desactivar el doble factor de autenticación? Esto reducirá la seguridad de tu cuenta.');
    if (!confirm) return;

    setLoading(true);
    try {
      const res = await disableMFAAction();
      if (res.success) {
        setIsEnabled(false);
        setStep(1);
        await update({ mfaEnabled: false, mfaVerified: true });
        toast.success('MFA desactivado correctamente.');
      }
    } catch (e: any) {
      toast.error(e.message || 'Error al desactivar MFA.');
    } finally {
      setLoading(false);
    }
  };

  // Copiar códigos de recuperación al portapapeles
  const handleCopyCodes = () => {
    navigator.clipboard.writeText(recoveryCodes.join('\n'));
    toast.success('Códigos copiados al portapapeles.');
  };

  // Imprimir códigos de recuperación
  const handlePrintCodes = () => {
    window.print();
  };

  return (
    <div className="min-h-screen bg-slate-950 text-white flex items-center justify-center p-6 selection:bg-[#7CB9E8]/30 overflow-hidden relative">
      {/* Decorative Orbs */}
      <div className="absolute inset-0 z-0">
        <div className="absolute top-[-10%] left-[-10%] w-[50%] h-[50%] bg-[#00275B] rounded-full blur-[120px] opacity-40"></div>
        <div className="absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] bg-[#00275B] rounded-full blur-[120px] opacity-20"></div>
      </div>

      <div className="glass-dark w-full max-w-2xl rounded-[3rem] p-10 sm:p-12 shadow-2xl relative z-10 border border-white/5 animate-in fade-in zoom-in-95 duration-500">
        
        {/* Header */}
        <div className="flex items-center justify-between mb-8 pb-6 border-b border-white/10">
          <div className="flex items-center gap-3">
            <Link href="/shared/profile" className="p-2 hover:bg-white/5 rounded-xl transition-all">
              <ChevronLeft className="w-5 h-5 text-slate-400" />
            </Link>
            <div>
              <h1 className="text-xl font-black uppercase tracking-wider">Verificación de 2 Pasos (MFA)</h1>
              <p className="text-xs text-slate-400">Protección perimetral para {userName}</p>
            </div>
          </div>
          <div className={[
            "px-3 py-1 rounded-full text-[9px] font-black uppercase tracking-widest border",
            isEnabled ? "bg-emerald-500/10 border-emerald-500/20 text-emerald-400" : "bg-rose-500/10 border-rose-500/20 text-rose-400"
          ].join(' ')}>
            {isEnabled ? "Activo" : "Inactivo"}
          </div>
        </div>

        {/* STEP 1: Intro / Enabled status */}
        {step === 1 && (
          <div className="space-y-6">
            <div className="flex justify-center py-6">
              {isEnabled ? (
                <div className="w-24 h-24 rounded-[2rem] bg-emerald-500/10 border-2 border-emerald-500/20 flex items-center justify-center shadow-xl shadow-emerald-500/5">
                  <ShieldCheck className="w-12 h-12 text-emerald-400" />
                </div>
              ) : (
                <div className="w-24 h-24 rounded-[2rem] bg-rose-500/10 border-2 border-rose-500/20 flex items-center justify-center shadow-xl shadow-rose-500/5 animate-pulse">
                  <ShieldAlert className="w-12 h-12 text-rose-400" />
                </div>
              )}
            </div>

            <div className="text-center space-y-2">
              <h2 className="text-lg font-bold">
                {isEnabled ? 'Tu cuenta está altamente protegida' : 'Doble factor desactivado'}
              </h2>
              <p className="text-sm text-slate-400 leading-relaxed max-w-md mx-auto">
                {isEnabled 
                  ? 'Cada vez que inicies sesión en un nuevo dispositivo, se solicitará un código de seguridad de 6 dígitos generado por tu celular.' 
                  : 'Recomendamos activar la verificación en dos pasos para evitar que atacantes accedan a tu inventario y datos financieros.'
                }
              </p>
            </div>

            <div className="pt-6 border-t border-white/5 flex gap-4">
              {isEnabled ? (
                <button
                  onClick={handleDisableMFA}
                  disabled={loading}
                  className="w-full py-4 bg-rose-500 hover:bg-rose-600 text-white font-black text-xs uppercase tracking-widest rounded-2xl transition-all disabled:opacity-50 active:scale-[0.98]"
                >
                  {loading ? 'Procesando...' : 'Desactivar 2FA'}
                </button>
              ) : (
                <button
                  onClick={handleStartSetup}
                  disabled={loading}
                  className="w-full py-5 bg-[#7CB9E8] hover:bg-white text-[#00275B] font-black text-xs uppercase tracking-widest rounded-2xl transition-all shadow-xl shadow-[#7CB9E8]/10 active:scale-[0.98]"
                >
                  {loading ? 'Generando secreto...' : 'Configurar Autenticación en 2 Pasos'}
                </button>
              )}
            </div>
          </div>
        )}

        {/* STEP 2: Setup Flow */}
        {step === 2 && (
          <div className="space-y-6">
            <div className="space-y-4">
              <div className="flex gap-4 items-start bg-white/5 border border-white/5 rounded-2xl p-4">
                <span className="w-6 h-6 rounded-full bg-[#00275B] text-[#7CB9E8] flex items-center justify-center text-xs font-black shrink-0 mt-0.5">1</span>
                <div>
                  <h3 className="text-sm font-bold">Escaneá el código QR</h3>
                  <p className="text-xs text-slate-400 mt-1">
                    Abrí tu aplicación de autenticación (Google Authenticator, Microsoft Authenticator o 1Password) y escaneá este código QR.
                  </p>
                </div>
              </div>

              {/* QR and Secret */}
              <div className="flex flex-col sm:flex-row items-center gap-6 justify-center py-4 bg-white/5 border border-white/5 rounded-[2rem] p-6">
                <div className="bg-white p-4 rounded-2xl shadow-xl shrink-0">
                  <QRCodeSVG value={uri} size={150} />
                </div>
                <div className="space-y-3 text-center sm:text-left min-w-0 w-full">
                  <span className="text-[10px] font-black text-[#7CB9E8] uppercase tracking-widest flex items-center gap-1.5 justify-center sm:justify-start">
                    <Key className="w-3.5 h-3.5" /> Clave Secreta Manual
                  </span>
                  <p className="text-xs text-slate-400">Si no podés escanear el QR, ingresá esta clave manualmente en tu app:</p>
                  <div className="flex items-center gap-2 bg-slate-900 border border-white/10 rounded-xl px-4 py-3 justify-between">
                    <code className="text-sm font-mono text-white select-all truncate">{secret}</code>
                    <button
                      onClick={() => {
                        navigator.clipboard.writeText(secret);
                        toast.success('Clave secreta copiada.');
                      }}
                      className="p-1.5 hover:bg-white/5 rounded-lg text-slate-400 hover:text-white transition-all shrink-0"
                    >
                      <Clipboard className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>

              <div className="flex gap-4 items-start bg-white/5 border border-white/5 rounded-2xl p-4">
                <span className="w-6 h-6 rounded-full bg-[#00275B] text-[#7CB9E8] flex items-center justify-center text-xs font-black shrink-0 mt-0.5">2</span>
                <div className="w-full space-y-3">
                  <h3 className="text-sm font-bold">Ingresá el código de verificación</h3>
                  <p className="text-xs text-slate-400 mt-1">Escribí los 6 dígitos que muestra tu aplicación para confirmar la correcta configuración.</p>
                  
                  <div className="flex gap-3">
                    <input
                      type="text"
                      maxLength={6}
                      placeholder="000000"
                      value={code}
                      onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
                      className="flex-1 bg-slate-900 border border-white/10 text-white text-center font-bold tracking-[0.5em] text-lg rounded-xl px-4 py-3.5 focus:outline-none focus:ring-2 focus:ring-[#7CB9E8]"
                    />
                    <button
                      onClick={handleVerifyAndEnable}
                      disabled={loading}
                      className="bg-[#7CB9E8] hover:bg-white text-[#00275B] font-black text-xs uppercase tracking-widest px-8 rounded-xl transition-all disabled:opacity-50 shrink-0"
                    >
                      {loading ? 'Verificando...' : 'Habilitar 2FA'}
                    </button>
                  </div>
                </div>
              </div>
            </div>

            <div className="pt-4 border-t border-white/5">
              <button
                onClick={() => setStep(1)}
                className="w-full py-4 border border-white/10 hover:bg-white/5 text-slate-300 font-bold text-xs uppercase tracking-widest rounded-xl transition-all active:scale-[0.98]"
              >
                Volver
              </button>
            </div>
          </div>
        )}

        {/* STEP 3: Recovery Codes Display */}
        {step === 3 && (
          <div className="space-y-6">
            <div className="bg-amber-500/10 border border-amber-500/20 rounded-2xl p-5 text-amber-300 space-y-2">
              <h3 className="text-sm font-black uppercase tracking-wider flex items-center gap-2">
                <ShieldAlert className="w-4 h-4" /> ¡Acción Requerida!
              </h3>
              <p className="text-xs leading-relaxed">
                Estos códigos son de un solo uso y sirven para saltar el doble factor si perdés tu celular. Guardalos en un administrador de contraseñas o imprimilos. <strong>No volverás a verlos.</strong>
              </p>
            </div>

            {/* Codes Grid */}
            <div className="grid grid-cols-2 gap-3 bg-slate-900 border border-white/5 rounded-2xl p-6 font-mono text-center text-sm font-semibold select-all">
              {recoveryCodes.map((code, idx) => (
                <div key={idx} className="bg-white/5 py-2.5 rounded-lg border border-white/5">
                  {code}
                </div>
              ))}
            </div>

            {/* Actions */}
            <div className="flex flex-col sm:flex-row gap-3 pt-6 border-t border-white/5">
              <button
                onClick={handleCopyCodes}
                className="flex-1 py-4 border border-white/10 hover:bg-white/5 text-white font-black text-xs uppercase tracking-widest rounded-xl transition-all flex items-center justify-center gap-2"
              >
                <Clipboard className="w-4 h-4" /> Copiar Códigos
              </button>
              <button
                onClick={handlePrintCodes}
                className="flex-1 py-4 border border-white/10 hover:bg-white/5 text-white font-black text-xs uppercase tracking-widest rounded-xl transition-all flex items-center justify-center gap-2"
              >
                <Printer className="w-4 h-4" /> Imprimir
              </button>
              <button
                onClick={() => router.push('/shared/profile')}
                className="flex-1 py-4 bg-emerald-500 hover:bg-emerald-600 text-white font-black text-xs uppercase tracking-widest rounded-xl transition-all flex items-center justify-center gap-2 shadow-xl shadow-emerald-500/10"
              >
                Finalizar
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}


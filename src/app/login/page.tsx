"use client";

import { useState, useEffect, Suspense } from "react";
import { signIn } from "next-auth/react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";


function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [whatsappNumber, setWhatsappNumber] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [oauthProvider, setOauthProvider] = useState<string | null>(null);

  useEffect(() => {
    const reason = searchParams.get("reason");
    if (reason === "session_expired") {
      setInfo("Tu sesión expiró por inactividad. Ingresá nuevamente para continuar.");
    } else if (reason === "role_required") {
      setInfo("No tenés acceso a esa sección. Ingresá con una cuenta autorizada.");
    }
  }, [searchParams]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError("");

    const res = await signIn("credentials", {
      whatsappNumber,
      password,
      redirect: false,
    });

    if (res?.error) {
      if (res.error === "CredentialsSignin") {
        setError("Número de WhatsApp o contraseña incorrectos. Si es tu primer acceso o estás en producción, verificá que los datos estén cargados.");
      } else {
        setError(res.error);
      }
      setIsLoading(false);
    } else {
      router.push("/");
      router.refresh();
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 flex items-center justify-center p-6 selection:bg-[#7CB9E8]/30 overflow-hidden relative">
      
      {/* Background Decorative Elements */}
      <div className="absolute inset-0 z-0">
         <div className="absolute top-[-10%] left-[-10%] w-[50%] h-[50%] bg-[#00275B] rounded-full blur-[120px] opacity-40"></div>
         <div className="absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] bg-[#00275B] rounded-full blur-[120px] opacity-20"></div>
         <div className="absolute inset-0 opacity-10" style={{ backgroundImage: `radial-gradient(circle at 2px 2px, white 1px, transparent 0)`, backgroundSize: '40px 40px' }}></div>
      </div>

      {/* Login Box */}
      <div className="glass-dark w-full max-w-xl rounded-[3.5rem] p-12 sm:p-16 shadow-2xl relative z-10 border border-white/5 animate-in fade-in zoom-in-95 duration-700">
        
        <div className="text-center mb-12">
          <div className="inline-flex items-center justify-center w-20 h-20 bg-gradient-to-tr from-[#7CB9E8] to-[#00275B] text-white font-black text-4xl rounded-[2rem] mb-6 shadow-2xl shadow-[#7CB9E8]/20 animate-float">
            M
          </div>
          <h1 className="text-4xl font-black text-white tracking-tighter mb-2 italic">MiLocal<span className="text-[#7CB9E8]">.Ar</span></h1>
          <p className="text-[#7CB9E8]/40 text-xs font-black uppercase tracking-[0.3em]">Centro de Operaciones</p>
        </div>

        {/* Botones de OAuth */}
        <div className="space-y-4 mb-10">
          <button
            onClick={() => { setOauthProvider('google'); signIn('google', { callbackUrl: '/' }); }}
            disabled={!!oauthProvider}
            className="w-full flex items-center justify-center gap-4 bg-white hover:bg-slate-50 border border-slate-200 px-6 py-5 rounded-[2rem] text-[11px] font-black uppercase tracking-widest text-slate-800 transition-all active:scale-[0.98] shadow-xl shadow-white/5 disabled:opacity-50"
          >
            {oauthProvider === 'google' ? (
              "Conectando..."
            ) : (
              <>
                <svg className="w-5 h-5" viewBox="0 0 24 24"><path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z" fill="#4285F4"/><path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/><path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/><path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/></svg>
                Continuar con Google
              </>
            )}
          </button>

          <button
            onClick={() => { setOauthProvider('facebook'); signIn('facebook', { callbackUrl: '/' }); }}
            disabled={!!oauthProvider}
            className="w-full flex items-center justify-center gap-4 bg-[#1877F2] hover:bg-[#166FE5] text-white px-6 py-5 rounded-[2rem] text-[11px] font-black uppercase tracking-widest transition-all active:scale-[0.98] shadow-lg shadow-[#1877F2]/20 disabled:opacity-50"
          >
            {oauthProvider === 'facebook' ? (
              "Conectando..."
            ) : (
              <>
                <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24"><path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/></svg>
                Continuar con Facebook
              </>
            )}
          </button>
        </div>

        {/* Separador */}
        <div className="flex items-center gap-4 mb-10">
          <div className="flex-1 h-px bg-white/10"></div>
          <span className="text-[9px] font-black text-[#7CB9E8]/30 uppercase tracking-[0.3em]">o ingresá con tu cuenta</span>
          <div className="flex-1 h-px bg-white/10"></div>
        </div>

        <form onSubmit={handleLogin} className="space-y-6">
          
          {info && (
            <div className="bg-[#7CB9E8]/10 border border-[#7CB9E8]/20 text-[#7CB9E8] text-xs p-4 rounded-2xl text-center font-bold">
              {info}
            </div>
          )}

          {error && (
            <div className="bg-rose-500/10 border border-rose-500/20 text-rose-300 text-xs p-4 rounded-2xl text-center font-black uppercase tracking-widest">
              {error}
            </div>
          )}

          <div className="space-y-2">
            <label className="block text-[10px] font-black text-[#7CB9E8]/60 uppercase tracking-[0.3em] ml-2">
               Número de WhatsApp
            </label>
            <input 
              type="text" 
              placeholder="+54 9 11 ..." 
              value={whatsappNumber}
              onChange={(e) => setWhatsappNumber(e.target.value)}
              className="w-full bg-white/5 border border-white/10 text-white rounded-2xl px-6 py-5 focus:outline-none focus:ring-2 focus:ring-[#7CB9E8] font-bold placeholder:text-slate-700 transition-all text-sm"
              required
            />
          </div>

          <div className="space-y-2">
            <label className="block text-[10px] font-black text-[#7CB9E8]/60 uppercase tracking-[0.3em] ml-2">
               Contraseña
            </label>
            <input 
              type="password" 
              placeholder="••••••••" 
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full bg-white/5 border border-white/10 text-white rounded-2xl px-6 py-5 focus:outline-none focus:ring-2 focus:ring-[#7CB9E8] font-bold placeholder:text-slate-700 transition-all text-sm"
              required
            />
          </div>

          <button 
            type="submit" 
            disabled={isLoading}
            className="w-full bg-[#7CB9E8] hover:bg-white text-[#00275B] font-black text-xs py-5 rounded-2xl transition-all disabled:opacity-50 mt-8 shadow-2xl shadow-[#7CB9E8]/20 uppercase tracking-[0.2em] active:scale-95"
          >
            {isLoading ? "Verificando credenciales..." : "[ INICIAR SESIÓN ]"}
          </button>
        </form>

           <Link href="/register" className="block w-full text-white/40 hover:text-[#7CB9E8] text-[10px] font-black uppercase tracking-[0.2em] border border-white/10 py-4 rounded-2xl hover:bg-white/5 transition-all mt-6 text-center">
             ¿No tenés cuenta? Solicitá Acceso
           </Link>

      </div>

      <p className="absolute bottom-8 text-[8px] font-black text-white/10 uppercase tracking-[0.5em] z-10">MiLocal.Ar — Portal Seguro v3.1</p>
    </div>
  );
}

export default function UnifiedLogin() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-slate-950 flex items-center justify-center">
        <div className="text-[#7CB9E8] animate-pulse">Cargando...</div>
      </div>
    }>
      <LoginForm />
    </Suspense>
  );
}


"use client";

import { useState } from "react";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Shield, Factory, Warehouse, Store, Loader2, ArrowRight } from "lucide-react";

// Estructura de datos para los roles de demostración
const DEMO_ROLES = [
  {
    role: "ADMIN",
    title: "Administrador de Plataforma",
    whatsapp: "demo_admin",
    pass: "demo123",
    icon: Shield,
    color: "from-emerald-500/20 to-teal-500/5 hover:border-emerald-500/50",
    badgeColor: "bg-emerald-500/10 text-emerald-400 border-emerald-500/20",
    iconColor: "text-emerald-400",
    description: "Acceso total a métricas globales de la red, auditoría de logs, aprobación de localidades y resolución de disputas.",
    stats: "Métricas globales �?� Logs �?� Localidades"
  },
  {
    role: "FABRICA",
    title: "Fábrica Industrial",
    whatsapp: "fab_001",
    pass: "demo123",
    icon: Factory,
    color: "from-purple-500/20 to-indigo-500/5 hover:border-purple-500/50",
    badgeColor: "bg-purple-500/10 text-purple-400 border-purple-500/20",
    iconColor: "text-purple-400",
    description: "Publicación de SKUs maestros, producción por lotes, ventas a mayoristas y análisis de demanda industrial.",
    stats: "Cervecería Norteña S.A. �?� Zárate"
  },
  {
    role: "MAYORISTA",
    title: "Distribuidor Mayorista",
    whatsapp: "may_001",
    pass: "demo123",
    icon: Warehouse,
    color: "from-blue-500/20 to-cyan-500/5 hover:border-blue-500/50",
    badgeColor: "bg-blue-500/10 text-blue-400 border-blue-500/20",
    iconColor: "text-blue-400",
    description: "Configuración de listas de precios zonales, control de stock local, compras a fábricas y gestión de pedidos recibidos.",
    stats: "Distribuidora Norteña S.R.L. �?� Salta"
  },
  {
    role: "MINORISTA",
    title: "Comercio Minorista (Kiosco/Despensa)",
    whatsapp: "min_001",
    pass: "demo123",
    icon: Store,
    color: "from-amber-500/20 to-orange-500/5 hover:border-amber-500/50",
    badgeColor: "bg-amber-500/10 text-amber-400 border-amber-500/20",
    iconColor: "text-amber-400",
    description: "Buscador inteligente de ofertas mediante IA, comparación de precios en tiempo real y compras rápidas a distribuidores.",
    stats: "Despensa Lo de Juan �?� Salta"
  }
];

export default function DemoPortal() {
  const router = useRouter();
  const [loadingRole, setLoadingRole] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleQuickLogin = async (whatsappNumber: string, pass: string, roleName: string) => {
    if (loadingRole) return;
    
    setLoadingRole(roleName);
    setErrorMessage(null);

    try {
      const res = await signIn("credentials", {
        whatsappNumber,
        password: pass,
        redirect: false,
      });

      if (res?.error) {
        if (res.error === "CredentialsSignin") {
          setErrorMessage("Error de autenticación: Credenciales no válidas o error de conexión de base de datos en Vercel. Asegurate de que el seed de datos se haya ejecutado en tu base de datos Supabase remota y verificá los logs en tu panel de Vercel para más información.");
        } else {
          setErrorMessage(`Error de autenticación: ${res.error}`);
        }
        setLoadingRole(null);
      } else {
        // Redirigir al inicio después de un login exitoso
        router.push("/");
        router.refresh();
      }
    } catch (err) {
      console.error(err);
      setErrorMessage("Ocurrió un error inesperado al intentar iniciar sesión.");
      setLoadingRole(null);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col justify-between selection:bg-[#7CB9E8]/30 overflow-x-hidden relative">
      
      {/* Elementos Decorativos de Fondo */}
      <div className="absolute inset-0 z-0 pointer-events-none">
        <div className="absolute top-[-15%] left-[-10%] w-[60%] h-[60%] bg-[#00275B] rounded-full blur-[150px] opacity-35"></div>
        <div className="absolute bottom-[-15%] right-[-10%] w-[60%] h-[60%] bg-[#001f44] rounded-full blur-[150px] opacity-25"></div>
        <div 
          className="absolute inset-0 opacity-[0.03]" 
          style={{ 
            backgroundImage: `radial-gradient(circle at 2px 2px, white 1px, transparent 0)`, 
            backgroundSize: '32px 32px' 
          }}
        ></div>
      </div>

      {/* Header */}
      <header className="relative z-10 w-full max-w-7xl mx-auto px-6 py-8 flex items-center justify-between border-b border-white/5 backdrop-blur-sm">
        <div className="flex items-center gap-3">
          <div className="inline-flex items-center justify-center w-10 h-10 bg-gradient-to-tr from-[#7CB9E8] to-[#00275B] text-white font-black text-xl rounded-xl shadow-lg shadow-[#7CB9E8]/10 animate-float">
            M
          </div>
          <div>
            <span className="text-xl font-black tracking-tighter italic">MiLocal<span className="text-[#7CB9E8]">.Ar</span></span>
            <span className="block text-[8px] font-bold text-[#7CB9E8]/40 tracking-widest uppercase">Command Center</span>
          </div>
        </div>
        
        <Link 
          href="/login" 
          className="text-xs font-black uppercase tracking-wider text-[#7CB9E8] hover:text-white transition-all bg-white/5 border border-white/10 hover:bg-white/10 px-5 py-2.5 rounded-full"
        >
          Volver al Login
        </Link>
      </header>

      {/* Main Content */}
      <main className="relative z-10 w-full max-w-7xl mx-auto px-6 py-12 flex-1 flex flex-col justify-center items-center">
        
        {/* Cabecera del Portal */}
        <div className="text-center max-w-3xl mb-14 animate-in fade-in slide-in-from-bottom-5 duration-700">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#7CB9E8]/10 border border-[#7CB9E8]/20 text-[#7CB9E8] text-[10px] font-black uppercase tracking-widest mb-4">
            <span>MODO DEMOSTRACI�"N</span>
          </div>
          <h1 className="text-4xl md:text-5xl font-black tracking-tight mb-4 text-white uppercase">
            Portal de Acceso Rápido
          </h1>
          <p className="text-sm md:text-base text-slate-400 leading-relaxed font-medium">
            Selecciona uno de los perfiles preconfigurados del seed de datos para ingresar instantáneamente al sistema y explorar las funcionalidades específicas de cada rol.
          </p>
        </div>

        {/* Mensaje de Error si existiera */}
        {errorMessage && (
          <div className="w-full max-w-3xl bg-rose-500/10 border border-rose-500/20 text-rose-300 text-xs p-4 rounded-2xl text-center font-black uppercase tracking-widest mb-8 animate-shake">
            {errorMessage}
          </div>
        )}

        {/* Cuadrícula de Tarjetas */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 w-full max-w-5xl">
          {DEMO_ROLES.map((roleInfo, index) => {
            const IconComponent = roleInfo.icon;
            const isLoggingIn = loadingRole === roleInfo.role;
            const isAnyLoggingIn = loadingRole !== null;

            return (
              <div
                key={roleInfo.role}
                onClick={() => !isAnyLoggingIn && handleQuickLogin(roleInfo.whatsapp, roleInfo.pass, roleInfo.role)}
                className={`group flex flex-col justify-between p-8 rounded-[2rem] border border-white/5 bg-gradient-to-br ${roleInfo.color} transition-all duration-300 shadow-xl relative overflow-hidden backdrop-blur-md ${isAnyLoggingIn ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer hover:scale-[1.02] hover:shadow-2xl'}`}
                style={{ animationDelay: `${index * 100}ms` }}
              >
                {/* Fondo sutil animado al hover */}
                <div className="absolute inset-0 bg-gradient-to-tr from-white/[0.02] to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>

                <div>
                  <div className="flex items-center justify-between mb-6">
                    <div className={`p-4 rounded-2xl bg-white/5 border border-white/10 ${roleInfo.iconColor} transition-transform duration-300 group-hover:scale-110`}>
                      <IconComponent className="w-6 h-6" />
                    </div>
                    <span className={`text-[9px] font-black uppercase tracking-wider px-3 py-1 rounded-full border ${roleInfo.badgeColor}`}>
                      {roleInfo.role}
                    </span>
                  </div>

                  <h3 className="text-xl font-black tracking-tight text-white mb-3 group-hover:text-[#7CB9E8] transition-colors">
                    {roleInfo.title}
                  </h3>
                  <p className="text-xs text-slate-400 leading-relaxed mb-6 font-medium">
                    {roleInfo.description}
                  </p>
                </div>

                <div className="pt-4 border-t border-white/5 flex items-center justify-between">
                  <span className="text-[10px] text-slate-500 font-bold tracking-wide">
                    {roleInfo.stats}
                  </span>
                  
                  <div className="flex items-center gap-2">
                    {isLoggingIn ? (
                      <Loader2 className="w-4 h-4 text-white animate-spin" />
                    ) : (
                      <div className="flex items-center gap-1 text-[10px] font-black uppercase tracking-wider text-[#7CB9E8] group-hover:translate-x-1 transition-transform">
                        <span>Ingresar</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

      </main>

      {/* Footer */}
      <footer className="relative z-10 w-full max-w-7xl mx-auto px-6 py-8 border-t border-white/5 text-center text-[10px] text-slate-600 font-bold uppercase tracking-[0.2em] flex flex-col sm:flex-row items-center justify-between gap-4">
        <span>MiLocal.Ar Network �?� Entorno de Demo</span>
        <div className="flex gap-4">
          <span>WhatsApp: demo_admin / fab_001 / may_001 / min_001</span>
          <span>�?�</span>
          <span>PIN: demo123</span>
        </div>
      </footer>

    </div>
  );
}


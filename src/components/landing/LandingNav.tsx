"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useSession } from "next-auth/react";
import { ArrowRight, Store, Truck, Factory } from "lucide-react";

const roleIcons: Record<string, typeof Store> = {
  MINORISTA: Store,
  MAYORISTA: Truck,
  FABRICA: Factory,
};

const rolePaths: Record<string, string> = {
  MINORISTA: "/minorista",
  MAYORISTA: "/mayorista",
  FABRICA: "/fabrica",
  ADMIN: "/admin",
};

export default function LandingNav() {
  const [scrolled, setScrolled] = useState(false);
  const { data: session, status } = useSession();

  useEffect(() => {
    const fn = () => setScrolled(window.scrollY > 20);
    window.addEventListener("scroll", fn);
    return () => window.removeEventListener("scroll", fn);
  }, []);

  const isLoggedIn = status === "authenticated" && session?.user?.role;
  const role = (session?.user as { role?: string })?.role || "MINORISTA";
  const dashboardPath = rolePaths[role] || "/";

  return (
    <nav className={`fixed top-0 left-0 w-full z-[100] transition-all duration-500 ${scrolled ? "bg-white/90 backdrop-blur-xl shadow-lg border-b border-slate-200/50 py-2" : "py-6"}`}>
      <div className="w-full flex items-center justify-center gap-4 sm:gap-6 md:gap-10 px-4">
        <Link href="/" className="flex items-center gap-3 shrink-0">
          <img src="/logo-milocal.png" alt="MiLocal.Ar" className="w-10 h-10 object-contain mix-blend-multiply" />
          <span className="text-2xl font-black tracking-tighter text-[#00275B] uppercase italic hidden sm:inline">MiLocal<span className="text-[#FF5C39]">.Ar</span></span>
        </Link>

        <div className="flex items-center gap-6">
          {["#como-funciona", "#roles", "#confianza"].map((href, i) => (
            <a key={i} href={href} className="text-[10px] font-black text-slate-400 hover:text-[#00275B] uppercase tracking-[0.2em] transition-all hidden md:inline">
              {["Cómo Funciona", "Por Rol", "Confianza"][i]}
            </a>
          ))}
        </div>

        <div className="flex items-center gap-3 shrink-0">
          {isLoggedIn ? (
            <>
              <Link
                href="/notificaciones"
                className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] hover:text-[#00275B] px-4 py-2.5 transition-all"
              >
                Notificaciones
              </Link>
              <Link
                href={dashboardPath}
                className="bg-[#00275B] text-white text-[10px] font-black uppercase tracking-[0.2em] px-6 py-3 rounded-2xl hover:bg-[#7CB9E8] transition-all shadow-lg flex items-center gap-2"
              >
                Mi Panel <ArrowRight className="w-3 h-3" />
              </Link>
            </>
          ) : (
            <>
              <Link href="/login" className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] hover:text-[#00275B] px-4 py-2.5 transition-all">Ingresar</Link>
              <Link href="/register" className="bg-[#00275B] text-white text-[10px] font-black uppercase tracking-[0.2em] px-6 py-3 rounded-2xl hover:bg-[#7CB9E8] transition-all shadow-lg flex items-center gap-2">
                Registrarse <ArrowRight className="w-3 h-3" />
              </Link>
            </>
          )}
        </div>
      </div>
    </nav>
  );
}

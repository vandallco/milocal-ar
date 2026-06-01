import type { Metadata } from "next";
import React from "react";
import Link from "next/link";
import LandingNav from "@/components/landing/LandingNav";
import RoleTabs from "@/components/landing/RoleTabs";
import { ArrowRight, ChevronDown, ShieldCheck, Lock, FileText, Sparkles, Store, Truck, Factory, CheckCircle2 } from "lucide-react";

export const metadata: Metadata = {
  title: "MiLocal.Ar | Conectamos Fábricas, Mayoristas y Minoristas",
  description: "La red comercial más inteligente de Argentina. Potenciamos el abastecimiento de kioscos y almacenes conectándolos con fábricas y mayoristas en tiempo real.",
  openGraph: {
    title: "MiLocal.Ar | El Corazón de la Cadena Comercial",
    description: "Conectamos a todos. La plataforma integral para automatizar logística y ventas B2B en Argentina.",
    images: [{ url: "/og", width: 1200, height: 630, alt: "MiLocal.Ar - Red Comercial" }],
  },
};

const STATS = [
  { value: "3 roles", label: "Minorista, Mayorista y Fábrica" },
  { value: "Escrow", label: "Pagos protegidos con MercadoPago" },
  { value: "AFIP", label: "Facturación electrónica integrada" },
  { value: "Geo", label: "Ofertas localizadas por radio" },
];

const FLOW = [
  { step: "01", title: "Registrate gratis", desc: "Creá tu cuenta según tu rol (Minorista, Mayorista o Fábrica). Verificamos tu perfil para garantizar una red B2B de confianza." },
  { step: "02", title: "Descubrí tu red", desc: "Explorá el catálogo geolocalizado. Filtrá por zona, precio, categoría o reputación. Conectate con proveedores verificados." },
  { step: "03", title: "Operá con seguridad", desc: "Comprá, vendé y gestioná pedidos con escrow, chat en tiempo real, facturación AFIP y analíticas integradas." },
];

const TRUST = [
  { icon: ShieldCheck, title: "Escrow Protegido", desc: "Los pagos quedan retenidos hasta confirmar la entrega con QR geolocalizado." },
  { icon: Lock, title: "Datos Seguros", desc: "Arquitectura hardened con autenticación por rol. Cero accesos no autorizados." },
  { icon: FileText, title: "AFIP Integrado", desc: "Emitís comprobantes fiscales y facturas electrónicas directamente desde la plataforma." },
  { icon: Sparkles, title: "IA Predictiva", desc: "Planificador de restock, estimación de demanda y alertas de stock automáticas." },
];

const TRUST_BADGES = [
  { value: "100+", label: "Distribuidores" },
  { value: "500+", label: "Minoristas" },
  { value: "100%", label: "Gratuito" },
];

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-600 overflow-x-hidden">
      <div className="fixed inset-0 overflow-hidden pointer-events-none -z-10">
        <div className="absolute top-[-10%] left-[-5%] w-[50%] h-[50%] rounded-full bg-[#7CB9E8]/10 blur-[120px]" />
        <div className="absolute bottom-[-10%] right-[-5%] w-[40%] h-[40%] rounded-full bg-orange-400/10 blur-[120px]" />
        <div
          className="absolute top-0 left-0 right-0 h-[80vh] opacity-[0.03] pointer-events-none"
          style={{ backgroundImage: "radial-gradient(circle, #00275B 1px, transparent 1px)", backgroundSize: "28px 28px" }}
        />
      </div>

      {/* NAV — Client island for scroll detection */}
      <LandingNav />

      {/* HERO */}
      <section className="relative pt-44 pb-24 lg:pt-52 lg:pb-32">
        <div className="max-w-7xl mx-auto px-6">
          <div className="text-center max-w-5xl mx-auto animate-fade-in">
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white border border-slate-200 shadow-sm mb-8 animate-fade-up">
              <span className="w-2 h-2 rounded-full bg-[#FF5C39] animate-pulse" />
              <span className="text-[10px] font-black uppercase tracking-[0.25em] text-[#00275B]">Red B2B Argentina — Minoristas · Mayoristas · Fábricas</span>
            </div>

            <h1 className="text-6xl md:text-8xl lg:text-9xl font-black tracking-tighter leading-[0.82] mb-8 italic uppercase text-[#00275B]">
              El mercado<br /><span className="text-transparent bg-clip-text bg-gradient-to-r from-[#FF5C39] to-orange-400">que conecta</span><br />Argentina
            </h1>

            <p className="text-xl md:text-2xl text-slate-500 max-w-3xl mx-auto font-medium mb-12 leading-relaxed">
              Plataforma B2B completa para minoristas, mayoristas y fábricas. Comprá, vendé y gestioná con escrow, facturación AFIP, geolocalización y analíticas en tiempo real.
            </p>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-20">
              <Link href="/register" className="bg-[#FF5C39] text-white text-xs font-black uppercase tracking-[0.2em] px-12 py-5 rounded-[2rem] hover:bg-orange-600 shadow-2xl shadow-orange-500/30 hover:-translate-y-1 transition-all flex items-center gap-3 group">
                Crear cuenta gratis
                <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </Link>
              <a href="#roles" className="text-[#00275B] text-xs font-black uppercase tracking-[0.2em] px-8 py-5 rounded-[2rem] border-2 border-[#00275B]/20 hover:border-[#00275B] transition-all flex items-center gap-2">
                Ver por rol <ChevronDown className="w-4 h-4" />
              </a>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {STATS.map((s, i) => (
                <div key={i} className="bg-white border border-slate-100 rounded-2xl p-5 text-center shadow-sm">
                  <div className="text-xl font-black text-[#00275B] italic">{s.value}</div>
                  <div className="text-[10px] font-black text-slate-400 uppercase tracking-widest mt-1">{s.label}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* CÓMO FUNCIONA */}
      <section id="como-funciona" className="py-28 bg-white border-y border-slate-100">
        <div className="max-w-7xl mx-auto px-6">
          <div className="text-center mb-20">
            <h2 className="text-4xl md:text-6xl font-black text-[#00275B] tracking-tighter uppercase italic leading-none mb-4">
              En marcha en <span className="text-[#FF5C39]">3 pasos</span>
            </h2>
            <p className="text-slate-500 font-medium">Simple, rápido y sin costos fijos de activación.</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 relative">
            <div className="hidden md:block absolute top-10 left-[16%] right-[16%] h-px bg-gradient-to-r from-slate-200 via-[#7CB9E8]/40 to-slate-200" />
            {FLOW.map((f, i) => (
              <div key={i} className="relative text-center p-8">
                <div className="w-20 h-20 bg-white border-2 border-slate-200 rounded-full flex items-center justify-center shadow-xl mx-auto mb-6 relative z-10">
                  <span className="text-2xl font-black italic text-[#00275B]">{f.step}</span>
                </div>
                <h4 className="text-xl font-black text-[#00275B] uppercase italic tracking-tighter mb-3">{f.title}</h4>
                <p className="text-slate-500 font-medium leading-relaxed text-sm">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* POR ROL — Client island for tab switching */}
      <RoleTabs />

      {/* CONFIANZA */}
      <section id="confianza" className="py-28 bg-[#00275B] rounded-[4rem] mx-4 md:mx-10 relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-white/5 to-transparent" />
        <div className="max-w-7xl mx-auto px-6 relative z-10">
          <div className="text-center mb-20">
            <h2 className="text-4xl md:text-6xl font-black tracking-tighter uppercase italic leading-none text-white mb-4">
              Construido para <span className="text-[#7CB9E8]">la confianza</span>
            </h2>
            <p className="text-white/50 font-medium">Infraestructura de seguridad producción-ready para el comercio B2B argentino.</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {TRUST.map((t, i) => (
              <div key={i} className="bg-white/5 backdrop-blur-md rounded-[2rem] border border-white/10 p-8 text-center hover:bg-white/10 transition-all">
                <div className="w-14 h-14 bg-[#7CB9E8]/20 rounded-[1.25rem] flex items-center justify-center mx-auto mb-6">
                  {React.createElement(t.icon, { className: "w-7 h-7 text-[#7CB9E8]" })}
                </div>
                <h4 className="text-base font-black text-white uppercase italic tracking-tight mb-3">{t.title}</h4>
                <p className="text-white/50 text-sm font-medium leading-relaxed">{t.desc}</p>
              </div>
            ))}
          </div>

          <div className="mt-20 grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              { label: "Minorista", color: "#FF5C39", count: 8, icon: Store },
              { label: "Mayorista", color: "#7CB9E8", count: 8, icon: Truck },
              { label: "Fábrica", color: "#00275B", count: 8, icon: Factory },
            ].map((r, i) => {
              const Icon = r.icon;
              return (
                <div key={i} className="bg-white/5 border border-white/10 rounded-[2rem] p-6 flex items-center gap-4">
                  <div className="w-12 h-12 rounded-2xl flex items-center justify-center flex-shrink-0" style={{ backgroundColor: `${r.color}30` }}>
                    <Icon className="w-6 h-6" style={{ color: r.color }} />
                  </div>
                  <div>
                    <div className="text-white font-black text-sm uppercase tracking-tight">{r.label}</div>
                    <div className="text-white/40 text-xs font-medium mt-0.5">{r.count} herramientas incluidas</div>
                  </div>
                  <CheckCircle2 className="w-5 h-5 text-[#7CB9E8] ml-auto flex-shrink-0" />
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* CTA FINAL */}
      <section className="py-40 text-center">
        <div className="max-w-4xl mx-auto px-6">
          <div className="bg-white border border-slate-200 p-16 md:p-24 rounded-[4rem] shadow-2xl relative overflow-hidden">
            <div className="absolute -top-20 -right-20 w-56 h-56 bg-[#7CB9E8]/8 rounded-full blur-3xl" />
            <div className="absolute -bottom-20 -left-20 w-56 h-56 bg-orange-500/8 rounded-full blur-3xl" />
            <div className="relative z-10">
              <h2 className="text-5xl md:text-7xl font-black text-[#00275B] tracking-tighter uppercase italic leading-[0.85] mb-8">
                ¿Empezamos<br />a crecer?
              </h2>
              <p className="text-slate-500 text-lg font-medium mb-12 max-w-xl mx-auto">
                Registrate gratis en minutos. Verificamos tu perfil para garantizar una red B2B segura y de calidad.
              </p>
              <div className="flex flex-col sm:flex-row items-center justify-center gap-6 mb-12">
                {TRUST_BADGES.map((badge, i) => (
                  <div key={i} className="text-center">
                    <div className="text-3xl font-black text-[#00275B] italic">{badge.value}</div>
                    <div className="text-xs font-bold text-slate-400 uppercase tracking-widest mt-0.5">{badge.label}</div>
                  </div>
                ))}
              </div>
              <Link href="/register" className="inline-flex items-center gap-4 bg-[#FF5C39] text-white text-sm font-black uppercase tracking-[0.2em] px-14 py-7 rounded-[2.5rem] hover:bg-orange-600 shadow-2xl shadow-orange-500/30 transition-all hover:-translate-y-2 active:scale-95 group">
                Crear mi cuenta ahora
                <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
              </Link>
              <p className="mt-8 text-[10px] font-black text-slate-300 uppercase tracking-widest">Gratis · Sin costos fijos · Cancelá cuando quieras</p>
            </div>
          </div>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="py-16 bg-white border-t border-slate-100">
        <div className="max-w-7xl mx-auto px-6">
          <div className="flex flex-col md:flex-row justify-between items-start gap-10 mb-12">
            <div className="space-y-4 max-w-xs">
              <div className="flex items-center gap-3">
                <img src="/logo-milocal.png" alt="MiLocal.Ar" className="w-10 h-10 object-contain mix-blend-multiply" />
                <span className="text-2xl font-black italic tracking-tighter uppercase text-[#00275B]">MiLocal<span className="text-[#FF5C39]">.Ar</span></span>
              </div>
              <p className="text-slate-400 text-xs font-medium leading-relaxed">
                Conectando la cadena comercial argentina con tecnología de punta. Minoristas, mayoristas y fábricas en un solo lugar.
              </p>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-8">
              <div className="space-y-3">
                <h5 className="text-[10px] font-black uppercase tracking-[0.3em] text-slate-300">Producto</h5>
                <div className="flex flex-col gap-2">
                  <a href="#como-funciona" className="text-xs text-slate-500 hover:text-[#00275B] transition-colors">Cómo funciona</a>
                  <a href="#roles" className="text-xs text-slate-500 hover:text-[#00275B] transition-colors">Por rol</a>
                </div>
              </div>
              <div className="space-y-3">
                <h5 className="text-[10px] font-black uppercase tracking-[0.3em] text-slate-300">Empresa</h5>
                <div className="flex flex-col gap-2">
                  <Link href="/register" className="text-xs text-slate-500 hover:text-[#00275B] transition-colors">Registrarse</Link>
                  <Link href="/login" className="text-xs text-slate-500 hover:text-[#00275B] transition-colors">Ingresar</Link>
                </div>
              </div>
              <div className="space-y-3">
                <h5 className="text-[10px] font-black uppercase tracking-[0.3em] text-slate-300">Legal</h5>
                <div className="flex flex-col gap-2">
                  <Link href="/terminos" className="text-xs text-slate-500 hover:text-[#00275B] transition-colors">Términos</Link>
                  <Link href="/privacidad" className="text-xs text-slate-500 hover:text-[#00275B] transition-colors">Privacidad</Link>
                </div>
              </div>
              <div className="space-y-3">
                <h5 className="text-[10px] font-black uppercase tracking-[0.3em] text-slate-300">Social</h5>
                <div className="flex flex-col gap-2">
                  <a href="https://instagram.com/milocal.ar" target="_blank" rel="noopener noreferrer" className="text-xs text-slate-500 hover:text-[#7CB9E8] transition-colors">Instagram</a>
                  <a href="https://linkedin.com/company/milocal-ar" target="_blank" rel="noopener noreferrer" className="text-xs text-slate-500 hover:text-[#7CB9E8] transition-colors">LinkedIn</a>
                </div>
              </div>
            </div>
          </div>
          <div className="pt-8 border-t border-slate-100 flex flex-col md:flex-row justify-between items-center gap-4">
            <p className="text-[9px] font-black text-slate-300 uppercase tracking-[0.4em]">© 2026 MiLocal.Ar · Argentina B2B Hub</p>
            <p className="text-[9px] font-black text-slate-300 uppercase tracking-[0.3em]">Hecho con ❤️ en Argentina</p>
          </div>
        </div>
      </footer>
    </div>
  );
}

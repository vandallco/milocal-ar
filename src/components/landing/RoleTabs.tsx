"use client";

import React, { useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  ArrowRight, Store, Truck, Factory, ShieldCheck, MapPin, Zap,
  MessageSquare, Star, RefreshCw, FileText, BarChart3, Package,
  TrendingUp, Users, Clock, Globe, CreditCard,
} from "lucide-react";

const ROLES = [
  {
    id: "minorista",
    icon: Store,
    label: "Minorista",
    color: "#FF5C39",
    tagline: "Tu comercio abastecido al mejor precio",
    desc: "Comprá directo a mayoristas y fábricas de tu zona. Precios B2B reales, sin intermediarios.",
    features: [
      { icon: MapPin, text: "Catálogo geolocalizado — mayoristas de tu zona" },
      { icon: Zap, text: "Ofertas flash con descuentos exclusivos B2B" },
      { icon: RefreshCw, text: "Pedidos recurrentes automáticos" },
      { icon: Package, text: "Lista de compras y alertas de stock" },
      { icon: Star, text: "Programa de fidelidad con puntos y recompensas" },
      { icon: MessageSquare, text: "Chat directo con proveedores" },
      { icon: ShieldCheck, text: "Pagos con escrow — tu dinero protegido" },
      { icon: CreditCard, text: "Billetera digital integrada" },
    ],
  },
  {
    id: "mayorista",
    icon: Truck,
    label: "Mayorista",
    color: "#7CB9E8",
    tagline: "Vendé más, gestioná todo desde un solo lugar",
    desc: "Canal de ventas 24/7 con clientes verificados. Gestión completa de inventario, pedidos y logística.",
    features: [
      { icon: BarChart3, text: "Dashboard con analíticas de ventas en tiempo real" },
      { icon: Package, text: "Gestión de inventario con alertas de restock" },
      { icon: MapPin, text: "Configuración de zonas de entrega geoespacial" },
      { icon: Zap, text: "Publicación de ofertas flash para liquidar stock" },
      { icon: Users, text: "CRM de clientes — historial y ranking de compradores" },
      { icon: FileText, text: "Facturas electrónicas y comprobantes AFIP" },
      { icon: RefreshCw, text: "Gestión de pedidos de compra a fábricas" },
      { icon: CreditCard, text: "Cupones y descuentos por volumen" },
    ],
  },
  {
    id: "fabrica",
    icon: Factory,
    label: "Fábrica",
    color: "#00275B",
    tagline: "Distribuí tu producción sin límites geográficos",
    desc: "Conectate directo con mayoristas de todo el país. Gestión completa de producción, stock y analíticas.",
    features: [
      { icon: Globe, text: "Catálogo nacional — llegá a mayoristas en todo el país" },
      { icon: TrendingUp, text: "Analíticas de demanda y tendencias por región" },
      { icon: Package, text: "Control de materias primas y producción" },
      { icon: BarChart3, text: "Estimación de alcance de campaña por zona" },
      { icon: FileText, text: "Comprobantes fiscales AFIP integrados" },
      { icon: Clock, text: "Planificador de restock inteligente con IA" },
      { icon: Star, text: "Sistema de reputación y certificaciones" },
      { icon: MessageSquare, text: "Canal de comunicación directo con compradores" },
    ],
  },
];

export default function RoleTabs() {
  const [activeRole, setActiveRole] = useState(0);
  const role = ROLES[activeRole];

  return (
    <section id="roles" className="py-28">
      <div className="max-w-7xl mx-auto px-6">
        <div className="text-center mb-16">
          <h2 className="text-4xl md:text-6xl font-black text-[#00275B] tracking-tighter uppercase italic leading-none mb-4">
            Una plataforma, <span className="text-[#7CB9E8]">tres roles</span>
          </h2>
          <p className="text-slate-500 font-medium">Cada actor de la cadena comercial tiene su propio ecosistema de herramientas.</p>
        </div>

        <div className="flex justify-center gap-3 mb-12 flex-wrap">
          {ROLES.map((r, i) => {
            const Icon = r.icon;
            return (
              <button
                key={i}
                onClick={() => setActiveRole(i)}
                className={`flex items-center gap-2 px-6 py-3 rounded-2xl font-black text-xs uppercase tracking-[0.15em] transition-all border-2 ${activeRole === i ? "text-white shadow-lg border-transparent" : "bg-white text-slate-400 border-slate-200 hover:border-slate-300"}`}
                style={activeRole === i ? { backgroundColor: r.color, borderColor: r.color } : {}}
              >
                <Icon className="w-4 h-4" />
                {r.label}
              </button>
            );
          })}
        </div>

        <motion.div
          key={activeRole}
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
          className="bg-white rounded-[3rem] border border-slate-100 shadow-2xl overflow-hidden"
        >
          <div className="grid grid-cols-1 lg:grid-cols-2">
            <div className="p-12 lg:p-16" style={{ borderRight: "1px solid #f1f5f9" }}>
              <div className="w-16 h-16 rounded-[1.5rem] flex items-center justify-center mb-8 shadow-lg" style={{ backgroundColor: role.color }}>
                {React.createElement(role.icon, { className: "w-8 h-8 text-white" })}
              </div>
              <p className="text-[10px] font-black uppercase tracking-[0.25em] mb-3" style={{ color: role.color }}>Para {role.label}s</p>
              <h3 className="text-3xl md:text-4xl font-black text-[#00275B] italic tracking-tighter leading-tight mb-6">{role.tagline}</h3>
              <p className="text-slate-500 font-medium leading-relaxed mb-10">{role.desc}</p>
              <Link href="/register" className="inline-flex items-center gap-3 text-white text-xs font-black uppercase tracking-[0.2em] px-8 py-4 rounded-2xl hover:opacity-90 transition-all shadow-lg group" style={{ backgroundColor: role.color }}>
                Empezar como {role.label}
                <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </Link>
            </div>
            <div className="p-12 lg:p-16 bg-slate-50/60">
              <p className="text-[10px] font-black uppercase tracking-[0.25em] text-slate-400 mb-8">Herramientas incluidas</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {role.features.map((f, i) => (
                  <motion.div key={i} initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.05 }} className="flex items-start gap-3 bg-white rounded-2xl p-4 border border-slate-100 shadow-sm">
                    <div className="w-8 h-8 rounded-xl flex items-center justify-center flex-shrink-0 mt-0.5" style={{ backgroundColor: `${role.color}15` }}>
                      {React.createElement(f.icon, { className: "w-4 h-4", style: { color: role.color } })}
                    </div>
                    <span className="text-xs font-bold text-slate-600 leading-snug">{f.text}</span>
                  </motion.div>
                ))}
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}

// src/app/mayorista/tienda/page.tsx
import { requireRole } from '@/lib/auth-helpers';
import { prisma } from '@/lib/dal/catalog';
import { redirect } from 'next/navigation';
import React from 'react';
import Link from 'next/link';
import { Store, Edit, BarChart3, Eye, Users, Calendar, Settings } from 'lucide-react';
import DashboardLayout from '@/components/shared/DashboardLayout';

export const dynamic = 'force-dynamic';

export default async function MayoristaTiendaPage() {
  const session = await requireRole(['MAYORISTA']);
  const userId = session.user.id;

  // 1. Buscar la página comercial del mayorista
  const page = await prisma.mayoristaPage.findUnique({
    where: { userId },
    include: {
      user: {
        select: { storeName: true }
      }
    }
  });

  // 2. Si no tiene tienda configurada, redirigir a editar
  if (!page) {
    redirect('/mayorista/tienda/editar');
  }

  // 3. Obtener el total de seguidores de la tienda
  const followersCount = await prisma.pageFollower.count({
    where: { pageId: page.id }
  });

  return (
    <DashboardLayout role="MAYORISTA" userName={session.user.name || page.user.storeName}>
      <div className="max-w-4xl mx-auto space-y-6 pb-20">
        
        {/* Banner de la Tienda */}
        <div className="bg-white border border-slate-100 rounded-3xl overflow-hidden shadow-sm">
          <div className="h-44 bg-slate-900 relative overflow-hidden">
            {page.coverUrl ? (
              <img src={page.coverUrl} alt="Portada de tienda" className="w-full h-full object-cover" />
            ) : (
              <div className="w-full h-full bg-gradient-to-r from-[#00275B] to-[#4A90B8] opacity-90" />
            )}
            <div className="absolute inset-0 bg-black/20" />
          </div>

          <div className="px-8 pb-8 relative flex flex-col md:flex-row justify-between items-start md:items-end gap-6 -mt-10">
            <div className="flex items-end gap-4 relative z-10">
              <div className="w-20 h-20 rounded-2xl bg-white border border-slate-100 p-1 shadow-md flex items-center justify-center overflow-hidden shrink-0">
                {page.logoUrl ? (
                  <img src={page.logoUrl} alt="Logo" className="w-full h-full object-contain" />
                ) : (
                  <Store className="w-8 h-8 text-slate-400" />
                )}
              </div>
              <div className="pb-1">
                <h1 className="text-xl font-black text-slate-900 uppercase tracking-tight">{page.user.storeName}</h1>
                <p className="text-xs text-slate-400 font-bold uppercase tracking-wider mt-0.5">milocal.ar/tienda/{page.slug}</p>
              </div>
            </div>

            <div className="flex gap-2">
              <Link 
                href={`/tienda/${page.slug}`} 
                target="_blank"
                className="flex items-center gap-2 px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-black uppercase tracking-wider rounded-xl transition-all"
              >
                <Eye className="w-4 h-4" />
                Ver Pública
              </Link>
              <Link 
                href="/mayorista/tienda/editar"
                className="flex items-center gap-2 px-4 py-2.5 bg-[#7BB3D9] hover:bg-[#4A90B8] text-white text-xs font-black uppercase tracking-wider rounded-xl transition-all shadow-sm"
              >
                <Edit className="w-4 h-4" />
                Editar Perfil
              </Link>
            </div>
          </div>
        </div>

        {/* KPIs de la Tienda */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-white border border-slate-100 rounded-2xl p-5 shadow-sm flex items-center gap-4">
            <div className="w-10 h-10 rounded-xl bg-[#D6EBF7]/50 flex items-center justify-center text-[#4A90B8] shrink-0">
              <Eye className="w-5 h-5" />
            </div>
            <div>
              <p className="text-2xl font-black text-slate-900">{page.visitCount}</p>
              <p className="text-[9px] font-black text-slate-400 uppercase tracking-wider mt-0.5">Visitas Totales</p>
            </div>
          </div>

          <div className="bg-white border border-slate-100 rounded-2xl p-5 shadow-sm flex items-center gap-4">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 flex items-center justify-center text-emerald-600 shrink-0">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <p className="text-2xl font-black text-slate-900">{followersCount}</p>
              <p className="text-[9px] font-black text-slate-400 uppercase tracking-wider mt-0.5">Seguidores</p>
            </div>
          </div>

          <div className="bg-white border border-slate-100 rounded-2xl p-5 shadow-sm flex items-center gap-4">
            <div className="w-10 h-10 rounded-xl bg-amber-50 flex items-center justify-center text-amber-600 shrink-0">
              <Calendar className="w-5 h-5" />
            </div>
            <div>
              <p className="text-[11px] font-black text-slate-700">
                {new Date(page.createdAt).toLocaleDateString('es-AR', { dateStyle: 'medium' })}
              </p>
              <p className="text-[9px] font-black text-slate-400 uppercase tracking-wider mt-0.5">Creada El</p>
            </div>
          </div>
        </div>

        {/* Links a Submódulos */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Link 
            href="/mayorista/tienda/editar" 
            className="bg-white border border-slate-100 hover:border-[#7BB3D9] p-6 rounded-2xl shadow-sm flex items-center justify-between group transition-all"
          >
            <div className="flex gap-4 items-center">
              <div className="w-12 h-12 bg-slate-50 group-hover:bg-[#D6EBF7]/30 rounded-xl flex items-center justify-center text-slate-500 group-hover:text-[#4A90B8] transition-colors shrink-0">
                <Settings className="w-6 h-6" />
              </div>
              <div className="space-y-0.5">
                <h3 className="text-sm font-black text-slate-800 uppercase tracking-tight">Editar Apariencia</h3>
                <p className="text-[11px] text-slate-400 font-bold uppercase tracking-wider">Logo, portada, colores y redes sociales</p>
              </div>
            </div>
            <span className="text-slate-300 group-hover:text-[#4A90B8] transition-colors font-black">�?'</span>
          </Link>

          <Link 
            href="/mayorista/tienda/estadisticas" 
            className="bg-white border border-slate-100 hover:border-[#7BB3D9] p-6 rounded-2xl shadow-sm flex items-center justify-between group transition-all"
          >
            <div className="flex gap-4 items-center">
              <div className="w-12 h-12 bg-slate-50 group-hover:bg-[#D6EBF7]/30 rounded-xl flex items-center justify-center text-slate-500 group-hover:text-[#4A90B8] transition-colors shrink-0">
                <BarChart3 className="w-6 h-6" />
              </div>
              <div className="space-y-0.5">
                <h3 className="text-sm font-black text-slate-800 uppercase tracking-tight">Ver Seguidores</h3>
                <p className="text-[11px] text-slate-400 font-bold uppercase tracking-wider">�sltimos 50 seguidores y métricas de visitas</p>
              </div>
            </div>
            <span className="text-slate-300 group-hover:text-[#4A90B8] transition-colors font-black">�?'</span>
          </Link>
        </div>

      </div>
    </DashboardLayout>
  );
}


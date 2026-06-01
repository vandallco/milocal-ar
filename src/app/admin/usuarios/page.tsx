import React from 'react';
import DashboardLayout from '@/components/shared/DashboardLayout';
import { prisma } from '@/lib/dal/catalog';
import { requireRole } from '@/lib/auth-helpers';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';

export const dynamic = 'force-dynamic';

export default async function AdminUsuariosPage() {
  await requireRole('ADMIN');

  const users = await prisma.userProfile.findMany({
    orderBy: { createdAt: 'desc' },
    take: 100,
    include: {
      province: true
    }
  });

  return (
    <DashboardLayout role="ADMIN" userName="Administrador">
      <div className="space-y-8 p-6">
        <header className="flex justify-between items-center">
          <div>
            <h1 className="text-4xl font-black text-[#00275B] tracking-tighter uppercase italic">
              Gestión de <span className="text-[#7CB9E8]">Usuarios</span>
            </h1>
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.3em] mt-2">
              Control Maestro de la Red MiLocal.Ar
            </p>
          </div>
          <div className="flex gap-4">
             <div className="bg-white border-2 border-slate-100 px-6 py-3 rounded-2xl shadow-sm">
                <span className="text-[10px] font-black text-slate-400 uppercase block mb-1">Total Usuarios</span>
                <span className="text-xl font-black text-[#00275B]">{users.length}</span>
             </div>
          </div>
        </header>

        <div className="bg-white rounded-[2.5rem] shadow-xl border border-slate-100 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 text-[10px] font-black text-slate-400 uppercase tracking-widest border-b border-slate-100">
                  <th className="px-8 py-6">Usuario / Comercio</th>
                  <th className="px-8 py-6">Rol</th>
                  <th className="px-8 py-6">Ubicación</th>
                  <th className="px-8 py-6">Estado</th>
                  <th className="px-8 py-6">Registro</th>
                  <th className="px-8 py-6 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {users.map((user) => (
                  <tr key={user.id} className="hover:bg-slate-50/50 transition-colors group">
                    <td className="px-8 py-6">
                      <div className="flex flex-col">
                        <span className="font-black text-[#00275B] text-sm group-hover:text-[#7CB9E8] transition-colors uppercase italic tracking-tight">
                          {user.storeName}
                        </span>
                        <span className="text-[10px] font-bold text-slate-400">
                          {user.whatsappNumber}
                        </span>
                      </div>
                    </td>
                    <td className="px-8 py-6">
                      <span className={`text-[9px] font-black px-3 py-1 rounded-full uppercase tracking-widest ${
                        user.role === 'ADMIN' ? 'bg-rose-100 text-rose-600' :
                        user.role === 'FABRICA' ? 'bg-emerald-100 text-emerald-600' :
                        user.role === 'MAYORISTA' ? 'bg-[#7CB9E8]/10 text-[#7CB9E8]' :
                        'bg-slate-100 text-slate-500'
                      }`}>
                        {user.role}
                      </span>
                    </td>
                    <td className="px-8 py-6">
                      <span className="text-xs font-bold text-slate-500">
                        {user.city} {user.province?.name ? `(${user.province.name})` : ''}
                      </span>
                    </td>
                    <td className="px-8 py-6">
                      <div className="flex items-center gap-2">
                        <span className={`w-2 h-2 rounded-full ${user.isActive ? 'bg-emerald-500' : 'bg-slate-300'}`}></span>
                        <span className="text-[10px] font-black uppercase tracking-widest text-slate-500">
                          {user.isActive ? 'Activo' : 'Inactivo'}
                        </span>
                      </div>
                    </td>
                    <td className="px-8 py-6">
                      <span className="text-xs font-bold text-slate-400">
                        {format(new Date(user.createdAt), 'dd MMM yyyy', { locale: es })}
                      </span>
                    </td>
                    <td className="px-8 py-6 text-right">
                      <button className="text-[10px] font-black text-[#7CB9E8] hover:text-[#00275B] uppercase tracking-widest cursor-pointer">
                        Detalles
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* ADVISORY */}
        <div className="bg-[#00275B] border border-slate-800 rounded-[2.5rem] p-8 flex items-center gap-6 text-white overflow-hidden relative shadow-2xl">
           <div className="absolute top-0 right-0 w-32 h-32 bg-[#7CB9E8]/10 blur-3xl rounded-full translate-x-1/2 -translate-y-1/2 pointer-events-none"></div>
            <div className="text-3xl">🛡️</div>
           <p className="text-[11px] font-bold text-slate-300 leading-relaxed italic max-w-3xl relative z-10">
              &quot;Sistema de Auditoría MiLocal.Ar: Cualquier cambio en los roles o estados de los usuarios queda registrado en el log de actividad global para cumplimiento de normativas de seguridad v12.0.&quot;
           </p>
        </div>
      </div>
    </DashboardLayout>
  );
}


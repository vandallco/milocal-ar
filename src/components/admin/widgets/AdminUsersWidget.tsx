"use client";

import React, { useState } from 'react';

interface AdminUsersWidgetProps {
  users: any[];
  onToggleActive: (userId: string, currentStatus: boolean) => Promise<void>;
  onPromote: (userId: string, role: string) => Promise<void>;
  loadingId: string | null;
}

/**
 * FIX-24a: Widget de Gestión de Usuarios para el Administrador
 */
export default function AdminUsersWidget({ users, onToggleActive, onPromote, loadingId }: AdminUsersWidgetProps) {
  const [searchQuery, setSearchQuery] = useState('');

  const filteredUsers = users.filter((u: any) => 
    u.storeName.toLowerCase().includes(searchQuery.toLowerCase()) || 
    u.whatsappNumber.includes(searchQuery)
  );

  return (
    <section className="bg-white border border-slate-100 rounded-[3rem] overflow-hidden shadow-sm animate-in fade-in">
       <div className="p-8 border-b border-slate-50 flex flex-col md:flex-row justify-between items-center gap-6">
          <div>
            <h3 className="text-xl font-black text-slate-900 uppercase">Gestión de Usuarios</h3>
            <p className="text-xs font-bold text-slate-400 uppercase mt-1">Moderar cuentas y asignar roles</p>
          </div>
          <div className="w-full md:w-96 relative">
            <input 
              type="text" 
              placeholder="Buscar por nombre o celular..." 
              className="w-full pl-12 pr-6 py-4 bg-slate-50 border border-slate-100 rounded-2xl outline-none focus:bg-white focus:border-slate-900 transition-all font-bold text-sm"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
            <span className="absolute left-4 top-1/2 -translate-y-1/2 text-xl">�Y"�</span>
          </div>
       </div>
       <div className="overflow-x-auto">
         <table className="w-full text-left">
            <thead>
              <tr className="bg-slate-50 text-slate-400 text-[10px] font-black uppercase tracking-widest border-b border-slate-100">
                <th className="px-8 py-5">Nombre / Razón Social</th>
                <th className="px-8 py-5">Rol Actual</th>
                <th className="px-8 py-5">Ubicación</th>
                <th className="px-8 py-5">Estado</th>
                <th className="px-8 py-5 text-right">Mesa de Acción</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {filteredUsers.map((user: any) => (
                <tr key={user.id} className="hover:bg-slate-50/50 transition-colors">
                  <td className="px-8 py-6">
                    <p className="font-black text-slate-900">{user.storeName}</p>
                    <p className="text-xs text-slate-400 font-bold">{user.whatsappNumber}</p>
                  </td>
                  <td className="px-8 py-6">
                    <span className={`px-3 py-1 rounded-full text-[9px] font-black uppercase tracking-widest ${
                      user.role === 'ADMIN' ? 'bg-slate-900 text-white' :
                      user.role === 'FABRICA' ? 'bg-[#7CB9E8]/10 text-[#7CB9E8]' :
                      user.role === 'MAYORISTA' ? 'bg-[#00275B]/10 text-[#00275B]' :
                      'bg-[#7CB9E8]/10 text-[#7CB9E8]'
                    }`}>
                      {user.role}
                    </span>
                  </td>
                  <td className="px-8 py-6">
                    <p className="text-sm font-bold text-slate-600">{user.city}</p>
                  </td>
                  <td className="px-8 py-6">
                    <div className="flex items-center gap-2">
                      <span className={`w-2 h-2 rounded-full ${user.isActive ? 'bg-[#7CB9E8]' : 'bg-rose-500'}`}></span>
                      <span className="text-[10px] font-black uppercase text-slate-500">{user.isActive ? 'Activo' : 'Suspendido'}</span>
                    </div>
                  </td>
                  <td className="px-8 py-6 text-right">
                    <div className="flex justify-end gap-2">
                      <button 
                        onClick={() => onToggleActive(user.id, user.isActive)}
                        disabled={loadingId === user.id}
                        className={`px-4 py-2 rounded-xl text-[9px] font-black uppercase tracking-widest transition-all ${user.isActive ? 'bg-rose-50 text-rose-600 hover:bg-rose-600 hover:text-white' : 'bg-emerald-50 text-emerald-600 hover:bg-emerald-600 hover:text-white'}`}
                      >
                        {loadingId === user.id ? '...' : user.isActive ? 'Suspender' : 'Reactivar'}
                      </button>
                      <div className="relative group">
                        <button className="px-4 py-2 bg-slate-900 text-white rounded-xl text-[9px] font-black uppercase tracking-widest">
                          Rol �s�
                        </button>
                        <div className="absolute right-0 bottom-full mb-2 hidden group-hover:block bg-white border border-slate-100 shadow-2xl rounded-2xl p-2 z-50 w-48">
                           {['MINORISTA', 'MAYORISTA', 'FABRICA'].map(r => (
                             <button 
                               key={r}
                               onClick={() => onPromote(user.id, r)}
                               className="w-full text-left px-4 py-3 hover:bg-slate-50 rounded-xl text-[10px] font-black text-slate-600 uppercase tracking-widest"
                             >
                               Pasar a {r}
                             </button>
                           ))}
                        </div>
                      </div>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
         </table>
       </div>
    </section>
  );
}


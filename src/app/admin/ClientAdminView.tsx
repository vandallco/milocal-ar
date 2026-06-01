"use client";

import React, { useState, useEffect } from 'react';
import { Switch } from '@/components/ui/switch';
import { toast } from 'sonner';

import { 
  toggleUserActive, 
  promoteUserRole, 
  reactivateSubscription, 
  resolveDispute 
} from '@/app/actions/admin';
import { 
  processVerification, 
  updateCategory, 
  setGlobalConfig, 
  seedGeography, 
  getAdminLogs, 
  cleanupOldLogs, 
  getFactories,
  getQualityStats,
  getIntelligenceData,
  generateIntegrationKey
} from '@/app/actions/admin-action';
import { 
  getSecurityAlerts, 
  toggleUserStatus, 
  detectAnomalies 
} from '@/app/actions/moderation';
import { 
  toggleProvinceStatus, 
  toggleCityStatus, 
  updateGeoAnnouncement, 
  setGeoLimit 
} from '@/app/actions/admin-geo-actions';
import { calculateNodeTrust } from '@/app/actions/audit-engine';
import { Role } from '@prisma/client';
import { isValidCUIT, formatCUIT } from '@/lib/cuit-validator';

// WIDGETS (Fase 7)
import AdminFinanceWidget from '@/components/admin/widgets/AdminFinanceWidget';
import AdminUsersWidget from '@/components/admin/widgets/AdminUsersWidget';
import AdminSystemWidget from '@/components/admin/widgets/AdminSystemWidget';

interface AdminDashboardData {
  revenueToday: number;
  totalSalesToday: number;
  ordersToday: number;
  historicalRevenue: number;
  historicalGMV: number;
  totalOrdersAllTime: number;
  mrr: number;
  salesLast7Days: { date: string; cpa: number; total: number; orders: number }[];
  usersByRole: { role: string; count: number }[];
  recentUsers: any[];
  totalUsers: number;
  topCities: { city: string; count: number }[];
  topProducts: { name: string; brand: string; units: number }[];
  topWholesalers: { name: string; city: string; total: number; orders: number }[];
  provinces: any[];
  inactiveWholesalers: any[];
  openDisputes: any[];
  openDisputesCount: number;
  inactiveWholesalersCount: number;
  pendingVerifications: any[];
  pendingVerificationsCount: number;
  globalCategories: any[];
  globalConfigs: Record<string, string>;
  recentLogs: any[];
  systemErrorsCount: number;
}

interface ClientAdminViewProps {
  data: AdminDashboardData;
}

const TabButton = ({ active, onClick, icon, label, badge }: { active: boolean, onClick: () => void, icon: string, label: string, badge?: number }) => (
  <button 
    onClick={onClick}
    className={`flex items-center gap-2 px-6 py-4 border-b-2 transition-all font-black text-[10px] uppercase tracking-[0.2em] whitespace-nowrap ${active ? 'border-[#7CB9E8] text-[#7CB9E8]' : 'border-transparent text-slate-400 hover:text-slate-600'}`}
  >
    <span>{icon}</span>
    {label}
    {badge ? <span className="ml-1 bg-rose-500 text-white px-2 py-0.5 rounded-full text-[8px]">{badge}</span> : null}
  </button>
);

export default function ClientAdminView({ data }: ClientAdminViewProps) {
  const [activeTab, setActiveTab] = useState<'finance' | 'users' | 'network' | 'provinces' | 'alerts' | 'system' | 'auditoria' | 'monetization' | 'factories' | 'quality' | 'intelligence' | 'integrations'>('finance');
  const [searchQuery, setSearchQuery] = useState('');
  const [loadingId, setLoadingId] = useState<string | null>(null);

  // Alerta Sonora para Errores Críticos
  useEffect(() => {
    if (data.systemErrorsCount > 0) {
      const audio = new Audio('https://assets.mixkit.co/active_storage/sfx/2869/2869-preview.mp3');
      audio.volume = 0.4;
      audio.play().catch(() => {});
    }
  }, [data.systemErrorsCount]);

  // Sincronizar tab con hash de la URL
  useEffect(() => {
    const handleHashChange = () => {
      const hash = window.location.hash.replace('#', '') as any;
      const validTabs = ['finance', 'users', 'network', 'provinces', 'alerts', 'system', 'auditoria', 'monetization', 'factories', 'quality', 'intelligence', 'integrations'];
      if (validTabs.includes(hash)) {
        setActiveTab(hash);
      }
    };

    // Inicializar
    handleHashChange();

    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  // Actualizar hash cuando cambia la tab internamente
  const handleTabChange = (tab: any) => {
    setActiveTab(tab);
    window.location.hash = tab;
  };

  const handleToggleActive = async (userId: string, currentStatus: boolean) => {
    setLoadingId(userId);
    try {
      await toggleUserActive(userId, !currentStatus);
    } catch (e) {
      toast.error("Error al cambiar estado");
    } finally {
      setLoadingId(null);
    }
  };

  const handlePromote = async (userId: string, role: string) => {
    const newRole = Role[role as keyof typeof Role];
    if (confirm(`¿Promover usuario a ${role}?`)) {
      setLoadingId(userId);
      try {
        await promoteUserRole(userId, newRole);
      } catch (e) {
        toast.error("Error al promover usuario");
      } finally {
        setLoadingId(null);
      }
    }
  };

  const filteredUsers = data.recentUsers?.filter((u: any) => 
    u.storeName.toLowerCase().includes(searchQuery.toLowerCase()) || 
    u.whatsappNumber.includes(searchQuery)
  ) || [];

  return (
    <div className="max-w-7xl mx-auto pb-20">
        
        <header className="mb-8 md:mb-10 pt-4 md:pt-6 px-4">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6 bg-white p-5 md:p-8 rounded-[2rem] md:rounded-[3rem] shadow-sm border border-slate-100">
            <div className="flex items-center gap-4 md:gap-5">
              <div className="w-14 h-14 md:w-16 md:h-16 bg-[#00275B] rounded-2xl md:rounded-3xl flex items-center justify-center text-2xl md:text-3xl shadow-xl shadow-[#00275B]/20 flex-shrink-0">⚔️</div>
              <div>
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Centro de Comando Central</p>
                <h1 className="text-xl md:text-2xl lg:text-3xl font-black text-slate-900 tracking-tight italic">MiLocal<span className="text-[#FF5C39]">.Ar</span> <span className="text-[#00275B]">WAR ROOM</span></h1>
                <p className="text-[10px] font-black text-[#7CB9E8] uppercase tracking-widest mt-1 flex items-center gap-2">
                   <span className="w-2 h-2 rounded-full bg-[#7CB9E8] animate-pulse"></span>
                   SISTEMA EN VIVO �?� {new Date().toLocaleDateString('es-AR')}
                </p>
              </div>
            </div>
            
            <div className="flex items-center justify-between sm:justify-start gap-6 w-full md:w-auto pt-4 md:pt-0 border-t md:border-none border-slate-100">
              <div className="text-right pr-6 border-r border-slate-200 flex-1 sm:flex-initial">
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">CPA Proyectado (Mes)</p>
                <p className="font-black text-slate-900 text-xl md:text-2xl tracking-tighter">${(data.revenueToday * 30).toLocaleString('es-AR')}</p>
              </div>
              <div className="text-right flex-1 sm:flex-initial">
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Usuarios Totales</p>
                <p className="font-black text-[#7CB9E8] text-xl md:text-2xl tracking-tighter">{data.totalUsers}</p>
              </div>
            </div>
          </div>
        </header>

        {/* NAVEGACI�"N TABS */}
        <nav className="flex overflow-x-auto px-4 border-b border-slate-200 mb-8 scrollbar-hide">
          <TabButton active={activeTab === 'finance'} onClick={() => handleTabChange('finance')} icon="💰" label="Finanzas" />
          <TabButton active={activeTab === 'users'} onClick={() => handleTabChange('users')} icon="👥" label="Usuarios" />
          <TabButton active={activeTab === 'network'} onClick={() => handleTabChange('network')} icon="🌐" label="Red" />
          <TabButton active={activeTab === 'provinces'} onClick={() => handleTabChange('provinces')} icon="🗺️" label="Provincias" />
          <TabButton active={activeTab === 'alerts'} onClick={() => handleTabChange('alerts')} icon="🚨" label="Alertas" badge={data.openDisputesCount} />
          <TabButton active={activeTab === 'system'} onClick={() => handleTabChange('system')} icon="🖥️" label="Sistema" />
          <TabButton active={activeTab === 'auditoria'} onClick={() => handleTabChange('auditoria')} icon="📋" label="Logs" badge={data.systemErrorsCount > 0 ? data.systemErrorsCount : undefined} />
          <TabButton active={activeTab === 'monetization'} onClick={() => handleTabChange('monetization')} icon="💳" label="Cobros" />
          <TabButton active={activeTab === 'factories'} onClick={() => handleTabChange('factories')} icon="🏭" label="Fábricas" />
          <TabButton active={activeTab === 'quality'} onClick={() => handleTabChange('quality')} icon="🛡️" label="Calidad" />
          <TabButton active={activeTab === 'intelligence'} onClick={() => handleTabChange('intelligence')} icon="🧠" label="Inteligencia" />
          <TabButton active={activeTab === 'integrations'} onClick={() => handleTabChange('integrations')} icon="🔌" label="Conectores" />
        </nav>

        <div className="px-4">
          
          {/* 1. SECCI�"N FINANZAS (MODULARIZADA) */}
          {activeTab === 'finance' && (
            <AdminFinanceWidget 
              revenueToday={data.revenueToday}
              totalSalesToday={data.totalSalesToday}
              ordersToday={data.ordersToday}
              historicalRevenue={data.historicalRevenue}
              mrr={data.mrr}
              salesLast7Days={data.salesLast7Days}
            />
          )}

          {/* 2. SECCI�"N USUARIOS (MODULARIZADA) */}
          {activeTab === 'users' && (
            <AdminUsersWidget 
              users={data.recentUsers}
              onToggleActive={handleToggleActive}
              onPromote={handlePromote}
              loadingId={loadingId}
            />
          )}

          {/* 3. SECCI�"N RED */}
          {activeTab === 'network' && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
               
               {/* TOP PRODUCTOS */}
               <div className="bg-white border border-slate-100 p-8 rounded-[2.5rem] shadow-sm">
                  <h3 className="text-sm font-black text-slate-900 uppercase tracking-widest mb-6">�Y"� Productos Líderes</h3>
                  <div className="space-y-6">
                    {data.topProducts.map((p: any, i: number) => (
                      <div key={i} className="flex items-center gap-4">
                        <span className="w-8 h-8 flex items-center justify-center bg-slate-100 rounded-xl font-black text-[10px] text-slate-400">{i+1}</span>
                        <div className="flex-1">
                          <p className="font-black text-slate-900 text-sm">{p.name}</p>
                          <p className="text-[10px] text-slate-400 font-bold uppercase">{p.brand}</p>
                        </div>
                        <p className="font-black text-[#7CB9E8] text-lg">{p.units}</p>
                      </div>
                    ))}
                  </div>
               </div>

               {/* TOP MAYORISTAS */}
               <div className="bg-slate-950 text-white p-8 rounded-[2.5rem] shadow-xl col-span-1 lg:col-span-2">
                  <h3 className="text-sm font-black text-[#7CB9E8] uppercase tracking-widest mb-6">�Y�? Jugadores de �?lite (Mayoristas)</h3>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left">
                      <thead>
                        <tr className="text-white/30 text-[9px] font-black uppercase tracking-widest border-b border-white/10">
                          <th className="pb-4">Mayorista</th>
                          <th className="pb-4">Ciudad</th>
                          <th className="pb-4 text-right">Pedidos</th>
                          <th className="pb-4 text-right">GMV Generado</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/5">
                        {data.topWholesalers.map((w: any, i: number) => (
                          <tr key={i} className="group hover:bg-white/5 transition-colors">
                            <td className="py-4 font-black text-sm group-hover:text-[#7CB9E8] transition-colors">{w.name}</td>
                            <td className="py-4 text-xs text-white/40">{w.city}</td>
                            <td className="py-4 text-right font-bold text-sm">{w.orders}</td>
                            <td className="py-4 text-right font-black text-[#7CB9E8]">${w.total.toLocaleString()}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
               </div>

               {/* TOP CIUDADES */}
               <div className="bg-white border border-slate-100 p-8 rounded-[2.5rem] shadow-sm">
                  <h3 className="text-sm font-black text-slate-900 uppercase tracking-widest mb-6">�Y"� Nodos Calientes (Ciudades)</h3>
                  <div className="space-y-4">
                    {data.topCities.map((c: any, i: number) => {
                      const maxCount = Math.max(...data.topCities.map((x: any) => x.count), 1);
                      const width = (c.count / maxCount) * 100;
                      return (
                        <div key={i} className="space-y-2">
                          <div className="flex justify-between items-center text-[10px] font-black uppercase">
                            <span className="text-slate-900">{i+1}. {c.city}</span>
                            <span className="text-[#7CB9E8]">{c.count} PEDIDOS</span>
                          </div>
                          <div className="w-full h-1.5 bg-slate-50 rounded-full overflow-hidden">
                             <div className="h-full bg-[#7CB9E8] rounded-full transition-all duration-1000" style={{ width: `${width}%` }}></div>
                          </div>
                        </div>
                      )
                    })}
                  </div>
               </div>
            </div>
          )}

           {/* 4. SECCI�"N ALERTAS */}
           {activeTab === 'alerts' && (
             <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
               {/* DISPUTAS ABIERTAS */}
               <section className="bg-white border-2 border-amber-100 rounded-[3rem] p-8 shadow-sm col-span-2">
                  <h2 className="text-lg font-black text-slate-900 mb-8 flex items-center gap-3">
                    <span className="bg-amber-100 text-amber-600 w-10 h-10 rounded-2xl flex items-center justify-center">�s-️</span>
                    DISPUTAS EN CURSO
                  </h2>
                  <div className="space-y-4">
                    {data.openDisputes?.length === 0 ? (
                      <p className="text-center py-10 text-slate-300 font-bold uppercase text-[10px]">Red sin conflictos reportados ño"</p>
                    ) : (
                      data.openDisputes?.map((d: any) => (
                        <div key={d.id} className="bg-amber-50 border border-amber-100 p-5 rounded-[2rem] space-y-4">
                           {/* ... content ... */}
                        </div>
                      ))
                    )}
                  </div>
               </section>
             </div>
           )}




           {/* 9. GESTI�"N DE PROVINCIAS */}
           {activeTab === 'provinces' && (
              <ProvincesAdminView initialProvinces={data.provinces} />
           )}

          {/* 5. SECCI�"N SISTEMA (MODULARIZADA) */}
          {activeTab === 'system' && (
            <AdminSystemWidget globalConfigs={data.globalConfigs} />
          )}

          {activeTab === 'auditoria' && (
            <ActivityLogsView initialLogs={data.recentLogs} />
          )}

          {/* 11. M�"DULO DE MONETIZACI�"N (Paso 1) */}
          {activeTab === 'integrations' && (
             <IntegrationsAdminView />
          )}
          {activeTab === 'intelligence' && (
             <IntelligenceAdminView />
          )}
          {activeTab === 'quality' && (
             <QualityControlAdminView />
          )}
          {activeTab === 'factories' && (
             <FactoriesAdminView />
          )}
          {activeTab === 'monetization' && (
             <MonetizationAdminView initialConfigs={data.globalConfigs} />
          )}

          {/* 10.  */}
          {}
      </div>
    </div>
  );
}


function ActivityLogsView({ initialLogs }: { initialLogs: any[] }) {
  const [logs, setLogs] = useState(initialLogs);
  const [errors, setErrors] = useState<any[]>([]);
  const [viewMode, setViewMode] = useState<'activity' | 'errors'>('activity');
  const [isLoadingErrors, setIsLoadingErrors] = useState(false);

  const loadErrors = async () => {
    setIsLoadingErrors(true);
    try {
      const { getSystemErrors } = await import("@/app/actions/system-error-actions");
      const errs = await getSystemErrors();
      setErrors(errs);
    } catch (e) {
      console.error(e);
    } finally {
      setIsLoadingErrors(false);
    }
  };

  const clearErrors = async () => {
    if (!confirm("¿Seguro que deseas limpiar todos los errores?")) return;
    try {
      const { clearSystemErrors } = await import("@/app/actions/system-error-actions");
      await clearSystemErrors();
      setErrors([]);
      toast.success("Errores eliminados");
    } catch (e) {
      toast.error("Error al limpiar");
    }
  };

  useEffect(() => {
    if (viewMode === 'errors') loadErrors();
  }, [viewMode]);

  return (
    <div className="space-y-8 animate-in fade-in duration-700">
      <div className="bg-slate-900 p-10 rounded-[3rem] text-white flex justify-between items-center">
        <div>
          <h2 className="text-3xl font-black uppercase tracking-tighter italic">Mesa de <span className="text-[#7CB9E8]">Control de Logs</span></h2>
          <p className="text-[#7CB9E8] font-black uppercase text-[10px] mt-2 tracking-widest">Auditoría Técnica y Operativa</p>
        </div>
        <div className="flex bg-slate-800 p-1.5 rounded-2xl gap-2">
           <button 
             onClick={() => setViewMode('activity')}
             className={`px-6 py-3 rounded-xl text-[10px] font-black uppercase transition-all ${viewMode === 'activity' ? 'bg-white text-slate-900 shadow-xl' : 'text-slate-400 hover:text-white'}`}
           >
             Actividad
           </button>
           <button 
             onClick={() => setViewMode('errors')}
             className={`px-6 py-3 rounded-xl text-[10px] font-black uppercase transition-all ${viewMode === 'errors' ? 'bg-rose-500 text-white shadow-xl' : 'text-slate-400 hover:text-white'}`}
           >
             Errores Técnicos
           </button>
        </div>
      </div>

      <div className="bg-white rounded-[3rem] border border-slate-100 shadow-sm overflow-hidden">
        {viewMode === 'activity' ? (
          <div className="divide-y divide-slate-50">
            {logs.map((log, i) => (
              <div key={i} className="p-6 flex items-center justify-between hover:bg-slate-50 transition-colors">
                <div className="flex items-center gap-4">
                  <div className="w-10 h-10 bg-slate-100 rounded-xl flex items-center justify-center font-black text-slate-500 text-xs">
                    {log.userRole?.charAt(0)}
                  </div>
                  <div>
                    <p className="text-xs font-black text-slate-900 uppercase">{log.action}</p>
                    <p className="text-[10px] font-bold text-slate-400 uppercase">{log.user?.storeName} �?� {log.entity}</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-[10px] font-black text-slate-300">{new Date(log.createdAt).toLocaleString()}</p>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="p-10 space-y-6">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-sm font-black text-slate-900 uppercase tracking-widest">Registros de Excepciones del Sistema</h3>
              <button 
                onClick={clearErrors}
                className="bg-rose-50 text-rose-600 px-6 py-3 rounded-xl text-[9px] font-black uppercase hover:bg-rose-500 hover:text-white transition-all"
              >
                Limpiar Historial
              </button>
            </div>
            {isLoadingErrors ? (
              <div className="py-20 text-center text-slate-300 font-black animate-pulse">CARGANDO EXCEPCIONES...</div>
            ) : errors.length === 0 ? (
              <div className="py-20 text-center text-slate-300 font-black uppercase italic">No se detectaron errores en las últimas 24hs ño"</div>
            ) : (
              <div className="space-y-4">
                {errors.map((err, i) => (
                  <div key={i} className="bg-rose-50 p-6 rounded-2xl border border-rose-100 group">
                    <div className="flex justify-between items-start mb-2">
                       <span className="bg-rose-500 text-white px-3 py-1 rounded-lg text-[9px] font-black uppercase">CRITICAL ERROR</span>
                       <span className="text-[10px] font-black text-rose-300">{new Date(err.createdAt).toLocaleString()}</span>
                    </div>
                    <p className="text-xs font-black text-rose-900 mb-2">{err.message}</p>
                    <p className="text-[9px] font-mono font-bold text-rose-400 bg-white/50 p-3 rounded-xl break-all">{err.path}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}


function MonetizationAdminView({ initialConfigs }: { initialConfigs: Record<string, string> }) {
  const [configs, setConfigs] = React.useState(initialConfigs || {});
  const [isSaving, setIsSaving] = React.useState<string | null>(null);

  const handleUpdate = async (key: string, value: string) => {
    setIsSaving(key);
    try {
      await setGlobalConfig(key, value);
      setConfigs({ ...configs, [key]: value });
    } catch (e) {
      toast.error('Error al guardar configuración');
    } finally {
      setIsSaving(null);
    }
  };

  const monetizationSchemes = [
    { title: 'Comisiones', icon: '💰', fields: [
      { key: 'COMMISSION_SMALL', label: 'Venta < $30k' },
      { key: 'COMMISSION_LARGE', label: 'Venta > $30k' },
      { key: 'PLATFORM_COMMISSION_PERCENT', label: 'Comisión %' }
    ]},
    { title: 'Billetera', icon: '💳', fields: [
      { key: 'SUBSCRIPTION_WHOLESALER_MONTHLY', label: 'Prepago Mayorista' },
      { key: 'SUBSCRIPTION_FACTORY_MONTHLY', label: 'Prepago Fábrica' },
      { key: 'LOW_BALANCE_THRESHOLD', label: 'Umbral Alerta Saldo' }
    ]}
  ];

  return (
    <div className="space-y-8 animate-in fade-in duration-700">
      <div className="bg-slate-950 p-10 rounded-[3rem] text-white">
        <h2 className="text-3xl font-black uppercase tracking-tighter italic">Monetización y <span className="text-[#7CB9E8]">Billetera</span></h2>
        <p className="text-[#7CB9E8] font-black uppercase text-[10px] mt-2 tracking-widest">Control Maestro de Ingresos y Fee de Red</p>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {monetizationSchemes.map((s, i) => (
          <div key={i} className="bg-white p-8 rounded-[2.5rem] border-2 border-slate-100 shadow-sm hover:border-[#7CB9E8]/20 transition-all">
            <h3 className="text-sm font-black mb-8 uppercase tracking-widest flex items-center gap-2">
              <span className="text-xl">{s.icon}</span> {s.title}
            </h3>
            <div className="space-y-6">
              {s.fields.map(f => (
                <div key={f.key} className="space-y-2">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{f.label}</label>
                  <div className="flex gap-2">
                    <input 
                      className="flex-1 bg-slate-50 border border-slate-100 p-4 rounded-xl font-black text-xs outline-none focus:bg-white focus:border-slate-900 transition-all" 
                      value={configs[f.key] || ''} 
                      onChange={(e) => setConfigs({...configs, [f.key]: e.target.value})} 
                    />
                    <button 
                      onClick={() => handleUpdate(f.key, configs[f.key])} 
                      className="bg-slate-900 text-white px-6 rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-[#7CB9E8] transition-all active:scale-95"
                    >
                      {isSaving === f.key ? '...' : 'Guardar'}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function FactoriesAdminView() {
  const [factories, setFactories] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getFactories().then(res => {
      if (res.success) setFactories(res.data);
      setLoading(false);
    });
  }, []);

  return (
    <div className="space-y-6 md:space-y-8 animate-in fade-in duration-700">
      <div className="bg-slate-900 p-6 md:p-10 rounded-[2rem] md:rounded-[3rem] text-white">
        <h2 className="text-2xl md:text-3xl font-black uppercase tracking-tighter italic">Gestión de <span className="text-[#7CB9E8]">Fábricas</span></h2>
        <p className="text-[#7CB9E8] font-black uppercase text-[10px] mt-2 tracking-widest">Nodos Maestros de Producción</p>
      </div>
      
      <div className="bg-white border border-slate-100 rounded-[2rem] md:rounded-[3rem] overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left min-w-[700px]">
            <thead>
              <tr className="bg-slate-50 text-slate-400 text-[10px] font-black uppercase tracking-widest border-b border-slate-100">
                <th className="px-6 md:px-8 py-4 md:py-5">Fábrica</th>
                <th className="px-6 md:px-8 py-4 md:py-5">Ubicación</th>
                <th className="px-6 md:px-8 py-4 md:py-5">Catálogo</th>
                <th className="px-6 md:px-8 py-4 md:py-5">Lotes</th>
                <th className="px-6 md:px-8 py-4 md:py-5 text-right">Acción</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {loading ? (
                <tr><td colSpan={5} className="p-20 text-center font-black text-slate-300 uppercase italic">Cargando Nodos...</td></tr>
              ) : factories.map(f => (
                <tr key={f.id} className="hover:bg-slate-50/50 transition-colors">
                  <td className="px-6 md:px-8 py-4 md:py-6">
                    <p className="font-black text-slate-900 uppercase text-sm">{f.storeName}</p>
                    <p className="text-[10px] text-slate-400 font-bold uppercase">{f.whatsappNumber}</p>
                  </td>
                  <td className="px-6 md:px-8 py-4 md:py-6 text-sm font-bold text-slate-600 uppercase">{f.city}</td>
                  <td className="px-6 md:px-8 py-4 md:py-6">
                     <span className="bg-[#F0F7FF] text-[#7CB9E8] px-3 py-1 rounded-full text-[10px] font-black uppercase">{f._count.manufacturedProducts} SKU</span>
                  </td>
                  <td className="px-6 md:px-8 py-4 md:py-6">
                     <span className="bg-emerald-50 text-emerald-600 px-3 py-1 rounded-full text-[10px] font-black uppercase">ACTIVO</span>
                  </td>
                  <td className="px-6 md:px-8 py-4 md:py-6 text-right">
                    <button className="text-[10px] font-black text-[#7CB9E8] uppercase tracking-widest hover:underline min-h-[44px] px-2">Ver Perfil</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function QualityControlAdminView() {
  const [stats, setStats] = useState<any>(null);

  useEffect(() => {
    getQualityStats().then(res => {
      if (res.success) setStats(res.data);
    });
  }, []);

  return (
    <div className="space-y-8 animate-in fade-in duration-700">
      <div className="bg-emerald-950 p-10 rounded-[3rem] text-white">
        <h2 className="text-3xl font-black uppercase tracking-tighter italic">Salud y <span className="text-emerald-400">Calidad</span> de Red</h2>
        <p className="text-emerald-400 font-black uppercase text-[10px] mt-2 tracking-widest">NPS y Métricas de Retención</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        <div className="bg-white p-10 rounded-[3rem] border border-slate-100 shadow-sm text-center">
           <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-4">Nivel de Satisfacción (NPS)</p>
           <p className="text-7xl font-black text-emerald-600 tracking-tighter italic">{stats?.nps || '...'}<span className="text-2xl">%</span></p>
           <p className="text-[10px] font-bold text-slate-400 mt-4 uppercase">Basado en resolución de disputas</p>
        </div>
        <div className="bg-white p-10 rounded-[3rem] border border-slate-100 shadow-sm text-center">
           <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-4">Fugas (Churn Risk)</p>
           <p className="text-7xl font-black text-rose-500 tracking-tighter italic">{stats?.inactiveCount || '...'}</p>
           <p className="text-[10px] font-bold text-slate-400 mt-4 uppercase">Usuarios inactivos (+7 días)</p>
        </div>
        <div className="bg-white p-10 rounded-[3rem] border border-slate-100 shadow-sm text-center">
           <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-4">Resolución de Conflictos</p>
           <p className="text-7xl font-black text-[#7CB9E8] tracking-tighter italic">{stats ? Math.round(stats.disputeResolutionRate * 100) : '...'}<span className="text-2xl">%</span></p>
           <p className="text-[10px] font-bold text-slate-400 mt-4 uppercase">Tasa de cierre de tickets</p>
        </div>
      </div>
    </div>
  );
}

function IntelligenceAdminView() {
  const [data, setData] = useState<any>(null);

  useEffect(() => {
    getIntelligenceData().then(res => {
      if (res.success) setData(res.data);
    });
  }, []);

  return (
    <div className="space-y-8 animate-in fade-in duration-700">
      <div className="bg-[#00275B] p-10 rounded-[3rem] text-white">
        <h2 className="text-3xl font-black uppercase tracking-tighter italic">Inteligencia de <span className="text-[#7CB9E8]">Demanda</span></h2>
        <p className="text-[#7CB9E8] font-black uppercase text-[10px] mt-2 tracking-widest">Predicciones Basadas en Datos</p>
      </div>

      <div className="bg-white p-10 rounded-[3rem] border border-slate-100 shadow-sm">
         <h3 className="text-sm font-black text-slate-900 uppercase tracking-widest mb-8">�Y"� Top 10 Categorías con Mayor Demanda</h3>
         <div className="space-y-4">
            {data?.topCategories?.map((cat: any, i: number) => {
              const max = Math.max(...data.topCategories.map((c: any) => c._sum.quantity), 1);
              const width = (cat._sum.quantity / max) * 100;
              return (
                <div key={i} className="space-y-2">
                  <div className="flex justify-between items-center text-[10px] font-black uppercase">
                    <span className="text-slate-600">ID PRODUCTO: {cat.productId.slice(-8)}</span>
                    <span className="text-[#7CB9E8]">{cat._sum.quantity} UNIDADES</span>
                  </div>
                  <div className="w-full h-2 bg-slate-50 rounded-full">
                    <div className="h-full bg-[#FF5C39] rounded-full transition-all duration-1000" style={{ width: `${width}%` }}></div>
                  </div>
                </div>
              );
            })}
         </div>
      </div>
    </div>
  );
}

function IntegrationsAdminView() {
  const [apiKey, setApiKey] = useState<string | null>(null);
  const [name, setName] = useState('');

  const handleGenerate = async () => {
    if (!name) { toast.error("Poner nombre al conector"); return; }
    const res = await generateIntegrationKey(name);
    if (res.success && res.key) setApiKey(res.key);
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-700">
      <div className="bg-slate-800 p-10 rounded-[3rem] text-white">
        <h2 className="text-3xl font-black uppercase tracking-tighter italic">Centro de <span className="text-emerald-400">Conectores</span></h2>
        <p className="text-emerald-400 font-black uppercase text-[10px] mt-2 tracking-widest">API y Puentes Externos</p>
      </div>

      <div className="max-w-xl bg-white p-10 rounded-[3rem] border border-slate-100 shadow-sm space-y-6">
        <h3 className="text-sm font-black text-slate-900 uppercase tracking-widest mb-4">�Y"O Generar Nueva Llave de Integración</h3>
        <div className="space-y-4">
           <input 
             className="w-full bg-slate-50 border p-4 rounded-xl font-black text-xs uppercase" 
             placeholder="NOMBRE DEL CONECTOR (E.G. SAP_MAYORISTA_X)" 
             value={name} 
             onChange={(e) => setName(e.target.value)} 
           />
           <button 
             onClick={handleGenerate}
             className="w-full bg-slate-900 text-white font-black py-5 rounded-2xl text-[10px] uppercase tracking-widest hover:bg-emerald-500 transition-all"
           >
             Generar API Key
           </button>
        </div>

        {apiKey && (
          <div className="p-6 bg-emerald-50 border-2 border-dashed border-emerald-200 rounded-2xl">
             <p className="text-[9px] font-black text-emerald-600 uppercase mb-2">LLAVE GENERADA (C�"PIALA AHORA):</p>
             <code className="text-xs font-mono font-black break-all">{apiKey}</code>
          </div>
        )}
      </div>
    </div>
  );
}

function ProvincesAdminView({ initialProvinces }: { initialProvinces: any[] }) {
  const [provinces, setProvinces] = useState(initialProvinces);

  const handleToggleProv = async (id: string, current: boolean) => {
    const res = await toggleProvinceStatus(id, !current);
    if (res.success) {
      setProvinces(provinces.map(p => p.id === id ? { ...p, active: !current } : p));
    }
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-700">
      <div className="bg-[#173451] p-10 rounded-[3rem] text-white">
        <h2 className="text-3xl font-black uppercase tracking-tighter italic">Rollout <span className="text-[#7CB9E8]">Geográfico</span></h2>
        <p className="text-[#7CB9E8] font-black uppercase text-[10px] mt-2 tracking-widest">Activación Quirúrgica por Provincia</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {provinces.map(p => (
          <div key={p.id} className={`p-8 rounded-[2.5rem] border-2 transition-all ${p.active ? 'bg-white border-slate-100 shadow-sm' : 'bg-slate-50 border-dashed border-slate-200 opacity-60'}`}>
            <div className="flex justify-between items-start mb-6">
               <div>
                  <h3 className="font-black text-slate-900 uppercase text-sm tracking-tight">{p.name}</h3>
                  <p className="text-[10px] font-bold text-slate-400 uppercase">{p.userCount} Usuarios registrados</p>
               </div>
               <Switch 
                 checked={p.active} 
                 onCheckedChange={() => handleToggleProv(p.id, p.active)} 
               />
            </div>
            
            <div className="grid grid-cols-3 gap-2">
               <div className="text-center p-2 bg-slate-50 rounded-xl">
                  <p className="text-[8px] font-black text-slate-400 uppercase">M</p>
                  <p className="text-xs font-black text-slate-900">{p.sellerCount}</p>
               </div>
               <div className="text-center p-2 bg-slate-50 rounded-xl">
                  <p className="text-[8px] font-black text-slate-400 uppercase">F</p>
                  <p className="text-xs font-black text-slate-900">{p.factoryCount}</p>
               </div>
               <div className="text-center p-2 bg-slate-50 rounded-xl">
                  <p className="text-[8px] font-black text-slate-400 uppercase">K</p>
                  <p className="text-xs font-black text-slate-900">{p.retailerCount}</p>
               </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}




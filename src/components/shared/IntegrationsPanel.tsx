'use client';

import React, { useState, useEffect } from 'react';
import { toast } from 'sonner';
import ConfirmDialog from '@/components/shared/ConfirmDialog';
import {
  getMyIntegrations,
  createIntegration,
  updateIntegration,
  toggleIntegration,
  deleteIntegration,
  triggerManualSync,
} from '@/app/actions/integrations';

// �"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?
// Catálogo de plataformas soportadas
// �"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?
const PLATFORMS = [
  {
    id: 'WOOCOMMERCE',
    name: 'WooCommerce',
    icon: '�Y>�️',
    color: 'from-purple-500 to-purple-700',
    description: 'Sincronizá tu tienda WordPress/WooCommerce con MiLocal.Ar',
    fields: ['storeUrl', 'apiKey', 'apiSecret'],
    docs: 'https://woocommerce.com/document/woocommerce-rest-api/'
  },
  {
    id: 'TIENDA_NUBE',
    name: 'Tienda Nube',
    icon: '�~�️',
    color: 'from-[#7CB9E8] to-[#00275B]',
    description: 'Conectá tu Tienda Nube para sincronizar stock y pedidos',
    fields: ['storeUrl', 'apiKey'],
    docs: 'https://tiendanube.github.io/api-documentation/'
  },
  {
    id: 'VTEX',
    name: 'VTEX',
    icon: '�s�',
    color: 'from-rose-500 to-red-600',
    description: 'Integración VTEX IO �?" Gestión de catálogos y pedidos enterprise',
    fields: ['storeUrl', 'apiKey', 'apiSecret'],
    docs: 'https://developers.vtex.com/'
  },
  {
    id: 'SHOPIFY',
    name: 'Shopify',
    icon: '�YY�',
    color: 'from-emerald-500 to-green-600',
    description: 'Sincronizá tu tienda Shopify con tu catálogo mayorista',
    fields: ['storeUrl', 'apiKey'],
    docs: 'https://shopify.dev/api/admin-rest'
  },
  {
    id: 'MERCADOLIBRE',
    name: 'MercadoLibre',
    icon: '🛒',
    color: 'from-yellow-400 to-amber-500',
    description: 'Publicaciones y stock desde MercadoLibre a tu kiosco mayorista',
    fields: ['apiKey'],
    docs: 'https://developers.mercadolibre.com/'
  },
  {
    id: 'CUSTOM',
    name: 'Sistema Propio / API Custom',
    icon: '�Y"O',
    color: 'from-slate-600 to-slate-800',
    description: 'Integrá cualquier sistema con nuestro webhook estándar (REST + HMAC)',
    fields: ['webhookUrl', 'webhookSecret'],
    docs: '/api/webhooks/connector'
  },
];

const FIELD_LABELS: Record<string, string> = {
  storeUrl: 'URL de la Tienda',
  apiKey: 'API Key / Token',
  apiSecret: 'API Secret',
  webhookUrl: 'URL del Webhook (tu sistema)',
  webhookSecret: 'Webhook Secret (HMAC)',
};

interface Integration {
  id: string;
  platform: string;
  displayName?: string;
  storeUrl?: string;
  apiKey?: string;
  isActive: boolean;
  syncEnabled: boolean;
  lastSyncAt?: string;
  lastSyncError?: string;
}

export default function IntegrationsPanel() {
  const [integrations, setIntegrations] = useState<Integration[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [selectedPlatform, setSelectedPlatform] = useState<typeof PLATFORMS[0] | null>(null);
  const [formData, setFormData] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [syncing, setSyncing] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'configured' | 'add'>('configured');
  const [deleteIntegrationId, setDeleteIntegrationId] = useState<string | null>(null);

  useEffect(() => {
    loadIntegrations();
  }, []);

  const loadIntegrations = async () => {
    setLoading(true);
    const res = await getMyIntegrations();
    if (res.success) setIntegrations(res.data);
    setLoading(false);
  };

  const handleCreate = async () => {
    if (!selectedPlatform) return;
    setSaving(true);
    try {
      const res = await createIntegration({
        platform: selectedPlatform.id,
        displayName: formData.displayName || selectedPlatform.name,
        apiKey: formData.apiKey,
        apiSecret: formData.apiSecret,
        storeUrl: formData.storeUrl,
        webhookUrl: formData.webhookUrl,
        webhookSecret: formData.webhookSecret,
      });
      if (res.success) {
        await loadIntegrations();
        setShowForm(false);
        setSelectedPlatform(null);
        setFormData({});
        setActiveTab('configured');
      } else {
        toast.error(res.error || 'Ocurrió un error al crear la integración.');
      }
    } finally {
      setSaving(false);
    }
  };

  const handleToggle = async (id: string, current: boolean) => {
    await toggleIntegration(id, !current);
    await loadIntegrations();
  };

  const handleDelete = (id: string) => {
    setDeleteIntegrationId(id);
  };

  const confirmDelete = async () => {
    if (!deleteIntegrationId) return;
    const id = deleteIntegrationId;
    setDeleteIntegrationId(null);
    await deleteIntegration(id);
    await loadIntegrations();
    toast.success('Integración eliminada correctamente.');
  };

  const handleSync = async (id: string) => {
    setSyncing(id);
    const res = await triggerManualSync(id);
    if (res.success) toast.success(res.message);
    else toast.error(res.error || 'Ocurrió un error al sincronizar.');
    setSyncing(null);
    await loadIntegrations();
  };

  const getPlatformMeta = (platformId: string) =>
    PLATFORMS.find(p => p.id === platformId);

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      {/* HEADER */}
      <div className="bg-slate-950 rounded-[3rem] p-10 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 bg-[#7CB9E8]/10 rounded-full -mr-32 -mt-32 blur-3xl" />
        <div className="relative z-10 flex flex-col md:flex-row justify-between items-center gap-6">
          <div>
            <div className="inline-flex items-center gap-2 bg-white/5 border border-white/10 px-4 py-2 rounded-full text-[10px] font-black uppercase tracking-[0.3em] text-[#7CB9E8] mb-4">
              �Y"O Connector Hub v1.0
            </div>
            <h2 className="text-3xl font-black text-white tracking-tighter">Conectores Externos</h2>
            <p className="text-[#7CB9E8]/60 text-[10px] font-bold uppercase tracking-widest mt-2">
              Sincronizá tu stock y pedidos con cualquier sistema externo
            </p>
          </div>
          <button
            onClick={() => { setActiveTab('add'); setShowForm(true); }}
            className="bg-white text-slate-950 px-8 py-4 rounded-2xl font-black text-[10px] uppercase tracking-widest hover:bg-[#7CB9E8] transition-all active:scale-95 whitespace-nowrap"
          >
            + Agregar Conector
          </button>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-3 gap-4 mt-8 relative z-10">
          <div className="bg-white/5 border border-white/10 rounded-2xl p-4 text-center">
            <p className="text-2xl font-black text-white">{integrations.length}</p>
            <p className="text-[9px] font-black text-white/40 uppercase tracking-widest mt-1">Conectores</p>
          </div>
          <div className="bg-white/5 border border-white/10 rounded-2xl p-4 text-center">
            <p className="text-2xl font-black text-emerald-400">{integrations.filter(i => i.isActive).length}</p>
            <p className="text-[9px] font-black text-white/40 uppercase tracking-widest mt-1">Activos</p>
          </div>
          <div className="bg-white/5 border border-white/10 rounded-2xl p-4 text-center">
            <p className="text-2xl font-black text-amber-400">{integrations.filter(i => i.lastSyncError).length}</p>
            <p className="text-[9px] font-black text-white/40 uppercase tracking-widest mt-1">Con Errores</p>
          </div>
        </div>
      </div>

      {/* WEBHOOK URL INFO */}
      <div className="bg-[#F0F7FF] border-[#F0F7FF] rounded-2xl p-6 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <p className="text-xs font-black text-[#00275B] uppercase tracking-widest mb-1">Tu Webhook URL (para configurar en sistemas externos)</p>
          <code className="text-sm font-mono text-[#00275B] bg-[#F0F7FF] px-3 py-1 rounded-lg">
            {typeof window !== 'undefined' ? window.location.origin : 'https://milocal.ar'}/api/webhooks/connector
          </code>
        </div>
        <button
          onClick={() => navigator.clipboard.writeText(`${window.location.origin}/api/webhooks/connector`)}
          className="bg-[#7CB9E8] text-white px-6 py-3 rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-[#7CB9E8]/80 active:scale-95 transition-all whitespace-nowrap"
        >
          📋 Copiar URL
        </button>
      </div>

      {/* FORM NUEVA INTEGRACIÓN */}
      {showForm && (
        <div className="bg-white border-2 border-slate-100 rounded-[2.5rem] p-8 space-y-6">
          <div className="flex justify-between items-center">
            <h3 className="text-xl font-black text-slate-900 uppercase tracking-tight">
              {selectedPlatform ? `Configurar ${selectedPlatform.name}` : 'Seleccioná una Plataforma'}
            </h3>
            <button onClick={() => { setShowForm(false); setSelectedPlatform(null); setFormData({}); }}
              className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center text-slate-400 hover:bg-slate-200 transition-colors">
              ño.
            </button>
          </div>

          {!selectedPlatform ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {PLATFORMS.map(p => (
                <button
                  key={p.id}
                  onClick={() => setSelectedPlatform(p)}
                  className="group text-left p-6 rounded-2xl bg-slate-50 hover:bg-white hover:shadow-xl border border-slate-100 hover:border-slate-200 transition-all active:scale-95"
                >
                  <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${p.color} flex items-center justify-center text-2xl mb-4`}>
                    {p.icon}
                  </div>
                  <p className="font-black text-slate-900 text-sm mb-1">{p.name}</p>
                  <p className="text-[10px] text-slate-400 font-bold leading-relaxed">{p.description}</p>
                </button>
              ))}
            </div>
          ) : (
            <div className="space-y-4">
              <div className={`flex items-center gap-4 p-4 rounded-2xl bg-gradient-to-r ${selectedPlatform.color} text-white`}>
                <span className="text-3xl">{selectedPlatform.icon}</span>
                <div>
                  <p className="font-black text-lg">{selectedPlatform.name}</p>
                  <p className="text-white/70 text-xs">{selectedPlatform.description}</p>
                </div>
                <a href={selectedPlatform.docs} target="_blank"
                  className="ml-auto text-white/70 hover:text-white text-[10px] font-black uppercase tracking-widest underline"
                >
                  Ver Docs �?'
                </a>
              </div>

              {/* Nombre personalizado */}
              <div>
                <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Nombre del Conector</label>
                <input
                  type="text"
                  placeholder={`Mi tienda en ${selectedPlatform.name}`}
                  value={formData.displayName || ''}
                  onChange={e => setFormData(prev => ({ ...prev, displayName: e.target.value }))}
                  className="w-full p-4 bg-slate-50 border border-slate-200 rounded-2xl text-sm font-bold outline-none focus:border-slate-900"
                />
              </div>

              {/* Campos específicos de la plataforma */}
              {selectedPlatform.fields.map(field => (
                <div key={field}>
                  <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">{FIELD_LABELS[field]}</label>
                  <input
                    type={field.includes('secret') || field.includes('Secret') ? 'password' : 'text'}
                    placeholder={field === 'storeUrl' ? 'https://tutienda.com' : ''}
                    value={formData[field] || ''}
                    onChange={e => setFormData(prev => ({ ...prev, [field]: e.target.value }))}
                    className="w-full p-4 bg-slate-50 border border-slate-200 rounded-2xl text-sm font-bold outline-none focus:border-slate-900 font-mono"
                  />
                </div>
              ))}

              <div className="flex gap-3 pt-4">
                <button onClick={() => setSelectedPlatform(null)} className="flex-1 bg-slate-100 text-slate-600 py-4 rounded-2xl font-black text-sm hover:bg-slate-200 transition-all">
                  �?� Atrás
                </button>
                <button
                  onClick={handleCreate}
                  disabled={saving}
                  className="flex-1 bg-slate-900 text-white py-4 rounded-2xl font-black text-sm hover:bg-[#7CB9E8] transition-all disabled:opacity-50 active:scale-95"
                >
                  {saving ? 'Guardando...' : 'ño. Guardar Integración'}
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* INTEGRACIONES CONFIGURADAS */}
      {loading ? (
        <div className="flex justify-center py-12">
          <div className="w-8 h-8 border-4 border-slate-200 border-t-[#7CB9E8] rounded-full animate-spin" />
        </div>
      ) : integrations.length === 0 ? (
        <div className="bg-white border-2 border-dashed border-slate-100 rounded-[2.5rem] p-16 text-center">
          <p className="text-4xl mb-4">�Y"O</p>
          <p className="font-black text-slate-400 uppercase tracking-widest text-sm">No tenés conectores configurados</p>
          <p className="text-slate-300 text-xs font-bold mt-2">Conectá tu VTEX, WooCommerce, Tienda Nube u otro sistema para sincronizar stock y pedidos automáticamente.</p>
          <button
            onClick={() => setShowForm(true)}
            className="mt-6 bg-slate-900 text-white px-10 py-4 rounded-2xl font-black text-[10px] uppercase tracking-widest hover:bg-[#7CB9E8] transition-all active:scale-95"
          >
            + Agregar Primer Conector
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {integrations.map(integration => {
            const meta = getPlatformMeta(integration.platform);
            return (
              <div
                key={integration.id}
                className={`bg-white border-2 rounded-[2rem] p-6 transition-all ${integration.isActive ? 'border-slate-100' : 'border-dashed border-slate-200 opacity-60'}`}
              >
                <div className="flex justify-between items-start mb-4">
                  <div className="flex items-center gap-3">
                    <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${meta?.color || 'from-slate-400 to-slate-600'} flex items-center justify-center text-2xl`}>
                      {meta?.icon || '�Y"O'}
                    </div>
                    <div>
                      <p className="font-black text-slate-900 text-sm">{integration.displayName || meta?.name}</p>
                      <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">{integration.platform}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => handleToggle(integration.id, integration.isActive)}
                      className={`w-12 h-7 rounded-full relative transition-colors ${integration.isActive ? 'bg-emerald-500' : 'bg-slate-200'}`}
                    >
                      <div className={`absolute top-0.5 w-6 h-6 bg-white rounded-full shadow transition-all ${integration.isActive ? 'left-5' : 'left-0.5'}`} />
                    </button>
                  </div>
                </div>

                {/* Status */}
                {integration.lastSyncError && (
                  <div className="bg-rose-50 border border-rose-100 rounded-xl px-4 py-2 mb-4">
                    <p className="text-[9px] font-black text-rose-600 uppercase">�s�️ �sltimo error de sync</p>
                    <p className="text-[10px] text-rose-500 truncate">{integration.lastSyncError}</p>
                  </div>
                )}

                {integration.lastSyncAt && !integration.lastSyncError && (
                  <div className="bg-emerald-50 border border-emerald-100 rounded-xl px-4 py-2 mb-4">
                    <p className="text-[9px] font-black text-emerald-600 uppercase">ño. Sincronizado</p>
                    <p className="text-[10px] text-emerald-500">
                      {new Date(integration.lastSyncAt).toLocaleString('es-AR')}
                    </p>
                  </div>
                )}

                <div className="flex gap-2 mt-4">
                  <button
                    onClick={() => handleSync(integration.id)}
                    disabled={syncing === integration.id || !integration.isActive}
                    className="flex-1 bg-slate-50 border border-slate-100 text-slate-600 py-3 rounded-xl text-[9px] font-black uppercase tracking-widest hover:bg-[#7CB9E8] hover:bg-[#7CB9E8]/80 hover:border-[#7CB9E8]/20 transition-all disabled:opacity-40 active:scale-95"
                  >
                    {syncing === integration.id ? '⏳ Sincronizando...' : '�Y"" Sync Manual'}
                  </button>
                  <button
                    onClick={() => handleDelete(integration.id)}
                    className="w-12 h-10 bg-rose-50 text-rose-500 rounded-xl flex items-center justify-center hover:bg-rose-100 transition-all active:scale-95"
                    title="Eliminar integración"
                  >
                    �Y-'️
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {deleteIntegrationId && (
        <ConfirmDialog
          isOpen={!!deleteIntegrationId}
          title="Eliminar Integración"
          description="¿Estás seguro de que querés eliminar esta integración? Esta acción no se puede deshacer y detendrá la sincronización automática."
          confirmText="Sí, eliminar"
          cancelText="Cancelar"
          variant="danger"
          onConfirm={confirmDelete}
          onCancel={() => setDeleteIntegrationId(null)}
        />
      )}
    </div>
  );
}


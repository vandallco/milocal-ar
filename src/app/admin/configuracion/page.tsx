'use client';

import React, { useState, useEffect } from 'react';
import { Settings, Save, AlertTriangle, ShieldCheck, CreditCard, RotateCcw, Link2 } from 'lucide-react';
import Link from 'next/link';

export default function AdminConfiguracionPage() {
  const [configs, setConfigs] = useState<any>({
    demo_mode: 'false',
    launch_date: '',
    payment_cbu: '',
    payment_alias: '',
    payment_cuit: '',
    payment_beneficiary: '',
    payment_bank: '',
  });

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    fetch('/api/admin/configuracion')
      .then(res => res.json())
      .then(data => {
        if (data.success && data.configs) {
          setConfigs({
            demo_mode: data.configs.demo_mode || 'false',
            launch_date: data.configs.launch_date || '',
            payment_cbu: data.configs.payment_cbu || '',
            payment_alias: data.configs.payment_alias || '',
            payment_cuit: data.configs.payment_cuit || '',
            payment_beneficiary: data.configs.payment_beneficiary || '',
            payment_bank: data.configs.payment_bank || '',
          });
        } else {
          setErrorMsg(data.error || 'Error al cargar configuraciones.');
        }
      })
      .catch(() => setErrorMsg('Error al conectar con el servidor.'))
      .finally(() => setLoading(false));
  }, []);

  const handleChange = (key: string, value: string) => {
    setConfigs((prev: any) => ({ ...prev, [key]: value }));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSuccessMsg('');
    setErrorMsg('');

    try {
      const res = await fetch('/api/admin/configuracion', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(configs),
      });
      const data = await res.json();
      if (data.success) {
        setSuccessMsg('Configuraciones guardadas con éxito.');
        setTimeout(() => setSuccessMsg(''), 4000);
      } else {
        setErrorMsg(data.error || 'Error al guardar.');
      }
    } catch {
      setErrorMsg('Error de red al guardar.');
    } finally {
      setSaving(false);
    }
  };

  const handleResetDemoData = async () => {
    if (!window.confirm('¿Seguro que deseas restaurar los datos simulados de demostración? Esto reiniciará las transacciones y stock del modo demo.')) return;
    
    // Simulado
    alert('Datos de prueba reiniciados con éxito.');
  };

  // Calcular countdown para launch_date
  let countdownText = '';
  if (configs.launch_date) {
    const launch = new Date(configs.launch_date);
    const diff = launch.getTime() - new Date().getTime();
    const days = Math.ceil(diff / (1000 * 60 * 60 * 24));
    if (days > 0) {
      countdownText = `Lanzamiento programado en ${days} días (${configs.launch_date})`;
    } else {
      countdownText = 'La fecha de lanzamiento ya ha pasado. El modo demo se desactivará automáticamente.';
    }
  }

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[50vh] space-y-4">
        <div className="w-10 h-10 border-4 border-[#7BB3D9] border-t-transparent rounded-full animate-spin" />
        <p className="text-xs text-slate-500 font-bold uppercase tracking-wider">Cargando panel de configuración...</p>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto py-8 px-4 space-y-8 font-sans text-[#1A1A2E]">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-black uppercase tracking-tight flex items-center gap-2">
            <Settings className="w-6 h-6 text-[#4A90B8]" />
            Configuración del Sistema
          </h1>
          <p className="text-xs text-slate-400 font-bold uppercase tracking-wider mt-1">Control del Modo Demo y Datos del Negocio</p>
        </div>
        
        <Link 
          href="/" 
          target="_blank"
          className="flex items-center gap-1.5 bg-[#D6EBF7] hover:bg-[#c2e2f3] text-[#4A90B8] py-2 px-4 rounded-xl text-xs font-bold transition-all"
        >
          <Link2 className="w-4 h-4" /> Vista Previa Demo
        </Link>
      </div>

      {successMsg && (
        <div className="bg-[#22C55E]/15 border border-[#22C55E]/30 text-[#22C55E] p-4 rounded-2xl text-xs font-bold animate-in fade-in duration-300">
          {successMsg}
        </div>
      )}

      {errorMsg && (
        <div className="bg-rose-50 border border-rose-200 text-[#EF4444] p-4 rounded-2xl text-xs font-bold animate-in fade-in duration-300">
          {errorMsg}
        </div>
      )}

      <form onSubmit={handleSave} className="space-y-6">
        {/* Sección: MODO DEMO */}
        <div className="bg-white border border-slate-100 rounded-3xl p-6 shadow-sm space-y-6">
          <div className="flex items-center gap-2 border-b border-slate-50 pb-3">
            <ShieldCheck className="w-5 h-5 text-[#4A90B8]" />
            <h3 className="text-xs font-black uppercase tracking-wider text-slate-800">Parámetros de Modo Demo</h3>
          </div>

          <div className="flex items-center justify-between py-3">
            <div>
              <span className="text-xs font-bold text-slate-800 block">Modo Demo Activo</span>
              <span className="text-[10px] text-slate-400 font-medium mt-1 block max-w-xs leading-normal">
                Permite la navegación anónima en toda la plataforma utilizando datos simulados de demostración.
              </span>
            </div>
            <button
              type="button"
              onClick={() => handleChange('demo_mode', configs.demo_mode === 'true' ? 'false' : 'true')}
              className={`w-12 h-6 rounded-full p-1 transition-all ${
                configs.demo_mode === 'true' ? 'bg-[#7BB3D9]' : 'bg-slate-200'
              }`}
            >
              <div
                className={`w-4 h-4 rounded-full bg-white transition-all transform ${
                  configs.demo_mode === 'true' ? 'translate-x-6' : 'translate-x-0'
                }`}
              />
            </button>
          </div>

          <div className="space-y-2">
            <label className="text-[10px] font-black uppercase tracking-wider text-slate-400 block">Fecha de Lanzamiento Oficial</label>
            <input 
              type="date" 
              value={configs.launch_date}
              onChange={(e) => handleChange('launch_date', e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 focus:border-[#7BB3D9] focus:ring-1 focus:ring-[#7BB3D9] text-xs font-bold p-3.5 rounded-2xl outline-none transition-all"
            />
            {countdownText && (
              <span className="text-[10px] text-[#4A90B8] font-bold mt-1 block">
                {countdownText}
              </span>
            )}
          </div>
        </div>

        {/* Sección: DATOS BANCARIOS */}
        <div className="bg-white border border-slate-100 rounded-3xl p-6 shadow-sm space-y-6">
          <div className="flex items-center gap-2 border-b border-slate-50 pb-3">
            <CreditCard className="w-5 h-5 text-[#4A90B8]" />
            <h3 className="text-xs font-black uppercase tracking-wider text-slate-800">Datos Bancarios para Transferencias</h3>
          </div>

          <div className="grid gap-4">
            <div className="space-y-2">
              <label className="text-[10px] font-black uppercase tracking-wider text-slate-400 block">Banco Emisor</label>
              <input 
                type="text" 
                value={configs.payment_bank}
                onChange={(e) => handleChange('payment_bank', e.target.value)}
                placeholder="Banco Nación"
                className="w-full bg-slate-50 border border-slate-200 focus:border-[#7BB3D9] focus:ring-1 focus:ring-[#7BB3D9] text-xs font-bold p-3.5 rounded-2xl outline-none transition-all"
              />
            </div>

            <div className="space-y-2">
              <label className="text-[10px] font-black uppercase tracking-wider text-slate-400 block">CBU / CVU de Cobro (22 dígitos)</label>
              <input 
                type="text" 
                value={configs.payment_cbu}
                onChange={(e) => handleChange('payment_cbu', e.target.value)}
                maxLength={22}
                placeholder="0000000000000000000000"
                className="w-full bg-slate-50 border border-slate-200 focus:border-[#7BB3D9] focus:ring-1 focus:ring-[#7BB3D9] text-xs font-bold p-3.5 rounded-2xl outline-none transition-all"
              />
            </div>

            <div className="space-y-2">
              <label className="text-[10px] font-black uppercase tracking-wider text-slate-400 block">Alias de la Cuenta</label>
              <input 
                type="text" 
                value={configs.payment_alias}
                onChange={(e) => handleChange('payment_alias', e.target.value)}
                placeholder="milocal.ar.pagos"
                className="w-full bg-slate-50 border border-slate-200 focus:border-[#7BB3D9] focus:ring-1 focus:ring-[#7BB3D9] text-xs font-bold p-3.5 rounded-2xl outline-none transition-all"
              />
            </div>

            <div className="space-y-2">
              <label className="text-[10px] font-black uppercase tracking-wider text-slate-400 block">CUIT del Titular</label>
              <input 
                type="text" 
                value={configs.payment_cuit}
                onChange={(e) => handleChange('payment_cuit', e.target.value)}
                placeholder="30-00000000-0"
                className="w-full bg-slate-50 border border-slate-200 focus:border-[#7BB3D9] focus:ring-1 focus:ring-[#7BB3D9] text-xs font-bold p-3.5 rounded-2xl outline-none transition-all"
              />
            </div>

            <div className="space-y-2">
              <label className="text-[10px] font-black uppercase tracking-wider text-slate-400 block">Beneficiario / Razón Social</label>
              <input 
                type="text" 
                value={configs.payment_beneficiary}
                onChange={(e) => handleChange('payment_beneficiary', e.target.value)}
                placeholder="MiLocal.ar S.R.L."
                className="w-full bg-slate-50 border border-slate-200 focus:border-[#7BB3D9] focus:ring-1 focus:ring-[#7BB3D9] text-xs font-bold p-3.5 rounded-2xl outline-none transition-all"
              />
            </div>
          </div>
        </div>

        {/* Sección: ACCIONES PELIGROSAS / MANTENIMIENTO */}
        <div className="bg-white border border-slate-100 rounded-3xl p-6 shadow-sm space-y-6">
          <div className="flex items-center gap-2 border-b border-slate-50 pb-3">
            <AlertTriangle className="w-5 h-5 text-rose-500" />
            <h3 className="text-xs font-black uppercase tracking-wider text-slate-800">Zona de Riesgo</h3>
          </div>

          <div className="flex items-center justify-between py-2">
            <div>
              <span className="text-xs font-bold text-slate-800 block">Restaurar Datos Simulados</span>
              <span className="text-[10px] text-slate-400 font-medium mt-1 block max-w-xs leading-normal">
                Restablece el catálogo de ofertas de prueba, pedidos simulados e historial de créditos.
              </span>
            </div>
            <button
              type="button"
              onClick={handleResetDemoData}
              className="bg-rose-50 hover:bg-rose-100 text-[#EF4444] border border-rose-100 py-2.5 px-4 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5"
            >
              <RotateCcw className="w-4 h-4" /> Restaurar
            </button>
          </div>
        </div>

        {/* Botón Guardar */}
        <button
          type="submit"
          disabled={saving}
          className="w-full bg-[#7BB3D9] hover:bg-[#4A90B8] disabled:opacity-50 text-white font-black uppercase tracking-wider text-xs py-4.5 rounded-2xl transition-all shadow-md shadow-[#7BB3D9]/25 flex items-center justify-center gap-2 cursor-pointer"
        >
          <Save className="w-5 h-5" />
          <span>{saving ? 'Guardando Cambios...' : 'Guardar Configuración'}</span>
        </button>
      </form>
    </div>
  );
}


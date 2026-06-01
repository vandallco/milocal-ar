'use client';

import { useState } from 'react';
import { updateNotificationPreferences } from '@/app/actions/notifications';

export default function NotificationSettings({ initialSettings }: { initialSettings?: any }) {
  const [settings, setSettings] = useState(initialSettings || {
    wa_enabled: true,
    wa_frequency: 'TWICE_WEEKLY',
    wa_categories: ['Almacén', 'Bebidas'],
    wa_types: ['FLASH', 'PRICE_DROP']
  });
  const [isSaving, setIsSaving] = useState(false);

  const categories = ['Almacén', 'Bebidas', 'Limpieza', 'Lácteos', 'Fiambrería', 'Congelados', 'Perfumería'];
  const alertTypes = [
    { id: 'FLASH', label: 'Ofertas Flash', desc: 'Alertas urgentes de corta duración (2-6 horas).' },
    { id: 'PRICE_DROP', label: 'Bajas de Precio', desc: 'Cuando un producto que sueles comprar baja de precio.' },
    { id: 'NEW_PRODUCTS', label: 'Nuevos Lanzamientos', desc: 'Novedades de tus proveedores favoritos.' }
  ];

  const handleSave = async () => {
    setIsSaving(true);
    const res = await updateNotificationPreferences(settings);
    setIsSaving(false);
    if (res.success) alert("Preferencias guardadas");
  };

  return (
    <div className="bg-white rounded-[2.5rem] border-2 border-slate-100 p-8 shadow-sm space-y-10 animate-in fade-in slide-in-from-bottom-4 duration-700">
      <header className="flex justify-between items-center">
        <div>
          <h3 className="text-xl font-black text-slate-900 uppercase italic">Preferencias de WhatsApp</h3>
          <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mt-1">Configura cómo y cuándo quieres recibir ofertas</p>
        </div>
        <div className="flex items-center gap-3 bg-slate-50 p-2 rounded-2xl border border-slate-100">
           <span className="text-[10px] font-black text-slate-500 uppercase px-2">Activar Alertas</span>
           <button 
             onClick={() => setSettings({...settings, wa_enabled: !settings.wa_enabled})}
             className={`w-14 h-8 rounded-full transition-all relative ${settings.wa_enabled ? 'bg-emerald-500' : 'bg-slate-300'}`}
           >
             <div className={`absolute top-1 w-6 h-6 bg-white rounded-full transition-all ${settings.wa_enabled ? 'right-1' : 'left-1'}`}></div>
           </button>
        </div>
      </header>

      {settings.wa_enabled && (
        <div className="space-y-10 animate-in fade-in duration-500">
          {/* Frecuencia */}
          <section className="space-y-4">
            <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Frecuencia de Envío</h4>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
              {[
                { id: 'DAILY', label: 'Diario', icon: '�s�' },
                { id: 'TWICE_WEEKLY', label: '2 x Sem.', icon: '�Y".' },
                { id: 'WEEKLY', label: 'Semanal', icon: '�Y"Z' },
                { id: 'NEVER', label: 'Solo Emerg.', icon: '�Y>�️' }
              ].map(f => (
                <button 
                  key={f.id}
                  onClick={() => setSettings({...settings, wa_frequency: f.id})}
                  className={`p-4 rounded-2xl border-2 transition-all flex flex-col items-center gap-2 ${settings.wa_frequency === f.id ? 'border-[#7CB9E8] bg-[#F0F7FF] text-[#7CB9E8]' : 'border-slate-50 bg-slate-50 text-slate-400 hover:border-slate-200'}`}
                >
                  <span className="text-xl">{f.icon}</span>
                  <span className="text-[10px] font-black uppercase">{f.label}</span>
                </button>
              ))}
            </div>
          </section>

          {/* Categorías */}
          <section className="space-y-4">
            <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Rubros de Interés</h4>
            <div className="flex flex-wrap gap-2">
              {categories.map(cat => (
                <button 
                  key={cat}
                  onClick={() => {
                    const next = settings.wa_categories.includes(cat) 
                      ? settings.wa_categories.filter((c: string) => c !== cat)
                      : [...settings.wa_categories, cat];
                    setSettings({...settings, wa_categories: next});
                  }}
                  className={`px-4 py-2 rounded-xl text-[10px] font-black uppercase transition-all ${settings.wa_categories.includes(cat) ? 'bg-slate-900 text-white' : 'bg-slate-50 text-slate-400 hover:bg-slate-100'}`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </section>

          {/* Tipos de Alerta */}
          <section className="space-y-4">
            <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Tipos de Oferta</h4>
            <div className="space-y-3">
              {alertTypes.map(type => (
                <div key={type.id} className="flex items-center justify-between p-4 bg-slate-50 rounded-2xl border border-slate-100 group">
                  <div>
                    <p className="text-xs font-black text-slate-900 uppercase">{type.label}</p>
                    <p className="text-[9px] font-bold text-slate-400">{type.desc}</p>
                  </div>
                  <button 
                    onClick={() => {
                      const next = settings.wa_types.includes(type.id) 
                        ? settings.wa_types.filter((t: string) => t !== type.id)
                        : [...settings.wa_types, type.id];
                      setSettings({...settings, wa_types: next});
                    }}
                    className={`w-10 h-6 rounded-full transition-all relative ${settings.wa_types.includes(type.id) ? 'bg-[#7CB9E8]' : 'bg-slate-300'}`}
                  >
                    <div className={`absolute top-1 w-4 h-4 bg-white rounded-full transition-all ${settings.wa_types.includes(type.id) ? 'right-1' : 'left-1'}`}></div>
                  </button>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      <footer className="pt-6 border-t border-slate-100">
        <button 
          onClick={handleSave}
          disabled={isSaving}
          className="w-full bg-slate-900 text-white py-5 rounded-2xl font-black uppercase italic tracking-tighter hover:bg-[#7CB9E8] transition-all shadow-xl shadow-slate-900/10 active:scale-[0.98]"
        >
          {isSaving ? "GUARDANDO..." : "ACTUALIZAR MI CONFIGURACIÓN"}
        </button>
      </footer>
    </div>
  );
}


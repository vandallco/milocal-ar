// src/components/search/MapView.tsx
'use client';

import React, { useEffect, useState } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Store, MapPin, Package } from 'lucide-react';
import { renderToString } from 'react-dom/server';

// Fix for default Leaflet icons
const iconHtml = (color: string) => renderToString(
  <div style={{ color }}>
    <MapPin size={32} fill="white" strokeWidth={2} />
  </div>
);

const createCustomIcon = (color: string) => new L.DivIcon({
  html: iconHtml(color),
  className: 'custom-div-icon',
  iconSize: [32, 32],
  iconAnchor: [16, 32],
  popupAnchor: [0, -32],
});

function ChangeView({ center, zoom }: { center: [number, number], zoom: number }) {
  const map = useMap();
  map.setView(center, zoom);
  return null;
}

export default function MapView({ results, center = [-34.6037, -58.3816] }: { results: any[], center?: [number, number] }) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) return <div className="h-full w-full bg-slate-100 animate-pulse rounded-2xl" />;

  return (
    <div className="h-full w-full rounded-2xl overflow-hidden border border-slate-200 shadow-sm relative z-10">
      <MapContainer 
        center={center} 
        zoom={13} 
        scrollWheelZoom={true}
        className="h-full w-full"
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        
        {results.map((res: any) => {
          if (!res.latitude || !res.longitude) return null;
          
          return (
            <Marker 
              key={res.id} 
              position={[res.latitude, res.longitude]}
              icon={createCustomIcon(res.role === 'FABRICA' ? '#2563eb' : '#059669')}
            >
              <Popup className="custom-popup">
                <div className="p-2 min-w-[200px]">
                  <div className="flex items-center gap-2 mb-2">
                    <div className="p-1.5 bg-blue-50 text-blue-600 rounded">
                      <Store size={14} />
                    </div>
                    <div className="font-bold text-slate-900">{res.storeName}</div>
                  </div>
                  <div className="text-xs text-slate-500 mb-3 flex items-center gap-1">
                    <MapPin size={10} />
                    {res.city}, {res.province}
                  </div>
                  <div className="space-y-2">
                    {res.products?.slice(0, 2).map((p: any) => (
                      <div key={p.id} className="flex items-center justify-between bg-slate-50 p-2 rounded-lg text-[10px]">
                        <div className="flex items-center gap-1 font-medium text-slate-700">
                          <Package size={10} />
                          {p.name}
                        </div>
                        <div className="font-bold text-blue-600">${p.price}</div>
                      </div>
                    ))}
                  </div>
                  <button className="w-full mt-3 py-2 bg-slate-900 text-white rounded-lg text-[10px] font-bold hover:bg-blue-600 transition-colors">
                    Ver Catálogo
                  </button>
                </div>
              </Popup>
            </Marker>
          );
        })}
        
        <ChangeView center={center} zoom={13} />
      </MapContainer>

      {/* Leyenda */}
      <div className="absolute bottom-4 left-4 bg-white/90 backdrop-blur p-3 rounded-xl shadow-lg border border-slate-200 z-[1000] text-[10px] space-y-2">
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 rounded-full bg-blue-600" />
          <span className="font-bold text-slate-700">Fábricas</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 rounded-full bg-emerald-600" />
          <span className="font-bold text-slate-700">Mayoristas</span>
        </div>
      </div>
    </div>
  );
}


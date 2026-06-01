"use client";

import { useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import 'leaflet/dist/leaflet.css';

// Dynamic imports for Leaflet components
const MapContainer = dynamic(() => import('react-leaflet').then(mod => mod.MapContainer), { ssr: false });
const TileLayer = dynamic(() => import('react-leaflet').then(mod => mod.TileLayer), { ssr: false });
const Marker = dynamic(() => import('react-leaflet').then(mod => mod.Marker), { ssr: false });

// This component will only be rendered on the client because it's used inside MapContainer
// but we still need to import useMapEvents inside the client-side component logic.
function LocationMarker({ position, setPosition }: { position: [number, number], setPosition: (p: [number, number]) => void }) {
  const { useMapEvents } = require('react-leaflet');
  
  useMapEvents({
    click(e: any) {
      setPosition([e.latlng.lat, e.latlng.lng]);
    },
  });

  return position ? (
    <Marker position={position} />
  ) : null;
}

export default function LocationPicker({ 
  initialPosition, 
  onChange 
}: { 
  initialPosition?: [number, number], 
  onChange: (lat: number, lng: number) => void 
}) {
  const DEFAULT_POS: [number, number] = initialPosition || [-34.6037, -58.3816]; // Buenos Aires
  const [position, setPosition] = useState<[number, number]>(DEFAULT_POS);

  // Fix for default marker icon in Leaflet + Next.js
  useEffect(() => {
    const L = require('leaflet');
    delete L.Icon.Default.prototype._getIconUrl;
    L.Icon.Default.mergeOptions({
      iconRetinaUrl: 'https://unpkg.com/leaflet@1.7.1/dist/images/marker-icon-2x.png',
      iconUrl: 'https://unpkg.com/leaflet@1.7.1/dist/images/marker-icon.png',
      shadowUrl: 'https://unpkg.com/leaflet@1.7.1/dist/images/marker-shadow.png',
    });
  }, []);

  useEffect(() => {
    if (position[0] !== DEFAULT_POS[0] || position[1] !== DEFAULT_POS[1]) {
      onChange(position[0], position[1]);
    }
  }, [position, onChange, DEFAULT_POS]);

  return (
    <div className="w-full h-[300px] rounded-3xl overflow-hidden shadow-2xl border-4 border-white">
      <MapContainer 
        center={position} 
        zoom={13} 
        scrollWheelZoom={false} 
        className="h-full w-full"
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <LocationMarker position={position} setPosition={setPosition} />
      </MapContainer>
    </div>
  );
}


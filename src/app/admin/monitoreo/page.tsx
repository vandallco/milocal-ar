// src/app/admin/monitoreo/page.tsx
import React from 'react';
import MonitoreoClient from './MonitoreoClient';
import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Monitoreo de Plataforma �?" MiLocal.Ar',
  description: 'Panel de diagnóstico, cola de WhatsApp y errores de sistema en tiempo real.',
};

export default function MonitoreoPage() {
  return (
    <div className="space-y-6">
      <MonitoreoClient />
    </div>
  );
}


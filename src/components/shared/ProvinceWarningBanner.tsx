"use client"

import React from 'react'
import { AlertCircle, Package, ShoppingCart } from 'lucide-react'

interface ProvinceWarningBannerProps {
  provinceName: string
}

export default function ProvinceWarningBanner({ provinceName }: ProvinceWarningBannerProps) {
  return (
    <div className="bg-rose-50 border-b border-rose-100 p-4 sticky top-0 z-50">
      <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center gap-4 text-center md:text-left">
        <div className="w-12 h-12 bg-rose-500 text-white rounded-2xl flex items-center justify-center shrink-0 shadow-lg shadow-rose-500/20">
          <AlertCircle size={24} />
        </div>
        <div className="flex-1">
          <h3 className="text-rose-900 font-black text-sm uppercase tracking-tight">Región en Mantenimiento Temporal</h3>
          <p className="text-rose-600 font-bold text-[10px] leading-relaxed">
            La provincia de <span className="font-black underline">{provinceName}</span> ha sido desactivada temporalmente por el administrador. 
            Puedes completar tus pedidos en curso, pero no recibirás nuevas órdenes ni podrás publicar nuevos productos hasta que la región se reactive.
          </p>
        </div>
        <div className="flex gap-2">
           <div className="flex flex-col items-center p-2 bg-rose-100/50 rounded-xl border border-rose-200 w-20">
              <Package size={16} className="text-rose-400 mb-1" />
              <span className="text-[7px] font-black text-rose-500 uppercase">Sin Publicar</span>
           </div>
           <div className="flex flex-col items-center p-2 bg-rose-100/50 rounded-xl border border-rose-200 w-20">
              <ShoppingCart size={16} className="text-rose-400 mb-1" />
              <span className="text-[7px] font-black text-rose-500 uppercase">Sin Pedidos</span>
           </div>
        </div>
      </div>
    </div>
  )
}


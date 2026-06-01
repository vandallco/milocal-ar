"use client";

import React from 'react';

interface ConfirmDialogProps {
  isOpen: boolean;
  title: string;
  description: string;
  onConfirm: () => void;
  onCancel: () => void;
  confirmText?: string;
  cancelText?: string;
  variant?: 'danger' | 'primary' | 'success' | 'warning';
}

export default function ConfirmDialog({
  isOpen,
  title,
  description,
  onConfirm,
  onCancel,
  confirmText = "Confirmar",
  cancelText = "Cancelar",
  variant = 'primary'
}: ConfirmDialogProps) {
  if (!isOpen) return null;

  const getButtonBg = () => {
    switch (variant) {
      case 'danger': return 'bg-rose-500 hover:bg-rose-600';
      case 'success': return 'bg-emerald-600 hover:bg-emerald-700';
      case 'warning': return 'bg-amber-500 hover:bg-amber-600';
      default: return 'bg-[#00275B] hover:bg-[#043373]';
    }
  };

  return (
    <div className="fixed inset-0 z-[10000] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onCancel} />
      <div className="relative bg-white rounded-[2rem] w-full max-w-sm p-8 shadow-2xl animate-in zoom-in duration-200">
        <h3 className="text-lg font-black text-slate-900 uppercase tracking-tight mb-2">{title}</h3>
        <p className="text-sm text-slate-500 mb-6">{description}</p>
        <div className="flex gap-3">
          <button
            onClick={onCancel}
            className="flex-1 py-3 bg-slate-100 rounded-xl text-xs font-black uppercase tracking-widest hover:bg-slate-200 transition-all cursor-pointer"
          >
            {cancelText}
          </button>
          <button
            onClick={onConfirm}
            className={`flex-1 py-3 text-white rounded-xl text-xs font-black uppercase tracking-widest transition-all cursor-pointer ${getButtonBg()}`}
          >
            {confirmText}
          </button>
        </div>
      </div>
    </div>
  );
}


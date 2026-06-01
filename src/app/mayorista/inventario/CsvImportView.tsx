'use client';

import { useState, useRef } from 'react';

interface ImportResult {
  success: boolean;
  imported?: number;
  errors?: number;
  total?: number;
  errorMessages?: string[];
  error?: string;
}

export default function CsvImportView() {
  const [result, setResult] = useState<ImportResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  async function handleFile(file: File) {
    if (!file.name.toLowerCase().endsWith('.csv')) {
      setResult({ success: false, error: 'Solo se aceptan archivos .csv' });
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setResult({ success: false, error: 'Archivo demasiado grande. Máximo 5MB' });
      return;
    }

    setLoading(true);
    setResult(null);

    const formData = new FormData();
    formData.append('file', file);

    try {
      const res = await fetch('/api/csv/import', { method: 'POST', body: formData });
      const data = await res.json();
      setResult(data);
    } catch {
      setResult({ success: false, error: 'Error de conexión' });
    }

    setLoading(false);
  }

  function handleDrop(e: React.DragEvent) {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files[0];
    if (file) handleFile(file);
  }

  function handleInputChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (file) handleFile(file);
  }

  return (
    <div className="space-y-6">
      {/* Dropzone */}
      <div
        onDrop={handleDrop}
        onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
        onDragLeave={() => setDragOver(false)}
        onClick={() => fileRef.current?.click()}
        className={`border-2 border-dashed rounded-3xl p-10 text-center cursor-pointer transition-all ${
          dragOver
            ? 'border-[#7CB9E8] bg-[#F0F7FF] scale-[1.02]'
            : 'border-slate-200 hover:border-[#7CB9E8] hover:bg-slate-50'
        }`}
      >
        <input
          ref={fileRef}
          type="file"
          accept=".csv"
          className="hidden"
          onChange={handleInputChange}
        />
        <div className="text-4xl mb-3">�Y"�</div>
        <p className="text-slate-900 font-bold text-lg">
          {loading ? 'Procesando...' : 'Arrastrá tu CSV aquí o hacé clic para seleccionar'}
        </p>
        <p className="text-slate-400 text-sm mt-2">Solo archivos .csv �?" Máximo 5MB �?" Máximo 10,000 filas</p>
      </div>

      {/* Formato esperado */}
      <div className="bg-slate-50 rounded-3xl p-6">
        <h4 className="text-slate-900 font-black text-sm tracking-tight mb-3">Formato esperado del CSV</h4>
        <div className="bg-white rounded-2xl p-4 font-mono text-xs text-slate-600 overflow-x-auto">
          <div className="text-slate-400 mb-1">sku,nombre,precio,stock,categoria</div>
          <div>PRD001,Coca Cola 2.25L,450,100,Bebidas</div>
          <div>PRD002,Papas Fritas 150g,280,200,Snacks</div>
          <div>PRD003,Arroz 1kg,350,150,Abarrotes</div>
        </div>
        <p className="text-slate-400 text-xs mt-3">
          Columnas obligatorias: <span className="font-bold text-slate-600">sku, nombre, precio</span>. Opcionales: stock, categoria.
        </p>
      </div>

      {/* Seguridad */}
      <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-4 flex items-start gap-3">
        <span className="text-xl">�Y"'</span>
        <div>
          <p className="text-emerald-800 text-sm font-bold">Seguridad anti-inyección activa</p>
          <p className="text-emerald-600 text-xs mt-1">Las celdas que empiezan con =, +, -, @ se sanitizan automáticamente para prevenir CSV Injection.</p>
        </div>
      </div>

      {/* Resultado */}
      {result && (
        <div className={`rounded-3xl p-6 border ${result.success ? 'bg-emerald-50 border-emerald-200' : 'bg-red-50 border-red-200'}`}>
          {result.success ? (
            <>
              <div className="flex items-center gap-3 mb-3">
                <span className="text-2xl">ño.</span>
                <div>
                  <p className="text-emerald-800 font-black text-lg">Importación completada</p>
                  <p className="text-emerald-600 text-sm">
                    {result.imported} importados · {result.errors} errores · {result.total} filas totales
                  </p>
                </div>
              </div>
              {result.errorMessages && result.errorMessages.length > 0 && (
                <div className="mt-3 bg-emerald-100 rounded-2xl p-3">
                  <p className="text-emerald-700 text-xs font-bold mb-1">Detalles de errores:</p>
                  {result.errorMessages.map((msg, i) => (
                    <p key={i} className="text-emerald-600 text-xs">�?� {msg}</p>
                  ))}
                </div>
              )}
            </>
          ) : (
            <div className="flex items-center gap-3">
              <span className="text-2xl">ÑO</span>
              <p className="text-red-800 font-bold">{result.error || 'Error desconocido'}</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}


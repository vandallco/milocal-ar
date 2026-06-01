"use client";

import React, { useState, useRef } from 'react';
import { importWholesaleExcel } from '@/app/actions/import';

interface ExcelImportModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function ExcelImportModal({ isOpen, onClose }: ExcelImportModalProps) {
  const [file, setFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!isOpen) return null;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files?.[0]) {
      setFile(e.target.files[0]);
      setError(null);
    }
  };

  const handleUpload = async () => {
    if (!file) return;

    try {
      setIsUploading(true);
      const formData = new FormData();
      formData.append('file', file);

      const res = await importWholesaleExcel(formData);
      if (res.success) {
        setResult(res.results);
      } else {
        setError(res.error || "Error desconocido");
      }
    } catch (err: any) {
      setError(err.message);
    } finally {
      setIsUploading(false);
    }
  };

  const reset = () => {
    setFile(null);
    setResult(null);
    setError(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-md" onClick={onClose} />
      
      <div className="relative bg-white w-full max-w-lg rounded-[2.5rem] shadow-2xl overflow-hidden border border-slate-100 flex flex-col">
        
        {/* HEADER */}
        <div className="p-8 bg-slate-50 border-b border-slate-100">
           <div className="flex justify-between items-start">
              <div>
                 <h2 className="text-2xl font-black text-slate-900 tracking-tight italic">IMPORTAR <span className="text-[#7CB9E8]">XLSX</span></h2>
                 <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-1">Carga Masiva de Catálogo</p>
              </div>
              <button onClick={onClose} className="p-2 hover:bg-slate-200 rounded-full transition-colors text-slate-400">ño.</button>
           </div>
        </div>

        {/* CONTENT */}
        <div className="p-10 space-y-8 flex-1">
           
           {!result ? (
              <>
                 <div 
                   onClick={() => fileInputRef.current?.click()}
                   className={`border-4 border-dashed rounded-[2rem] p-12 text-center transition-all cursor-pointer ${file ? 'border-emerald-400 bg-emerald-50' : 'border-slate-100 hover:border-[#7CB9E8] hover:bg-slate-50'}`}
                 >
                    <span className="text-5xl mb-4 block">�Y""</span>
                    <p className="font-black text-slate-900 text-sm uppercase tracking-widest">
                       {file ? file.name : 'Seleccionar Archivo Excel'}
                    </p>
                    <p className="text-[10px] text-slate-400 mt-2 font-bold uppercase">Click para buscar o arrastrar</p>
                    <input 
                      ref={fileInputRef} 
                      type="file" 
                      accept=".xlsx, .xls, .csv" 
                      className="hidden" 
                      onChange={handleFileChange}
                    />
                 </div>

                 {error && (
                    <div className="bg-rose-50 border border-rose-100 p-4 rounded-2xl">
                       <p className="text-xs font-bold text-rose-600 uppercase tracking-widest text-center">{error}</p>
                    </div>
                 )}

                 <div className="bg-[#F0F7FF] p-6 rounded-3xl space-y-4 border border-[#7CB9E8]/20">
                    <h4 className="text-[10px] font-black text-[#00275B] uppercase tracking-widest underline">Columnas Obligatorias:</h4>
                    <ul className="grid grid-cols-2 gap-2">
                       {["SKU", "Producto", "Marca", "Categoría", "Precio", "Stock"].map(col => (
                          <li key={col} className="text-[10px] font-bold text-slate-600 flex items-center gap-2">
                             <span className="w-1.5 h-1.5 bg-[#7CB9E8] rounded-full"></span>
                             {col}
                          </li>
                       ))}
                    </ul>
                 </div>
              </>
           ) : (

              <div className="text-center space-y-8 animate-in fade-in zoom-in duration-500">
                 <div className="w-24 h-24 bg-emerald-500 text-white rounded-full flex items-center justify-center text-4xl mx-auto shadow-xl shadow-emerald-500/20">ño"</div>
                 <div>
                    <h3 className="text-xl font-black text-slate-900">¡IMPORTACI�"N EXITOSA!</h3>
                    <p className="text-[10px] font-bold text-slate-400 uppercase mt-1">El catálogo ya está actualizado</p>
                 </div>
                 <div className="grid grid-cols-3 gap-4">
                    <div className="bg-slate-50 p-4 rounded-2xl">
                       <p className="text-2xl font-black text-slate-900">{result.created || 0}</p>
                       <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest">Listados</p>
                    </div>
                    <div className="bg-slate-50 p-4 rounded-2xl">
                       <p className="text-2xl font-black text-slate-900">{result.errors || 0}</p>
                       <p className="text-[8px] font-black text-rose-400 uppercase tracking-widest">Errores</p>
                    </div>
                    <div className="bg-slate-100 p-4 rounded-2xl">
                       <p className="text-[10px] font-black text-slate-600">100%</p>
                       <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest">Comp.</p>
                    </div>
                 </div>
              </div>
           )}

        </div>

        {/* FOOTER */}
        <div className="p-8 bg-slate-50 border-t border-slate-100 flex gap-4">
           {result ? (
               <button onClick={() => { reset(); onClose(); }} className="flex-1 bg-slate-900 text-white font-black py-4 rounded-2xl text-xs uppercase tracking-widest">
                  CERRAR Y VOLVER
               </button>
           ) : (
               <>
                  <button onClick={onClose} className="px-6 py-4 text-slate-400 font-black text-xs uppercase tracking-widest">Cancelar</button>
                  <button 
                    onClick={handleUpload}
                    disabled={!file || isUploading}
                    className="flex-1 bg-[#00275B] hover:bg-[#7CB9E8] active:scale-95 text-white font-black py-4 rounded-2xl text-xs uppercase tracking-widest transition-all shadow-xl shadow-slate-200 disabled:opacity-50"
                  >
                     {isUploading ? 'PROCESANDO...' : 'SUBIR CATÁLOGO'}
                  </button>

               </>
           )}
        </div>

      </div>
    </div>
  );
}


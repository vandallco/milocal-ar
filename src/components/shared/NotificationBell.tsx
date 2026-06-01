"use client";

import React, { useState, useEffect, useRef } from 'react';
const Bell = ({ className }: { className?: string }) => <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/></svg>;
const Check = ({ className }: { className?: string }) => <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><polyline points="20 6 9 17 4 12"/></svg>;
const Trash2 = ({ className }: { className?: string }) => <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/><line x1="10" y1="11" x2="10" y2="17"/><line x1="14" y1="11" x2="14" y2="17"/></svg>;
const ExternalLink = ({ className }: { className?: string }) => <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><path d="M15 3h6v6"/><path d="M10 14 21 3"/><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/></svg>;
import Link from 'next/link';
import { 
  getUnreadCount, 
  getUserNotifications, 
  markAsRead, 
  markAllAsRead 
} from '@/app/actions/notifications';
import { formatTimeAgo } from '@/lib/time-ago';

export default function NotificationBell() {
  const [unreadCount, setUnreadCount] = useState(0);
  const [notifications, setNotifications] = useState<any[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const fetchData = async () => {
    const count = await getUnreadCount();
    setUnreadCount(count);
    if (isOpen) {
      const res = await getUserNotifications(5);
      if (res.success) setNotifications(res.notifications || []);
    }
  };

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 10000); // Polling cada 10s
    return () => clearInterval(interval);
  }, [isOpen]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleToggle = async () => {
    if (!isOpen) {
      setIsLoading(true);
      const res = await getUserNotifications(5);
      if (res.success) setNotifications(res.notifications || []);
      setIsLoading(false);
    }
    setIsOpen(!isOpen);
  };

  const handleMarkAsRead = async (id: string) => {
    await markAsRead(id);
    fetchData();
  };

  const handleMarkAllAsRead = async () => {
    await markAllAsRead();
    fetchData();
  };

  return (
    <div className="relative" ref={dropdownRef}>
      <button 
        onClick={handleToggle}
        className="relative p-2 rounded-xl hover:bg-slate-100 transition-colors cursor-pointer group"
        aria-label="Notificaciones"
      >
        <Bell className={`w-6 h-6 ${unreadCount > 0 ? 'text-[#7CB9E8] animate-swing' : 'text-slate-400 group-hover:text-slate-600'}`} />
        {unreadCount > 0 && (
          <span className="absolute top-1 right-1 w-5 h-5 bg-[#7CB9E8] text-white text-[10px] font-black rounded-full flex items-center justify-center border-2 border-white shadow-lg">
            {unreadCount > 9 ? '+9' : unreadCount}
          </span>
        )}
      </button>

      {isOpen && (
        <div className="absolute right-0 mt-2 w-80 md:w-96 bg-white rounded-card shadow-2xl border border-slate-100 overflow-hidden z-[9999] animate-in slide-in-from-top-2 duration-200">
          <div className="p-5 bg-slate-900 text-white flex justify-between items-center">
            <h3 className="font-black text-xs uppercase tracking-widest">Notificaciones</h3>
            {unreadCount > 0 && (
              <button 
                onClick={handleMarkAllAsRead}
                className="text-[9px] font-black uppercase tracking-tighter hover:text-[#7CB9E8] transition-colors"
              >
                Marcar todas como leídas
              </button>
            )}
          </div>

          <div className="max-h-[400px] overflow-y-auto">
            {isLoading ? (
              <div className="p-10 text-center text-slate-400 text-xs font-bold italic">Cargando alertas...</div>
            ) : notifications.length === 0 ? (
              <div className="p-10 text-center space-y-3">
                <div className="text-3xl opacity-20">�Y""</div>
                <p className="text-xs font-black text-slate-400 uppercase tracking-widest leading-loose">No hay notificaciones<br/>pendientes</p>
              </div>
            ) : (
              notifications.map((n) => (
                <div 
                  key={n.id} 
                  className={`p-4 border-b border-slate-50 relative group transition-colors ${!n.isRead ? 'bg-[#7CB9E8]/5' : 'hover:bg-slate-50'}`}
                >
                  <div className="flex gap-3">
                    <div className={`w-2 h-2 rounded-full mt-1.5 shrink-0 ${!n.isRead ? 'bg-[#7CB9E8] animate-pulse' : 'bg-slate-200'}`} />
                    <div className="flex-1 space-y-1">
                      <p className="text-[11px] font-black text-slate-900 uppercase tracking-tight leading-none">{n.title}</p>
                      <p className="text-xs font-medium text-slate-500 leading-normal">{n.message}</p>
                      <div className="flex justify-between items-center pt-1">
                        <span className="text-[9px] font-bold text-slate-300 italic">{formatTimeAgo(n.createdAt)}</span>
                        {n.actionUrl && (
                          <Link 
                            href={n.actionUrl} 
                            onClick={() => { setIsOpen(false); handleMarkAsRead(n.id); }}
                            className="text-[9px] font-black text-[#7CB9E8] uppercase tracking-widest flex items-center gap-1 hover:underline"
                          >
                            Ver <ExternalLink className="w-2.5 h-2.5" />
                          </Link>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>

          <Link 
            href="/notificaciones" 
            onClick={() => setIsOpen(false)}
            className="block p-4 text-center text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] hover:bg-slate-50 hover:text-[#7CB9E8] transition-all border-t border-slate-100"
          >
            Ver todo el historial
          </Link>
        </div>
      )}

      <style jsx global>{`
        @keyframes swing {
          0%, 100% { transform: rotate(0deg); }
          20% { transform: rotate(15deg); }
          40% { transform: rotate(-10deg); }
          60% { transform: rotate(5deg); }
          80% { transform: rotate(-5deg); }
        }
        .animate-swing {
          animation: swing 2s infinite ease-in-out;
          transform-origin: top center;
        }
      `}</style>
    </div>
  );
}


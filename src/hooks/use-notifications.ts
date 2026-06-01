'use client';

import { useState, useEffect, useCallback } from 'react';
import { getUserNotifications, getUnreadCount, markAsRead, markAllAsRead } from '@/app/actions/notifications';

export interface NotificationItem {
  id: string;
  userId: string;
  type: string;
  title: string;
  message: string;
  isRead: boolean;
  readAt: string | null;
  actionUrl: string | null;
  actionLabel: string | null;
  priority: string;
  icon: string | null;
  createdAt: string;
}

export function useNotifications(pollingIntervalMs: number = 30000) {
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState<number>(0);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const fetchNotifications = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const [notifRes, unreadRes] = await Promise.all([
        getUserNotifications(25),
        getUnreadCount()
      ]);

      if (notifRes.success) {
        // Adaptar fechas para serialización segura
        const formatted = (notifRes.notifications || []).map((n: any) => ({
          ...n,
          createdAt: n.createdAt instanceof Date ? n.createdAt.toISOString() : String(n.createdAt),
          readAt: n.readAt instanceof Date ? n.readAt.toISOString() : n.readAt ? String(n.readAt) : null,
        }));
        setNotifications(formatted);
      } else {
        setError(notifRes.error || 'Error al obtener notificaciones');
      }

      setUnreadCount(typeof unreadRes === 'number' ? unreadRes : 0);
    } catch (err: any) {
      console.error('Error fetching notifications:', err);
      setError(err.message || 'Error de conexión');
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  // Polling Effect
  useEffect(() => {
    fetchNotifications();

    const interval = setInterval(() => {
      fetchNotifications(true);
    }, pollingIntervalMs);

    return () => clearInterval(interval);
  }, [fetchNotifications, pollingIntervalMs]);

  // Marcar una notificación como leída
  const handleMarkAsRead = async (id: string) => {
    // Optimistic update
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, isRead: true, readAt: new Date().toISOString() } : n))
    );
    setUnreadCount((prev) => Math.max(0, prev - 1));

    const res = await markAsRead(id);
    if (!res.success) {
      // Revertir en caso de fallo
      fetchNotifications(true);
    }
  };

  // Marcar todas como leídas
  const handleMarkAllAsRead = async () => {
    // Optimistic update
    setNotifications((prev) =>
      prev.map((n) => ({ ...n, isRead: true, readAt: new Date().toISOString() }))
    );
    setUnreadCount(0);

    const res = await markAllAsRead();
    if (!res.success) {
      fetchNotifications(true);
    }
  };

  return {
    notifications,
    unreadCount,
    loading,
    error,
    refetch: () => fetchNotifications(false),
    markAsRead: handleMarkAsRead,
    markAllAsRead: handleMarkAllAsRead,
  };
}


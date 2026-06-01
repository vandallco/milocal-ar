import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase/client';

export function useRealtimeChat(orderId: string) {
  const [messages, setMessages] = useState<any[]>([]);

  useEffect(() => {
    // Suscripción a canal de mensajes en Supabase Realtime
    const channel = supabase
      .channel(`chat_${orderId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'OrderChatMessage',
          filter: `orderId=eq.${orderId}`
        },
        (payload) => {
          setMessages((prev) => [...prev, payload.new]);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [orderId]);

  return { messages, setMessages };
}


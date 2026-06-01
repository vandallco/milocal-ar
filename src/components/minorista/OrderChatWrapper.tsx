"use client";

import OrderChatDialog from '@/components/chat/OrderChatDialog';
import { useSession } from 'next-auth/react';
import { useState, useEffect } from 'react';

export default function OrderChatWrapper({ 
  orderId, 
  wholesalerId,
  wholesalerName 
}: { 
  orderId: string; 
  wholesalerId: string;
  wholesalerName: string;
}) {
  const { data: session } = useSession();
  const [userId, setUserId] = useState<string | null>(null);

  useEffect(() => {
    if (session?.user?.id) {
       setUserId(session.user.id);
    }
  }, [session]);

  if (!userId) return null;

  return (
    <OrderChatDialog 
      orderId={orderId}
      senderId={userId}
      wholesalerName={wholesalerName}
      userRole={session?.user?.role || 'MINORISTA'}
    />
  );
}


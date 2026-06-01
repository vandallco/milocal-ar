"use client";

import { useState, useEffect } from 'react';
import { getPublicSystemConfig } from '@/app/actions/system';
import { logger } from '@/lib/client-logger';

export function useVoiceModule() {
  const [isEnabled, setIsEnabled] = useState<boolean>(false);
  const [isOpen, setIsOpen] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    async function checkStatus() {
      try {
        const res = await getPublicSystemConfig();
        if (res.success && res.data) {
          setIsEnabled(res.data.VOICE_MODULE_ENABLED === 'true');
        }
      } catch (error: any) {
        logger.error("Error checking voice module status", error);
        setIsEnabled(false);
      } finally {
        setLoading(false);
      }
    }

    checkStatus();
  }, []);

  const toggleVoiceChat = () => setIsOpen(prev => !prev);
  const openVoiceChat = () => setIsOpen(true);
  const closeVoiceChat = () => setIsOpen(false);

  return {
    isEnabled,
    isOpen,
    loading,
    toggleVoiceChat,
    openVoiceChat,
    closeVoiceChat
  };
}


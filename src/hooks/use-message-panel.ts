import { create } from 'zustand';

interface MessagePanelState {
  isOpen: boolean;
  activeChatId: string | null;
  chatType: 'order' | 'pre-sale' | null;
  openPanel: (chatId?: string, type?: 'order' | 'pre-sale') => void;
  closePanel: () => void;
  setActiveChat: (chatId: string, type: 'order' | 'pre-sale') => void;
}

export const useMessagePanel = create<MessagePanelState>((set) => ({
  isOpen: false,
  activeChatId: null,
  chatType: null,
  openPanel: (chatId, type) => set({ isOpen: true, activeChatId: chatId || null, chatType: type || null }),
  closePanel: () => set({ isOpen: false, activeChatId: null, chatType: null }),
  setActiveChat: (chatId, type) => set({ activeChatId: chatId, chatType: type }),
}));


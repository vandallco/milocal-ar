import { create } from 'zustand';

interface MessengerState {
  isOpen: boolean;
  activeConversationId: string | null;
  setIsOpen: (open: boolean) => void;
  openConversation: (conversationId: string) => void;
  closeMessenger: () => void;
}

export const useMessengerStore = create<MessengerState>((set) => ({
  isOpen: false,
  activeConversationId: null,
  setIsOpen: (open) => set({ isOpen: open }),
  openConversation: (conversationId) => set({ 
    isOpen: true, 
    activeConversationId: conversationId 
  }),
  closeMessenger: () => set({ isOpen: false, activeConversationId: null }),
}));


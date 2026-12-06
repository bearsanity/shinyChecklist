import { create } from 'zustand';
import type { TFunc } from '../i18n';

type Key = Parameters<TFunc>[0];

interface ToastState {
  message: Key | null;
  id: number;
  show: (message: Key) => void;
  clear: () => void;
}

export const useToast = create<ToastState>((set) => ({
  message: null,
  id: 0,
  show: (message) => set((s) => ({ message, id: s.id + 1 })),
  clear: () => set({ message: null }),
}));

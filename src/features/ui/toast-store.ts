import { create } from 'zustand';

export type ToastData = { id: number; message: string; action?: string; onAction?: () => void };

export const useToast = create<{
  toast: ToastData | null;
  show: (toast: Omit<ToastData, 'id'>) => void;
  hide: () => void;
}>((set) => ({
  toast: null,
  show: (toast) => set({ toast: { ...toast, id: Date.now() } }),
  hide: () => set({ toast: null }),
}));

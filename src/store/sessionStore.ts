import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { persistStorage } from '@/services/storage/storage';

/** Browser-only preferences: the 18+ confirmation and recently viewed products. */
interface SessionState {
  ageConfirmed: boolean;
  recent: string[];
  confirmAge: () => void;
  viewed: (id: string) => void;
}

export const useSessionStore = create<SessionState>()(persist((set) => ({
  ageConfirmed: false,
  recent: [],
  confirmAge: () => set({ ageConfirmed: true }),
  viewed: (id) => set((s) => ({ recent: [id, ...s.recent.filter((x) => x !== id)].slice(0, 10) })),
}), { name: 'session', storage: persistStorage }));

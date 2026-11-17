import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { persistStorage } from '@/services/storage/storage';

interface SessionState {
  ageConfirmed: boolean;
  recent: string[];
  newsletter: string[];
  confirmAge: () => void;
  viewed: (id: string) => void;
  subscribe: (email: string) => boolean;
}

export const useSessionStore = create<SessionState>()(persist((set, get) => ({
  ageConfirmed: false,
  recent: [],
  newsletter: [],
  confirmAge: () => set({ ageConfirmed: true }),
  viewed: (id) => set((s) => ({ recent: [id, ...s.recent.filter((x) => x !== id)].slice(0, 10) })),
  subscribe: (email) => {
    const e = email.toLowerCase();
    if (get().newsletter.includes(e)) return false;
    set((s) => ({ newsletter: [...s.newsletter, e] }));
    return true;
  },
}), { name: 'session', storage: persistStorage }));

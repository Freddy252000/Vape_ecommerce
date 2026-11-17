import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { persistStorage } from '@/services/storage/storage';

interface WishlistState {
  ids: string[];
  toggle: (id: string) => boolean; // returns true if now saved
  remove: (id: string) => void;
  clear: () => void;
}

export const useWishlistStore = create<WishlistState>()(
  persist(
    (set, get) => ({
      ids: [],
      toggle: (id) => {
        const has = get().ids.includes(id);
        set((s) => ({ ids: has ? s.ids.filter((x) => x !== id) : [id, ...s.ids] }));
        return !has;
      },
      remove: (id) => set((s) => ({ ids: s.ids.filter((x) => x !== id) })),
      clear: () => set({ ids: [] }),
    }),
    { name: 'favourites', storage: persistStorage },
  ),
);

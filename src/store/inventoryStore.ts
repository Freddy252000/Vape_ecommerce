import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { persistStorage } from '@/services/storage/storage';

/** Units purchased per product in this browser, subtracted from the mock stock. */
interface InventoryState {
  purchased: Record<string, number>;
  commit: (lines: { productId: string; quantity: number }[]) => void;
  restore: (lines: { productId: string; quantity: number }[]) => void;
}

export const useInventoryStore = create<InventoryState>()(
  persist(
    (set) => ({
      purchased: {},
      commit: (lines) => set((s) => {
        const next = { ...s.purchased };
        lines.forEach((l) => { next[l.productId] = (next[l.productId] ?? 0) + l.quantity; });
        return { purchased: next };
      }),
      restore: (lines) => set((s) => {
        const next = { ...s.purchased };
        lines.forEach((l) => { next[l.productId] = Math.max(0, (next[l.productId] ?? 0) - l.quantity); });
        return { purchased: next };
      }),
    }),
    { name: 'inventory', storage: persistStorage },
  ),
);

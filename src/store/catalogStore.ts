import { create } from 'zustand';
import { api, errorMessage } from '@/services/api/client';
import type { Product } from '@/types';

type Status = 'idle' | 'loading' | 'ready' | 'error';

interface CatalogState {
  products: Product[];
  status: Status;
  error: string | null;
  load: (opts?: { force?: boolean }) => Promise<void>;
}

/** Products come from the API (stock and prices are live). Categories and brands are static in src/data/taxonomy.ts. */
export const useCatalogStore = create<CatalogState>((set, get) => ({
  products: [],
  status: 'idle',
  error: null,
  load: async ({ force } = {}) => {
    if (!force && (get().status === 'loading' || get().status === 'ready')) return;
    if (get().status !== 'ready') set({ status: 'loading', error: null });
    try {
      const { products } = await api.get<{ products: Product[] }>('/catalog');
      // A misrouted /api (e.g. a proxy serving index.html) returns 200 with no JSON body: surface it as an error instead of crashing.
      if (!Array.isArray(products)) throw new Error('The store server sent an unexpected response.');
      set({ products, status: 'ready', error: null });
    } catch (e) {
      if (get().status !== 'ready') set({ status: 'error', error: errorMessage(e) });
    }
  },
}));

export const refreshCatalog = () => useCatalogStore.getState().load({ force: true });

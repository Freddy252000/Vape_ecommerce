import { create } from 'zustand';

interface UiState {
  quickViewId: string | null;
  cartOpen: boolean;
  openQuickView: (id: string) => void;
  closeQuickView: () => void;
  setCartOpen: (open: boolean) => void;
}

export const useUiStore = create<UiState>((set) => ({
  quickViewId: null,
  cartOpen: false,
  openQuickView: (id) => set({ quickViewId: id }),
  closeQuickView: () => set({ quickViewId: null }),
  setCartOpen: (cartOpen) => set({ cartOpen }),
}));

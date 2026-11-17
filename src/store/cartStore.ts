import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { persistStorage } from '@/services/storage/storage';
import { MAX_QTY_PER_LINE } from '@/constants/pricing';
import type { CartItem } from '@/types';

export type AddResult = { status: 'added' | 'clamped' | 'out_of_stock'; quantity: number };

interface CartState {
  items: CartItem[];
  couponCode: string | null;
  add: (productId: string, qty: number, stock: number) => AddResult;
  setQuantity: (productId: string, qty: number, stock: number) => AddResult;
  remove: (productId: string) => void;
  clear: () => void;
  setCoupon: (code: string | null) => void;
}

const cap = (stock: number) => Math.min(stock, MAX_QTY_PER_LINE);

export const useCartStore = create<CartState>()(persist((set, get) => ({
  items: [],
  couponCode: null,
  add: (productId, qty, stock) => {
    if (stock <= 0) return { status: 'out_of_stock', quantity: 0 };
    const existing = get().items.find((i) => i.productId === productId)?.quantity ?? 0;
    const wanted = existing + qty;
    const quantity = Math.min(wanted, cap(stock));
    if (quantity === existing) return { status: 'clamped', quantity };
    set((s) => ({ items: existing ? s.items.map((i) => (i.productId === productId ? { ...i, quantity } : i)) : [...s.items, { productId, quantity }] }));
    return { status: quantity < wanted ? 'clamped' : 'added', quantity };
  },
  setQuantity: (productId, qty, stock) => {
    if (qty <= 0) { get().remove(productId); return { status: 'added', quantity: 0 }; }
    const quantity = Math.min(qty, cap(stock));
    set((s) => ({ items: s.items.map((i) => (i.productId === productId ? { ...i, quantity } : i)) }));
    return { status: quantity < qty ? 'clamped' : 'added', quantity };
  },
  remove: (productId) => set((s) => ({ items: s.items.filter((i) => i.productId !== productId) })),
  clear: () => set({ items: [], couponCode: null }),
  setCoupon: (couponCode) => set({ couponCode }),
}), { name: 'cart', storage: persistStorage }));

export const selectCartCount = (s: CartState) => s.items.reduce((n, i) => n + i.quantity, 0);
export const selectLineQty = (id: string) => (s: CartState) => s.items.find((i) => i.productId === id)?.quantity ?? 0;

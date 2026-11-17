import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { persistStorage } from '@/services/storage/storage';
import { seedOrders } from '@/data/orders';
import type { Order } from '@/types';

interface OrderState { orders: Order[]; add: (o: Order) => void; cancel: (id: string) => Order | undefined }

export const useOrderStore = create<OrderState>()(persist((set, get) => ({
  orders: seedOrders,
  add: (order) => set((s) => ({ orders: [order, ...s.orders] })),
  cancel: (id) => {
    const o = get().orders.find((x) => x.id === id);
    if (!o || o.status !== 'processing') return undefined;
    const updated: Order = { ...o, status: 'cancelled', paymentStatus: o.paymentStatus === 'paid' ? 'refunded' : 'awaiting' };
    set((s) => ({ orders: s.orders.map((x) => (x.id === id ? updated : x)) }));
    return updated;
  },
}), { name: 'orders', storage: persistStorage }));

import { useCallback, useEffect, useState } from 'react';
import { api, errorMessage } from '@/services/api/client';
import type { Order } from '@/types';

/** The signed-in customer's orders, newest first. */
export function useMyOrders() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const reload = useCallback(async () => {
    try { setOrders((await api.get<{ orders: Order[] }>('/orders')).orders); setError(null); }
    catch (e) { setError(errorMessage(e)); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { void reload(); }, [reload]);
  return { orders, loading, error, reload };
}

/** One order. `key` is the guest access key from the confirmation link. */
export function useOrder(id?: string, key?: string | null) {
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    if (!id) return;
    let live = true;
    setLoading(true);
    api.get<{ order: Order }>(`/orders/${id}${key ? `?key=${encodeURIComponent(key)}` : ''}`)
      .then((r) => { if (live) setOrder(r.order); })
      .catch(() => { if (live) setOrder(null); })
      .finally(() => { if (live) setLoading(false); });
    return () => { live = false; };
  }, [id, key]);
  return { order, setOrder, loading };
}

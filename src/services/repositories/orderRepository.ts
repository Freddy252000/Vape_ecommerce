import type { Order } from '@/types';
export function searchOrders(orders: Order[], q: string) {
  const t = q.trim().toLowerCase();
  if (!t) return orders;
  return orders.filter((o) => o.number.toLowerCase().includes(t) || o.lines.some((l) => l.name.toLowerCase().includes(t)));
}

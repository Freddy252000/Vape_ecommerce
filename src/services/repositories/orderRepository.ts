import type { Order } from '@/types';
export const ordersForCustomer = (orders: Order[], id: string, email: string) =>
  orders.filter((o) => o.customerId === id || o.email.toLowerCase() === email.toLowerCase()).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
export function searchOrders(orders: Order[], q: string) {
  const t = q.trim().toLowerCase();
  if (!t) return orders;
  return orders.filter((o) => o.number.toLowerCase().includes(t) || (o.poNumber ?? '').toLowerCase().includes(t) || o.lines.some((l) => l.name.toLowerCase().includes(t)));
}

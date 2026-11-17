import { useMemo } from 'react';
import { useInventoryStore } from '@/store/inventoryStore';
import { withStock } from '@/services/repositories/productRepository';
import type { Product } from '@/types';

export function useCatalog(): Product[] {
  const purchased = useInventoryStore((s) => s.purchased);
  return useMemo(() => withStock(purchased), [purchased]);
}
export function useProductMap() {
  const all = useCatalog();
  return useMemo(() => new Map(all.map((p) => [p.id, p])), [all]);
}
export function useProduct(id?: string) { const m = useProductMap(); return id ? m.get(id) : undefined; }
export function useProductsByIds(ids: string[]) {
  const m = useProductMap();
  return useMemo(() => ids.flatMap((id) => (m.has(id) ? [m.get(id)!] : [])), [ids, m]);
}

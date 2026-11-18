import { useMemo } from 'react';
import { useCatalogStore } from '@/store/catalogStore';
import type { Product } from '@/types';

export function useCatalog(): Product[] {
  return useCatalogStore((s) => s.products);
}
export const useCatalogStatus = () => useCatalogStore((s) => s.status);
export const useCatalogLoading = () => useCatalogStore((s) => s.status === 'idle' || s.status === 'loading');
export function useProductMap() {
  const all = useCatalog();
  return useMemo(() => new Map(all.map((p) => [p.id, p])), [all]);
}
export function useProduct(id?: string) { const m = useProductMap(); return id ? m.get(id) : undefined; }
export function useProductsByIds(ids: string[]) {
  const m = useProductMap();
  return useMemo(() => ids.flatMap((id) => (m.has(id) ? [m.get(id)!] : [])), [ids, m]);
}

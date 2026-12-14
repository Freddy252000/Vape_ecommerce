import { useCallback, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { SORT_OPTIONS, type SortValue } from '@/constants/catalog';
import type { ProductQuery } from '@/services/repositories/productRepository';
import type { Department, NicType } from '@/types';

const list = (v: string | null) => (v ? v.split(',').filter(Boolean) : []);
const num = (v: string | null) => (v && !Number.isNaN(Number(v)) ? Number(v) : undefined);

export function useShopParams(fixed: { category?: string; deals?: boolean; department?: Department } = {}) {
  const [params, setParams] = useSearchParams();
  const query: ProductQuery = useMemo(() => {
    const sort = params.get('sort') as SortValue | null;
    return {
      q: params.get('q') ?? undefined,
      department: fixed.department,
      categories: fixed.category ? [fixed.category] : list(params.get('category')),
      brands: list(params.get('brand')),
      nic: list(params.get('nic')) as NicType[],
      min: num(params.get('min')), max: num(params.get('max')),
      inStock: params.get('stock') === 'in',
      deals: fixed.deals || params.get('deals') === '1',
      sort: sort && SORT_OPTIONS.some((o) => o.value === sort) ? sort : 'featured',
      page: num(params.get('page')) ?? 1,
    };
  }, [params, fixed.category, fixed.deals, fixed.department]);

  const update = useCallback((patch: Record<string, string | string[] | number | boolean | undefined | null>, keepPage = false) => {
    setParams((prev) => {
      const next = new URLSearchParams(prev);
      Object.entries(patch).forEach(([k, v]) => {
        const val = Array.isArray(v) ? v.join(',') : v === true ? (k === 'stock' ? 'in' : '1') : v == null || v === false || v === '' ? '' : String(v);
        if (val) next.set(k, val); else next.delete(k);
      });
      if (!keepPage) next.delete('page');
      return next;
    });
  }, [setParams]);
  // Keeps the Deals / Shop department tab (?dept=) when clearing filters.
  const clear = useCallback(() => setParams((prev) => { const n = new URLSearchParams(); const d = prev.get('dept'); if (d) n.set('dept', d); return n; }), [setParams]);
  const activeCount = (fixed.category ? 0 : query.categories?.length ?? 0) + (query.brands?.length ?? 0) + (query.nic?.length ?? 0) + (query.min != null ? 1 : 0) + (query.max != null ? 1 : 0) + (query.inStock ? 1 : 0) + (query.deals && !fixed.deals ? 1 : 0) + (query.q ? 1 : 0);
  return { query, update, clear, activeCount };
}

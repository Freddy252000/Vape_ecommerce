import { useMemo } from 'react';
import { useCartStore } from '@/store/cartStore';
import { useProductMap } from '@/hooks/useCatalog';
import { computeTotals, priceLines } from '@/services/pricing';
import type { ShippingMethod } from '@/types';

/** Display totals for the basket. The server recalculates them from its own prices when the order is placed. */
export function useCartSummary(shippingMethod: ShippingMethod = 'standard') {
  const items = useCartStore((s) => s.items);
  const coupon = useCartStore((s) => s.coupon) ?? undefined;
  const map = useProductMap();
  return useMemo(() => {
    const lines = priceLines(items, (id) => map.get(id));
    const totals = computeTotals(lines, { coupon, shippingMethod });
    const count = lines.reduce((n, l) => n + l.quantity, 0);
    const stockIssues = lines.filter((l) => l.quantity > l.product.stock);
    return { lines, totals, coupon, count, stockIssues };
  }, [items, coupon, map, shippingMethod]);
}

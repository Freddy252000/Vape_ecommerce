import { useMemo } from 'react';
import { useCartStore } from '@/store/cartStore';
import { useProductMap } from '@/hooks/useCatalog';
import { computeTotals, priceLines } from '@/services/pricing';
import { findCoupon } from '@/data/coupons';
import { MIN_ORDER } from '@/constants/pricing';
import type { ShippingMethod } from '@/types';

export function useCartSummary(shippingMethod: ShippingMethod = 'standard') {
  const items = useCartStore((s) => s.items);
  const code = useCartStore((s) => s.couponCode);
  const map = useProductMap();
  return useMemo(() => {
    const lines = priceLines(items, (id) => map.get(id));
    const coupon = code ? findCoupon(code) : undefined;
    const totals = computeTotals(lines, { coupon, shippingMethod });
    const count = lines.reduce((n, l) => n + l.quantity, 0);
    const stockIssues = lines.filter((l) => l.quantity > l.product.stock);
    const belowMinimum = totals.subtotal < MIN_ORDER;
    return { lines, totals, coupon, count, stockIssues, belowMinimum };
  }, [items, code, map, shippingMethod]);
}

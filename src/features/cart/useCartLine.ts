import toast from 'react-hot-toast';
import { selectLineQty, useCartStore } from '@/store/cartStore';
import { MAX_QTY_PER_LINE } from '@/constants/pricing';
import type { Product } from '@/types';

/** Quantity of one product in the basket, with a setter that respects stock. Setting 0 removes the line. */
export function useCartLine(p: Product) {
  const qty = useCartStore(selectLineQty(p.id));
  const setQuantity = useCartStore((s) => s.setQuantity);
  const add = useCartStore((s) => s.add);
  const max = Math.min(p.stock, MAX_QTY_PER_LINE);
  const set = (q: number) => {
    if (qty === 0 && q > 0) { const r = add(p.id, q, p.stock); if (r.status === 'clamped') toast(`Only ${p.stock} available.`, { icon: '⚠️', id: `qty-${p.id}` }); return; }
    const r = setQuantity(p.id, q, p.stock);
    if (r.status === 'clamped') toast(`Only ${p.stock} available.`, { icon: '⚠️', id: `qty-${p.id}` });
    if (q === 0) toast(`Removed ${p.flavour ?? p.name}`, { id: `rm-${p.id}` });
  };
  return { qty, set, max };
}

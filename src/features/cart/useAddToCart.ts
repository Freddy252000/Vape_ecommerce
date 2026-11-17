import toast from 'react-hot-toast';
import { useCartStore } from '@/store/cartStore';
import type { Product } from '@/types';

export function useAddToCart() {
  const add = useCartStore((s) => s.add);
  return (p: Product, qty = 1, opts: { silent?: boolean } = {}) => {
    const r = add(p.id, qty, p.stock);
    if (r.status === 'out_of_stock') toast.error(`${p.name} is out of stock.`);
    else if (r.status === 'clamped') toast(`Only ${p.stock.toLocaleString()} in stock. Your basket has the maximum (${r.quantity}).`, { icon: '⚠️', id: `max-${p.id}` });
    else if (!opts.silent) toast.success(`${qty > 1 ? `${qty} × ` : ''}${p.flavour ?? p.name} added to order`, { id: `add-${p.id}` });
    return r;
  };
}

import { Link } from 'react-router-dom';
import { ShoppingCart } from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import { Rating, StockBadge, Stepper } from '@/components/ui/Misc';
import { ModelImage } from './ModelImage';
import { FavouriteButton } from './FavouriteButton';
import { useUiStore } from '@/store/uiStore';
import { useProduct } from '@/hooks/useCatalog';
import { useCartLine } from '@/features/cart/useCartLine';
import { useAddToCart } from '@/features/cart/useAddToCart';
import { modelLabel } from '@/features/products/modelLabel';
import { getBrand } from '@/data/catalog';
import { marginPercent } from '@/services/pricing';
import { formatMoney } from '@/utils/money';
import type { Product } from '@/types';

export function QuickViewModal() {
  const id = useUiStore((s) => s.quickViewId);
  const close = useUiStore((s) => s.closeQuickView);
  const p = useProduct(id ?? undefined);
  return (
    <Modal open={!!p} onClose={close} title={p?.name} hideTitle className="sm:max-w-3xl">
      {p && <Body p={p} close={close} />}
    </Modal>
  );
}

function Body({ p, close }: { p: Product; close: () => void }) {
  const { qty, set, max } = useCartLine(p);
  const add = useAddToCart();
  const setCartOpen = useUiStore((s) => s.setCartOpen);
  return (
    <div className="grid gap-6 sm:grid-cols-2">
      <div className="aspect-square rounded-2xl bg-white p-3"><ModelImage spec={p.model} label={modelLabel(p)} alt={p.name} bg={false} /></div>
      <div className="flex flex-col">
        <span className="text-sm font-bold uppercase tracking-wide text-grape-300">{getBrand(p.brandId)?.name}</span>
        <h2 className="mt-1 text-3xl leading-none">{p.name}</h2>
        <div className="mt-2"><Rating value={p.rating} count={p.reviewCount} /></div>
        <p className="mt-3 font-display text-4xl font-extrabold text-lime">{formatMoney(p.price)} <span className="text-base font-semibold text-fg-3">ex VAT</span></p>
        <p className="text-sm text-fg-2">RRP {formatMoney(p.rrp)}, {marginPercent(p)}% margin</p>
        <StockBadge stock={p.stock} />
        <p className="mt-3 text-[15px] leading-relaxed text-fg-2">{p.description}</p>
        <div className="mt-auto space-y-2 pt-5">
          {qty === 0 ? (
            <div className="flex gap-2">
              <button className="btn btn-md btn-grape flex-1" disabled={p.stock <= 0} onClick={() => add(p)}><ShoppingCart size={18} />{p.stock > 0 ? 'Add to order' : 'Out of stock'}</button>
              <FavouriteButton product={p} className="h-11 w-11" />
            </div>
          ) : (
            <div className="flex gap-2">
              <Stepper value={qty} max={max} onChange={set} full />
              <button className="btn btn-md btn-lime h-12 shrink-0" onClick={() => { close(); setCartOpen(true); }}>View cart</button>
            </div>
          )}
          <Link to={`/product/${p.id}`} onClick={close} className="link inline-block text-sm">Full details and 3D view</Link>
        </div>
      </div>
    </div>
  );
}

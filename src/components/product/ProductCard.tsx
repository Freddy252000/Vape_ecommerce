import { Link } from 'react-router-dom';
import { Crown, Eye, ShoppingCart, Sparkles, Star, Tag, Zap } from 'lucide-react';
import { ModelImage } from './ModelImage';
import { FavouriteButton } from './FavouriteButton';
import { Skeleton, StockBadge, Stepper } from '@/components/ui/Misc';
import { badgeFor } from '@/services/repositories/productRepository';
import { marginPercent, tierUnitPrice } from '@/services/pricing';
import { modelLabel } from '@/features/products/modelLabel';
import { useCartLine } from '@/features/cart/useCartLine';
import { useAddToCart } from '@/features/cart/useAddToCart';
import { useUiStore } from '@/store/uiStore';
import { formatMoney } from '@/utils/money';
import { cn } from '@/utils/format';
import type { Product } from '@/types';

const TONES = {
  gold: { cls: 'from-blue-600 to-blue-500 text-white', icon: Crown, iconCls: 'text-amber-300' },
  grape: { cls: 'from-grape-700 to-grape-500 text-white', icon: Star, iconCls: 'text-white' },
  cyan: { cls: 'from-cyan-600 to-cyan-400 text-white', icon: Sparkles, iconCls: 'text-white' },
  lime: { cls: 'from-lime-600 to-lime text-lime-900', icon: Zap, iconCls: 'text-lime-900' },
};

export function ProductCard({ product }: { product: Product }) {
  const { qty, set, max } = useCartLine(product);
  const addToCart = useAddToCart();
  const openQuickView = useUiStore((s) => s.openQuickView);
  const setCartOpen = useUiStore((s) => s.setCartOpen);
  const badge = badgeFor(product);
  const out = product.stock <= 0;
  const to = `/product/${product.id}`;
  const T = badge ? TONES[badge.tone] : null;

  return (
    <article className="group relative flex flex-col overflow-hidden rounded-2xl bg-white text-card-ink shadow-card ring-1 ring-white/10">
      {badge && T && (
        <span className={cn('absolute left-0 top-0 z-10 flex items-center gap-1 rounded-br-xl bg-gradient-to-r py-1 pl-2 pr-3 font-display text-[13px] font-bold uppercase tracking-wide sm:text-sm', T.cls)}>
          <T.icon size={14} className={T.iconCls} fill="currentColor" />{badge.label}
        </span>
      )}
      <FavouriteButton product={product} className="absolute right-2 top-2 z-10" />
      <div className="relative aspect-square bg-gradient-to-b from-card-soft to-white">
        <Link to={to} tabIndex={-1} aria-hidden className="block h-full p-2"><ModelImage spec={product.model} label={modelLabel(product)} alt={product.name} className={cn(out && 'opacity-50 grayscale')} bg={false} /></Link>
        <button type="button" onClick={() => openQuickView(product.id)} className="absolute bottom-2 right-2 flex h-8 items-center gap-1 rounded-full bg-night-900/85 px-2.5 text-xs font-semibold text-white opacity-100 backdrop-blur transition-opacity sm:opacity-0 sm:group-focus-within:opacity-100 sm:group-hover:opacity-100">
          <Eye size={14} />Quick view
        </button>
      </div>

      <div className="flex flex-1 flex-col p-3 pt-2">
        <h3 className="font-sans text-[15px] font-bold normal-case leading-snug tracking-normal sm:text-base">
          <Link to={to} className="line-clamp-2 hover:text-grape-600">{product.flavour ? product.name.split(':')[0] : product.name}</Link>
        </h3>
        {product.flavour && <p className="mt-0.5 truncate font-display text-[15px] font-bold uppercase tracking-wide text-blue-600">{product.flavour}</p>}
        <p className="mt-0.5 text-xs font-medium uppercase tracking-wide text-card-mute">{product.meta}</p>

        <div className="mt-2 flex">
          <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-md bg-lime/30 px-1.5 py-0.5 font-display text-[12px] font-bold uppercase tracking-wide text-lime-700 sm:px-2 sm:text-[13px]"><Tag size={12} />Wholesale price</span>
        </div>
        <div className="mt-1 flex flex-wrap items-baseline gap-x-2">
          <span className="font-display text-[30px] font-extrabold leading-none text-price">{formatMoney(product.price)}</span>
          {product.wasPrice ? <span className="text-base font-semibold text-card-mute line-through">{formatMoney(product.wasPrice)}</span>
            : <span className="text-sm font-semibold text-card-mute"><span className="line-through">{formatMoney(product.rrp)}</span> RRP</span>}
        </div>
        <p className="mt-1 text-xs text-card-mute">ex VAT. 10+ {formatMoney(tierUnitPrice(product.price, 10))}. <b className="text-card-ink">{marginPercent(product)}% margin</b></p>
        <div className="mt-1"><StockBadge stock={product.stock} light /></div>

        <div className="mt-auto pt-3">
          {qty === 0 ? (
            <button type="button" disabled={out} onClick={() => addToCart(product)} className="btn btn-md btn-grape w-full">
              <ShoppingCart size={18} />{out ? 'Out of stock' : 'Add to order'}
            </button>
          ) : (
            <div className="flex flex-col gap-2 xl:flex-row">
              <Stepper value={qty} max={max} onChange={set} size="sm" tone="light" full label={`Quantity of ${product.flavour ?? product.name}`} />
              <button type="button" onClick={() => setCartOpen(true)} className="btn btn-sm btn-lime h-10 shrink-0">View cart</button>
            </div>
          )}
        </div>
      </div>
    </article>
  );
}

export function ProductCardSkeleton() {
  return <div className="overflow-hidden rounded-2xl bg-white/5 p-3"><Skeleton className="aspect-square" /><Skeleton className="mt-3 h-4 w-4/5" /><Skeleton className="mt-2 h-3 w-1/2" /><Skeleton className="mt-3 h-8 w-1/2" /><Skeleton className="mt-3 h-11 w-full" /></div>;
}

export function ProductGrid({ products, loading, skeletons = 8, cols = 'lg:grid-cols-4' }: { products: Product[]; loading?: boolean; skeletons?: number; cols?: string }) {
  return (
    <div className={cn('grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3', cols)}>
      {loading ? Array.from({ length: skeletons }, (_, i) => <ProductCardSkeleton key={i} />) : products.map((p) => <ProductCard key={p.id} product={p} />)}
    </div>
  );
}

import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import type { z } from 'zod';
import toast from 'react-hot-toast';
import { AlertTriangle, BadgeCheck, Check, ShoppingCart, Star, Truck, Zap } from 'lucide-react';
import { useCatalog, useCatalogLoading, useProduct, useProductsByIds } from '@/hooks/useCatalog';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { relatedProducts } from '@/services/repositories/productRepository';
import { dealPercent } from '@/services/pricing';
import { errorMessage } from '@/services/api/client';
import { useAddToCart } from '@/features/cart/useAddToCart';
import { useCartLine } from '@/features/cart/useCartLine';
import { useProductReviews } from '@/features/reviews/useProductReviews';
import { modelLabel } from '@/features/products/modelLabel';
import { useSessionStore } from '@/store/sessionStore';
import { useUiStore } from '@/store/uiStore';
import { useCurrentCustomer } from '@/store/authStore';
import { departmentOf, getBrand, getCategory } from '@/data/taxonomy';
import { NICOTINE_WARNING } from '@/data/content';
import { FREE_SHIPPING_THRESHOLD, MAX_QTY_PER_LINE, SHIPPING_LABELS } from '@/constants/pricing';
import { reviewSchema } from '@/features/checkout/schemas';
import { ProductViewer3D } from '@/components/product/ProductViewer3D';
import { ProductGrid } from '@/components/product/ProductCard';
import { FavouriteButton } from '@/components/product/FavouriteButton';
import { Breadcrumbs, Rating, SectionHeader, Skeleton, StockBadge, Stepper } from '@/components/ui/Misc';
import { TextAreaField, TextField } from '@/components/forms/Field';
import { formatMoney } from '@/utils/money';
import { cn, formatDate } from '@/utils/format';
import type { Product } from '@/types';
import NotFoundPage from './NotFoundPage';

export default function ProductPage() {
  const { id } = useParams();
  const p = useProduct(id);
  const all = useCatalog();
  const viewed = useSessionStore((s) => s.viewed);
  const recentIds = useSessionStore((s) => s.recent);
  const recent = useProductsByIds(useMemo(() => recentIds.filter((x) => x !== id).slice(0, 4), [recentIds, id]));
  const related = useMemo(() => (p ? relatedProducts(all, p) : []), [all, p]);
  useDocumentTitle(p?.name ?? 'Product not found');
  const loading = useCatalogLoading();
  useEffect(() => { if (p) viewed(p.id); }, [p?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!p && loading) return <div className="container-x grid gap-6 py-8 lg:grid-cols-2"><Skeleton className="aspect-square w-full" /><div className="space-y-4"><Skeleton className="h-12 w-3/4" /><Skeleton className="h-8 w-1/2" /><Skeleton className="h-56 w-full" /></div></div>;
  if (!p) return <NotFoundPage message="We couldn’t find that product. It may have been discontinued." />;
  const cat = getCategory(p.categorySlug);

  return (
    <div className="container-x py-5">
      <Breadcrumbs items={[{ label: 'Home', to: '/' }, { label: cat?.name ?? 'Shop', to: `/category/${p.categorySlug}` }, { label: p.flavour ?? p.name }]} />
      <div className="grid gap-6 lg:grid-cols-2 lg:gap-10">
        <div className="lg:sticky lg:top-[136px] lg:self-start">
          <div className="relative aspect-square overflow-hidden rounded-3xl border border-white/10 bg-[radial-gradient(70%_60%_at_50%_35%,rgba(139,92,246,.45),rgba(12,10,42,.2)_70%)]">
            <ProductViewer3D spec={p.model} label={modelLabel(p)} alt={p.name} />
            {dealPercent(p) > 0 && <span className="absolute right-3 top-3 rounded-full bg-lime px-3 py-1 font-display text-lg font-extrabold text-lime-900">−{dealPercent(p)}%</span>}
          </div>
          {p.nicType !== 'none' && (
            <p className="mt-3 flex items-start gap-2 rounded-xl bg-white p-3 text-sm font-bold text-black"><AlertTriangle size={18} className="mt-0.5 shrink-0" />WARNING: {NICOTINE_WARNING}</p>
          )}
        </div>
        <BuyBox p={p} />
      </div>
      <Details p={p} />
      {related.length > 0 && <section className="mt-14"><SectionHeader title="Goes well with" sub="Refills, coils and matching hardware" /><ProductGrid products={related} /></section>}
      {recent.length > 0 && <section className="mt-12"><SectionHeader title="Recently viewed" /><ProductGrid products={recent} /></section>}
    </div>
  );
}

function BuyBox({ p }: { p: Product }) {
  const { qty, set, max } = useCartLine(p);
  const [pick, setPick] = useState(1);
  const add = useAddToCart();
  const setCartOpen = useUiStore((s) => s.setCartOpen);
  const navigate = useNavigate();
  const out = p.stock <= 0;
  useEffect(() => { setPick((v) => Math.min(Math.max(1, v), Math.max(1, max))); }, [max]);

  return (
    <div>
      <Link to={`/shop?brand=${p.brandId}`} className="font-display text-lg font-bold uppercase tracking-wide text-grape-300 hover:text-grape-400">{getBrand(p.brandId)?.name}</Link>
      <h1 className="mt-1 text-[40px] leading-[0.95] sm:text-5xl">{p.name.split(':')[0]}</h1>
      {p.flavour && <p className="mt-1 font-display text-2xl font-bold uppercase tracking-wide text-cyan-300">{p.flavour}</p>}
      <p className="mt-1 text-sm uppercase tracking-wide text-fg-3">{p.meta}</p>
      <div className="mt-3 flex flex-wrap items-center gap-3"><Rating value={p.rating} count={p.reviewCount} /><StockBadge stock={p.stock} /></div>

      <div className="panel mt-5 p-4 sm:p-5">
        <div className="flex flex-wrap items-baseline gap-x-3">
          <span className="font-display text-5xl font-extrabold leading-none text-lime">{formatMoney(p.price)}</span>
          {p.wasPrice && <span className="text-lg text-fg-3 line-through">{formatMoney(p.wasPrice)}</span>}
          {dealPercent(p) > 0 && <span className="rounded-md bg-lime/20 px-2 py-0.5 text-sm font-bold text-lime">Save {formatMoney(p.wasPrice! - p.price)}</span>}
        </div>
        <p className="mt-1 text-sm text-fg-2">{p.packSize > 1 ? `Pack of ${p.packSize}` : 'Single unit'}. Price includes VAT.</p>

        <div className="mt-4">
          {qty === 0 ? (
            <>
              <Stepper value={pick} min={1} max={Math.max(1, max)} onChange={setPick} label="Quantity to add" />
              <div className="mt-3 grid gap-2 sm:grid-cols-2">
                <button disabled={out} onClick={() => add(p, pick)} className="btn btn-lg btn-grape"><ShoppingCart size={20} />{out ? 'Out of stock' : 'Add to basket'}</button>
                <button disabled={out} onClick={() => { if (add(p, pick, { silent: true }).status !== 'out_of_stock') navigate('/checkout'); }} className="btn btn-lg btn-lime"><Zap size={20} fill="currentColor" />Buy now</button>
              </div>
            </>
          ) : (
            <>
              <p className="mb-2 text-sm font-semibold text-lime">{qty} in your basket.</p>
              <div className="grid gap-2 sm:grid-cols-[1fr_auto]">
                <Stepper value={qty} max={max} onChange={set} full label="Quantity in basket" />
                <button onClick={() => setCartOpen(true)} className="btn btn-lg btn-lime">View basket</button>
              </div>
            </>
          )}
          <p className="mt-2 text-xs text-fg-3">Limit {MAX_QTY_PER_LINE} per order.</p>
          <FavouriteButton product={p} withLabel className="mt-3 w-full" />
        </div>
      </div>

      <ul className="mt-5 space-y-2">{p.highlights.map((h) => <li key={h} className="flex gap-2.5"><Check size={18} className="mt-0.5 shrink-0 text-lime" />{h}</li>)}</ul>
      <dl className="mt-5 grid grid-cols-2 gap-x-4 gap-y-1.5 text-sm">
        <dt className="text-fg-3">SKU</dt><dd className="font-semibold">{p.sku}</dd>
        <dt className="text-fg-3">Sold as</dt><dd className="font-semibold">{p.packSize > 1 ? `Pack of ${p.packSize}` : 'Single unit'}</dd>
        {departmentOf(p.categorySlug) !== 'sweets' && <><dt className="text-fg-3">Nicotine</dt><dd className="font-semibold">{p.nicotine}</dd></>}
      </dl>
      <p className="mt-4 flex items-center gap-2 text-sm text-fg-2"><Truck size={17} className="text-lime" />{SHIPPING_LABELS.nextday.name}: {SHIPPING_LABELS.nextday.eta.toLowerCase()}. Free standard delivery over {formatMoney(FREE_SHIPPING_THRESHOLD)}.</p>
    </div>
  );
}

const TABS = ['Description', 'Specifications', 'Reviews'] as const;
function Details({ p }: { p: Product }) {
  const [tab, setTab] = useState<(typeof TABS)[number]>('Description');
  const { list } = useProductReviews(p.id);
  return (
    <section className="mt-12" id="details">
      <div role="tablist" aria-label="Product information" className="flex gap-1 overflow-x-auto border-b border-white/10 no-scrollbar">
        {TABS.map((t) => <button key={t} role="tab" aria-selected={tab === t} onClick={() => setTab(t)} className={cn('-mb-px shrink-0 border-b-2 px-4 py-3 font-display text-xl font-bold uppercase', tab === t ? 'border-lime text-fg' : 'border-transparent text-fg-3 hover:text-fg')}>{t}{t === 'Reviews' && ` (${list.length})`}</button>)}
      </div>
      <div role="tabpanel" className="pt-6">
        {tab === 'Description' && (
          <div className="grid max-w-4xl gap-6 md:grid-cols-[1.4fr_1fr]">
            <div className="space-y-3 text-[17px] leading-relaxed text-fg-2">
              <p>{p.description}</p>
              {p.flavour && <p><b className="text-fg">Flavour profile:</b> {p.flavourNotes}</p>}
              <p>Compliant with UK TPD rules and notified to the MHRA. For adults 18+ only; ID is checked on delivery.</p>
            </div>
            <div className="panel p-5">
              <p className="font-display text-xl font-bold uppercase">Why customers love it</p>
              <ul className="mt-2 space-y-1.5 text-fg-2">
                {p.reviewCount > 0 && <li>Rated {p.rating.toFixed(1)} out of 5 by {p.reviewCount.toLocaleString()} customers</li>}
                <li>{p.sold.toLocaleString()} sold</li>
                <li>{p.packSize > 1 ? `${p.packSize} per pack` : 'Fast, ID-checked delivery'}</li>
              </ul>
            </div>
          </div>
        )}
        {tab === 'Specifications' && (
          <dl className="grid max-w-3xl overflow-hidden rounded-2xl border border-white/10 sm:grid-cols-2">
            {Object.entries({ Brand: getBrand(p.brandId)?.name ?? '', ...(p.flavour ? { Flavour: p.flavour } : {}), ...p.specs, SKU: p.sku, Barcode: p.barcode }).map(([k, v]) => (
              <div key={k} className="flex justify-between gap-4 border-b border-white/10 px-5 py-3"><dt className="text-fg-3">{k}</dt><dd className="text-right font-semibold">{v}</dd></div>
            ))}
          </dl>
        )}
        {tab === 'Reviews' && <Reviews p={p} />}
      </div>
    </section>
  );
}

type RV = z.infer<typeof reviewSchema>;

function Reviews({ p }: { p: Product }) {
  const { list, dist, add: addReview } = useProductReviews(p.id);
  const me = useCurrentCustomer();
  const [open, setOpen] = useState(false);
  const { register, handleSubmit, setValue, watch, reset, formState: { errors } } = useForm<RV>({ resolver: zodResolver(reviewSchema), defaultValues: { author: me?.name ?? '', title: '', body: '', rating: 0 } });
  const total = list.length || 1;
  return (
    <div className="grid gap-8 lg:grid-cols-[280px_1fr]">
      <div>
        {p.reviewCount > 0 ? (
          <>
            <p className="font-display text-6xl font-extrabold leading-none">{p.rating.toFixed(1)}</p>
            <p className="mt-1 text-sm text-fg-3">from {p.reviewCount.toLocaleString()} customer ratings</p>
          </>
        ) : (
          <>
            <p className="font-display text-3xl font-extrabold uppercase leading-none">No reviews yet</p>
            <p className="mt-1 text-sm text-fg-3">Be the first to share what you think.</p>
          </>
        )}
        <div className="mt-4 space-y-1.5">{dist.map((d) => <div key={d.star} className="flex items-center gap-2 text-sm"><span className="w-10 text-fg-2">{d.star} star</span><span className="h-2 flex-1 overflow-hidden rounded-full bg-white/10"><span className="block h-full rounded-full bg-amber-400" style={{ width: `${(d.count / total) * 100}%` }} /></span><span className="w-5 text-right text-fg-3">{d.count}</span></div>)}</div>
        <button onClick={() => setOpen((o) => !o)} className="btn btn-md btn-outline mt-5 w-full">{open ? 'Cancel' : 'Write a review'}</button>
      </div>
      <div>
        {open && (
          <form noValidate onSubmit={handleSubmit(async (v) => { try { await addReview(v); toast.success('Thanks! Your review is live.'); reset({ author: me?.name ?? '', title: '', body: '', rating: 0 }); setOpen(false); } catch (e) { toast.error(errorMessage(e)); } })} className="panel mb-6 space-y-4 p-5">
            <div>
              <span className="label">Your rating</span>
              <div className="flex gap-1" role="radiogroup" aria-label="Your rating">{[1, 2, 3, 4, 5].map((i) => <button key={i} type="button" role="radio" aria-checked={watch('rating') === i} aria-label={`${i} star${i > 1 ? 's' : ''}`} onClick={() => setValue('rating', i, { shouldValidate: true })}><Star size={28} className={i <= watch('rating') ? 'fill-amber-400 text-amber-400' : 'text-white/25'} /></button>)}</div>
              {errors.rating && <p role="alert" className="mt-1 text-sm text-red-300">{errors.rating.message}</p>}
            </div>
            <div className="grid gap-4 sm:grid-cols-2"><TextField label="Name" {...register('author')} error={errors.author?.message} /><TextField label="Headline" {...register('title')} error={errors.title?.message} /></div>
            <TextAreaField label="Review" {...register('body')} error={errors.body?.message} placeholder="How’s the flavour? How long does it last?" />
            <button className="btn btn-md btn-grape">Post review</button>
          </form>
        )}
        <ul className="divide-y divide-white/10">
          {list.map((r) => (
            <li key={r.id} className="py-4 first:pt-0">
              <div className="flex items-center gap-2"><span className="flex">{[1, 2, 3, 4, 5].map((i) => <Star key={i} size={15} className={i <= r.rating ? 'fill-amber-400 text-amber-400' : 'text-white/20'} />)}</span><b>{r.title}</b></div>
              <p className="mt-1.5 text-fg-2">{r.body}</p>
              <p className="mt-1.5 flex flex-wrap items-center gap-x-2 text-sm text-fg-3">{r.author}, {formatDate(r.date)}{r.verified && <span className="inline-flex items-center gap-1 font-semibold text-lime"><BadgeCheck size={14} />Verified buyer</span>}</p>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

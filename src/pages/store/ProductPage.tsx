import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import toast from 'react-hot-toast';
import { AlertTriangle, BadgeCheck, Check, ShoppingCart, Star, Truck, Zap } from 'lucide-react';
import { useCatalog, useProduct, useProductsByIds } from '@/hooks/useCatalog';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { relatedProducts } from '@/services/repositories/productRepository';
import { dealPercent, marginPercent, tierFor, tierUnitPrice } from '@/services/pricing';
import { useAddToCart } from '@/features/cart/useAddToCart';
import { useCartLine } from '@/features/cart/useCartLine';
import { useProductReviews } from '@/features/reviews/useProductReviews';
import { modelLabel } from '@/features/products/modelLabel';
import { useSessionStore } from '@/store/sessionStore';
import { useReviewStore } from '@/store/reviewStore';
import { useUiStore } from '@/store/uiStore';
import { useCurrentCustomer } from '@/store/authStore';
import { getBrand, getCategory } from '@/data/catalog';
import { NICOTINE_WARNING } from '@/data/content';
import { SHIPPING_LABELS, TIERS } from '@/constants/pricing';
import { ProductViewer3D } from '@/components/product/ProductViewer3D';
import { ProductGrid } from '@/components/product/ProductCard';
import { FavouriteButton } from '@/components/product/FavouriteButton';
import { Breadcrumbs, Rating, SectionHeader, StockBadge, Stepper } from '@/components/ui/Misc';
import { TextAreaField, TextField } from '@/components/forms/Field';
import { formatMoney } from '@/utils/money';
import { cn, formatDate } from '@/utils/format';
import { uid } from '@/utils/id';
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
  useEffect(() => { if (p) viewed(p.id); }, [p?.id]); // eslint-disable-line react-hooks/exhaustive-deps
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
  const [pick, setPick] = useState(10);
  const add = useAddToCart();
  const setCartOpen = useUiStore((s) => s.setCartOpen);
  const navigate = useNavigate();
  const out = p.stock <= 0;
  const shown = qty || pick;
  const current = tierFor(shown);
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
          <span className="font-display text-5xl font-extrabold leading-none text-lime">{formatMoney(tierUnitPrice(p.price, shown))}</span>
          <span className="text-fg-3">per {p.packSize > 1 ? `${p.packSize}-pack` : 'unit'}, ex VAT</span>
          {p.wasPrice && <span className="text-lg text-fg-3 line-through">{formatMoney(p.wasPrice)}</span>}
        </div>
        <p className="mt-1 text-sm text-fg-2">RRP {formatMoney(p.rrp)} inc VAT, so <b className="text-fg">{marginPercent({ price: tierUnitPrice(p.price, shown), rrp: p.rrp })}% margin</b> at this tier.</p>

        <table className="mt-4 w-full overflow-hidden rounded-xl text-left text-sm">
          <caption className="sr-only">Wholesale quantity tiers</caption>
          <thead className="bg-white/5 text-fg-3"><tr><th className="px-3 py-2 font-semibold">Quantity</th><th className="px-3 py-2 font-semibold">Unit price</th><th className="px-3 py-2 font-semibold">Saving</th></tr></thead>
          <tbody>
            {TIERS.map((t, i) => {
              const active = t.min === current.min;
              return (
                <tr key={t.min} className={cn('border-t border-white/5', active && 'bg-lime/15')}>
                  <td className="px-3 py-2 font-semibold">{t.min}{TIERS[i + 1] ? `–${TIERS[i + 1].min - 1}` : '+'}{active && <span className="ml-2 rounded bg-lime px-1.5 text-[11px] font-bold uppercase text-lime-900">Yours</span>}</td>
                  <td className="px-3 py-2 font-display text-lg font-bold">{formatMoney(tierUnitPrice(p.price, t.min))}</td>
                  <td className="px-3 py-2 text-fg-2">{t.off ? `${t.off}% off` : '—'}</td>
                </tr>
              );
            })}
          </tbody>
        </table>

        <div className="mt-4">
          {qty === 0 ? (
            <>
              <div className="flex flex-wrap items-center gap-2">
                <Stepper value={pick} min={1} max={Math.max(1, max)} onChange={setPick} label="Quantity to add" />
                {[10, 50, 100].map((n) => <button key={n} type="button" disabled={out || n > max} onClick={() => setPick(n)} className={cn('btn btn-sm h-12 border', pick === n ? 'border-lime bg-lime/15 text-lime' : 'border-white/15 text-fg-2')}>{n}</button>)}
              </div>
              <div className="mt-3 grid gap-2 sm:grid-cols-2">
                <button disabled={out} onClick={() => add(p, pick)} className="btn btn-lg btn-grape"><ShoppingCart size={20} />{out ? 'Out of stock' : `Add ${pick} to order`}</button>
                <button disabled={out} onClick={() => { if (add(p, pick, { silent: true }).status !== 'out_of_stock') navigate('/checkout'); }} className="btn btn-lg btn-lime"><Zap size={20} fill="currentColor" />Buy now</button>
              </div>
            </>
          ) : (
            <>
              <p className="mb-2 text-sm font-semibold text-lime">{qty} in your order. Adjust the quantity here.</p>
              <div className="grid gap-2 sm:grid-cols-[1fr_auto]">
                <Stepper value={qty} max={max} onChange={set} full label="Quantity in order" />
                <button onClick={() => setCartOpen(true)} className="btn btn-lg btn-lime">View cart</button>
              </div>
              <div className="mt-2 flex gap-2">{[10, 50, 100].map((n) => <button key={n} type="button" disabled={qty + n > max} onClick={() => set(qty + n)} className="btn btn-sm btn-outline flex-1">+{n}</button>)}</div>
            </>
          )}
          <FavouriteButton product={p} withLabel className="mt-3 w-full" />
        </div>
      </div>

      <ul className="mt-5 space-y-2">{p.highlights.map((h) => <li key={h} className="flex gap-2.5"><Check size={18} className="mt-0.5 shrink-0 text-lime" />{h}</li>)}</ul>
      <dl className="mt-5 grid grid-cols-2 gap-x-4 gap-y-1.5 text-sm">
        <dt className="text-fg-3">SKU</dt><dd className="font-semibold">{p.sku}</dd>
        <dt className="text-fg-3">Barcode (EAN-13)</dt><dd className="font-semibold tabular-nums">{p.barcode}</dd>
        <dt className="text-fg-3">Sold as</dt><dd className="font-semibold">{p.packSize > 1 ? `Pack of ${p.packSize}` : 'Single unit'}</dd>
        <dt className="text-fg-3">Nicotine</dt><dd className="font-semibold">{p.nicotine}</dd>
      </dl>
      <p className="mt-4 flex items-center gap-2 text-sm text-fg-2"><Truck size={17} className="text-lime" />{SHIPPING_LABELS.nextday.name}: {SHIPPING_LABELS.nextday.eta.toLowerCase()}. Free standard delivery over £150 ex VAT.</p>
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
              <p>Compliant with UK TPD rules. Sell to adults only and age-verify every customer (Challenge 25 recommended).</p>
            </div>
            <div className="panel p-5">
              <p className="font-display text-xl font-bold uppercase">Why stock it</p>
              <ul className="mt-2 space-y-1.5 text-fg-2">
                <li>{marginPercent(p)}% margin at RRP {formatMoney(p.rrp)}</li>
                <li>{p.sold.toLocaleString()} units sold to retailers</li>
                <li>Rated {p.rating.toFixed(1)} by {p.reviewCount.toLocaleString()} stockists</li>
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

const reviewSchema = z.object({
  author: z.string().trim().min(2, 'Enter your name.'),
  title: z.string().trim().min(3, 'Add a short headline.'),
  body: z.string().trim().min(15, 'Write at least 15 characters.'),
  rating: z.number().min(1, 'Choose a star rating.').max(5),
});
type RV = z.infer<typeof reviewSchema>;

function Reviews({ p }: { p: Product }) {
  const { list, dist } = useProductReviews(p.id);
  const addReview = useReviewStore((s) => s.add);
  const me = useCurrentCustomer();
  const [open, setOpen] = useState(false);
  const { register, handleSubmit, setValue, watch, reset, formState: { errors } } = useForm<RV>({ resolver: zodResolver(reviewSchema), defaultValues: { author: me?.name ?? '', title: '', body: '', rating: 0 } });
  const total = list.length || 1;
  return (
    <div className="grid gap-8 lg:grid-cols-[280px_1fr]">
      <div>
        <p className="font-display text-6xl font-extrabold leading-none">{p.rating.toFixed(1)}</p>
        <p className="mt-1 text-sm text-fg-3">from {p.reviewCount.toLocaleString()} stockist ratings</p>
        <div className="mt-4 space-y-1.5">{dist.map((d) => <div key={d.star} className="flex items-center gap-2 text-sm"><span className="w-10 text-fg-2">{d.star} star</span><span className="h-2 flex-1 overflow-hidden rounded-full bg-white/10"><span className="block h-full rounded-full bg-amber-400" style={{ width: `${(d.count / total) * 100}%` }} /></span><span className="w-5 text-right text-fg-3">{d.count}</span></div>)}</div>
        <button onClick={() => setOpen((o) => !o)} className="btn btn-md btn-outline mt-5 w-full">{open ? 'Cancel' : 'Write a review'}</button>
      </div>
      <div>
        {open && (
          <form noValidate onSubmit={handleSubmit((v) => { addReview({ id: uid('r'), productId: p.id, author: v.author, business: me?.company, rating: v.rating, title: v.title, body: v.body, date: new Date().toISOString(), verified: !!me }); toast.success('Review posted'); reset({ author: me?.name ?? '', title: '', body: '', rating: 0 }); setOpen(false); })} className="panel mb-6 space-y-4 p-5">
            <div>
              <span className="label">Your rating</span>
              <div className="flex gap-1" role="radiogroup" aria-label="Your rating">{[1, 2, 3, 4, 5].map((i) => <button key={i} type="button" role="radio" aria-checked={watch('rating') === i} aria-label={`${i} star${i > 1 ? 's' : ''}`} onClick={() => setValue('rating', i, { shouldValidate: true })}><Star size={28} className={i <= watch('rating') ? 'fill-amber-400 text-amber-400' : 'text-white/25'} /></button>)}</div>
              {errors.rating && <p role="alert" className="mt-1 text-sm text-red-300">{errors.rating.message}</p>}
            </div>
            <div className="grid gap-4 sm:grid-cols-2"><TextField label="Name" {...register('author')} error={errors.author?.message} /><TextField label="Headline" {...register('title')} error={errors.title?.message} /></div>
            <TextAreaField label="Review" {...register('body')} error={errors.body?.message} placeholder="How does it sell? Any customer feedback?" />
            <button className="btn btn-md btn-grape">Post review</button>
          </form>
        )}
        <ul className="divide-y divide-white/10">
          {list.map((r) => (
            <li key={r.id} className="py-4 first:pt-0">
              <div className="flex items-center gap-2"><span className="flex">{[1, 2, 3, 4, 5].map((i) => <Star key={i} size={15} className={i <= r.rating ? 'fill-amber-400 text-amber-400' : 'text-white/20'} />)}</span><b>{r.title}</b></div>
              <p className="mt-1.5 text-fg-2">{r.body}</p>
              <p className="mt-1.5 flex flex-wrap items-center gap-x-2 text-sm text-fg-3">{r.author}{r.business && `, ${r.business}`}, {formatDate(r.date)}{r.verified && <span className="inline-flex items-center gap-1 font-semibold text-lime"><BadgeCheck size={14} />Verified buyer</span>}</p>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

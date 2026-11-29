import { useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Loader2, Tag, Trash2, Truck, X } from 'lucide-react';
import toast from 'react-hot-toast';
import { ModelImage } from '@/components/product/ModelImage';
import { Stepper } from '@/components/ui/Misc';
import { useCartStore } from '@/store/cartStore';
import { confirm } from '@/store/confirmStore';
import { useCartLine } from '@/features/cart/useCartLine';
import { modelLabel } from '@/features/products/modelLabel';
import { dealPercent, validateCoupon, type PricedLine } from '@/services/pricing';
import { api, errorMessage } from '@/services/api/client';
import { FREE_SHIPPING_THRESHOLD, MAX_QTY_PER_LINE, VAT_RATE } from '@/constants/pricing';
import { formatMoney } from '@/utils/money';
import type { Coupon, Totals } from '@/types';

export function CartLine({ line, compact }: { line: PricedLine; compact?: boolean }) {
  const { product: p, quantity } = line;
  const { set, max } = useCartLine(p);
  const remove = useCartStore((s) => s.remove);
  const over = quantity > p.stock;
  const onRemove = async () => {
    if (await confirm({ title: 'Remove this item?', body: `${p.name} will be removed from your basket.`, confirmLabel: 'Remove', tone: 'danger' })) { remove(p.id); toast.success('Removed from basket'); }
  };
  return (
    <div className="flex gap-3 py-4">
      <Link to={`/product/${p.id}`} className={`${compact ? 'h-20 w-20' : 'h-24 w-24 sm:h-28 sm:w-28'} shrink-0 rounded-xl bg-white p-1`}>
        <ModelImage spec={p.model} label={modelLabel(p)} alt={p.name} bg={false} />
      </Link>
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex justify-between gap-3">
          <div className="min-w-0">
            <Link to={`/product/${p.id}`} className="line-clamp-2 font-semibold leading-snug hover:text-lime">{p.name}</Link>
            <p className="text-xs uppercase tracking-wide text-fg-3">{p.meta}</p>
            <p className="mt-0.5 text-sm text-fg-2">
              {formatMoney(line.unitPrice)} each
              {dealPercent(p) > 0 && <span className="ml-1.5 rounded bg-lime/20 px-1.5 py-0.5 text-xs font-bold text-lime">−{dealPercent(p)}% offer</span>}
            </p>
          </div>
          <p className="shrink-0 font-display text-xl font-bold">{formatMoney(line.lineTotal)}</p>
        </div>
        {over && <p className="mt-1 text-sm font-semibold text-red-300">{p.stock === 0 ? 'Sold out. Remove to check out.' : `Only ${p.stock} left. Lower the quantity to check out.`}</p>}
        {!over && quantity >= MAX_QTY_PER_LINE && <p className="mt-1 text-xs text-fg-3">Limit of {MAX_QTY_PER_LINE} per order.</p>}
        <div className="mt-auto flex items-center justify-between gap-2 pt-2">
          <Stepper value={quantity} max={Math.max(max, quantity)} min={1} onChange={set} size="sm" label={`Quantity of ${p.flavour ?? p.name}`} />
          <button onClick={onRemove} className="btn btn-sm btn-ghost px-2 text-fg-3 hover:text-red-300" aria-label={`Remove ${p.name}`}><Trash2 size={16} /><span className="hidden sm:inline">Remove</span></button>
        </div>
      </div>
    </div>
  );
}

function Meter({ value, target, icon, done, todo }: { value: number; target: number; icon: ReactNode; done: string; todo: string }) {
  const pct = Math.min(100, (value / target) * 100);
  return (
    <div>
      <p className="mb-1.5 flex items-center gap-2 text-sm font-semibold">{icon}{value >= target ? done : todo}</p>
      <div className="h-1.5 overflow-hidden rounded-full bg-white/10" role="progressbar" aria-valuenow={Math.round(pct)} aria-valuemin={0} aria-valuemax={100} aria-label={todo}>
        <div className="h-full rounded-full bg-gradient-to-r from-grape-500 to-lime transition-[width] duration-500" style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

export function OrderMeters({ net }: { net: number }) {
  return (
    <div className="space-y-3 rounded-xl bg-night-900/60 p-3.5 ring-1 ring-white/10">
      <Meter value={net} target={FREE_SHIPPING_THRESHOLD} icon={<Truck size={16} className="text-lime" />} done="Free standard delivery unlocked" todo={`Add ${formatMoney(Math.max(0, FREE_SHIPPING_THRESHOLD - net))} for free delivery`} />
    </div>
  );
}

export function CouponForm({ subtotal }: { subtotal: number }) {
  const applied = useCartStore((s) => s.coupon);
  const setCoupon = useCartStore((s) => s.setCoupon);
  const [value, setValue] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const check = applied ? validateCoupon(applied, subtotal) : null;
  const apply = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const { coupon } = await api.post<{ coupon: Coupon }>('/coupons/validate', { code: value.trim(), subtotal });
      setCoupon(coupon); setValue(''); setError('');
      toast.success(`${coupon.code} applied: ${coupon.description}`);
    } catch (err) { setError(errorMessage(err)); } finally { setBusy(false); }
  };
  if (applied) return (
    <div>
      <div className="flex items-center justify-between rounded-xl border border-dashed border-lime/60 bg-lime/10 px-3.5 py-2.5">
        <span className="flex min-w-0 items-center gap-2 text-sm"><Tag size={15} className="shrink-0 text-lime" /><b>{applied.code}</b><span className="truncate text-fg-2">{applied.description}</span></span>
        <button onClick={() => { setCoupon(null); toast('Code removed'); }} className="icon-btn h-8 w-8" aria-label="Remove code"><X size={16} /></button>
      </div>
      {check && !check.ok && <p className="mt-1.5 text-sm text-amber-300">{check.reason} It applies once you qualify.</p>}
    </div>
  );
  return (
    <form onSubmit={apply} noValidate>
      <label htmlFor="coupon" className="label">Promo code</label>
      <div className="flex gap-2">
        <input id="coupon" value={value} onChange={(e) => { setValue(e.target.value); setError(''); }} placeholder="Enter your code" className={`input uppercase ${error ? 'input-error' : ''}`} aria-invalid={!!error} />
        <button className="btn btn-md btn-outline h-12 shrink-0" disabled={!value.trim() || busy}>{busy ? <Loader2 size={16} className="animate-spin" /> : 'Apply'}</button>
      </div>
      {error && <p role="alert" className="mt-1.5 text-sm text-red-300">{error}</p>}
    </form>
  );
}

export function TotalsTable({ totals, couponCode, shippingLabel = 'Delivery' }: { totals: Totals; couponCode?: string | null; shippingLabel?: string }) {
  const Row = ({ l, v, c }: { l: ReactNode; v: ReactNode; c?: string }) => <div className={`flex justify-between gap-4 ${c ?? ''}`}><dt className={c ? '' : 'text-fg-2'}>{l}</dt><dd className="font-semibold">{v}</dd></div>;
  return (
    <dl className="space-y-2.5 text-[15px]">
      <Row l="Subtotal" v={formatMoney(totals.subtotal)} />
      {totals.couponDiscount > 0 && <Row l={`Code ${couponCode ?? ''}`} v={`−${formatMoney(totals.couponDiscount)}`} c="text-lime" />}
      <Row l={shippingLabel} v={totals.shipping === 0 ? 'Free' : formatMoney(totals.shipping)} />
      <div className="!mt-4 flex items-baseline justify-between border-t border-white/10 pt-4">
        <dt className="font-semibold">Total</dt>
        <dd className="font-display text-3xl font-extrabold text-lime">{formatMoney(totals.total)}</dd>
      </div>
      <p className="text-right text-xs text-fg-3">Includes {formatMoney(totals.vat)} VAT at {Math.round(VAT_RATE * 100)}%</p>
    </dl>
  );
}

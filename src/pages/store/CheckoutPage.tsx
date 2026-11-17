import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm, type FieldErrors } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import toast from 'react-hot-toast';
import { Building2, CreditCard, FileText, Landmark, Loader2, Lock, ShoppingCart, Wallet } from 'lucide-react';
import { checkoutSchema, COUNTRIES, type CheckoutValues } from '@/features/checkout/schemas';
import { buildOrder } from '@/features/checkout/placeOrder';
import { useCartSummary } from '@/features/cart/useCartSummary';
import { modelLabel } from '@/features/products/modelLabel';
import { useCartStore } from '@/store/cartStore';
import { useOrderStore } from '@/store/orderStore';
import { useInventoryStore } from '@/store/inventoryStore';
import { useAuthStore, useCurrentCustomer } from '@/store/authStore';
import { MIN_ORDER, PAYMENT_LABELS, SHIPPING_LABELS, SHIPPING_RATES } from '@/constants/pricing';
import { CheckboxField, SelectField, TextField } from '@/components/forms/Field';
import { CouponForm, TotalsTable } from '@/components/cart/CartBits';
import { ModelImage } from '@/components/product/ModelImage';
import { Breadcrumbs, EmptyState } from '@/components/ui/Misc';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { formatMoney } from '@/utils/money';
import { cn } from '@/utils/format';
import type { PaymentMethod } from '@/types';

const PAY: { v: PaymentMethod; icon: typeof CreditCard; note: string }[] = [
  { v: 'card', icon: CreditCard, note: 'Simulated. Use test card 4242 4242 4242 4242.' },
  { v: 'invoice', icon: FileText, note: '30-day terms for approved accounts (demo).' },
  { v: 'bank', icon: Landmark, note: 'Dispatched once funds clear (demo).' },
  { v: 'paypal', icon: Wallet, note: 'Approved instantly (demo).' },
];

export default function CheckoutPage() {
  useDocumentTitle('Checkout');
  const navigate = useNavigate();
  const me = useCurrentCustomer();
  const saveAddress = useAuthStore((s) => s.saveAddress);
  const addOrder = useOrderStore((s) => s.add);
  const commit = useInventoryStore((s) => s.commit);
  const clearCart = useCartStore((s) => s.clear);
  const [placing, setPlacing] = useState(false);
  const def = me?.addresses.find((a) => a.isDefault) ?? me?.addresses[0];
  const [addrId, setAddrId] = useState(def?.id ?? 'new');
  const { register, handleSubmit, watch, setValue, formState: { errors } } = useForm<CheckoutValues>({
    resolver: zodResolver(checkoutSchema),
    defaultValues: {
      fullName: def?.fullName ?? me?.name ?? '', company: def?.company ?? me?.company ?? '', email: me?.email ?? '', phone: def?.phone ?? me?.phone ?? '',
      line1: def?.line1 ?? '', city: def?.city ?? '', county: def?.county ?? '', postcode: def?.postcode ?? '', country: (def?.country as CheckoutValues['country']) ?? 'United Kingdom',
      poNumber: '', shippingMethod: 'standard', paymentMethod: 'card', cardName: '', cardNumber: '', cardExpiry: '', cardCvc: '', saveAddress: !!me && !def,
    },
  });
  const shippingMethod = watch('shippingMethod');
  const paymentMethod = watch('paymentMethod');
  const { lines, totals, coupon, count, stockIssues, belowMinimum } = useCartSummary(shippingMethod);
  const std = useCartSummary('standard').totals;

  useEffect(() => {
    if (!me || addrId === 'new') return;
    const a = me.addresses.find((x) => x.id === addrId);
    if (!a) return;
    setValue('fullName', a.fullName); setValue('company', a.company ?? me.company); setValue('phone', a.phone);
    setValue('line1', a.line1); setValue('city', a.city); setValue('county', a.county); setValue('postcode', a.postcode); setValue('country', a.country as CheckoutValues['country']);
  }, [addrId]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!lines.length) return <div className="container-x py-8"><EmptyState page icon={<ShoppingCart size={34} />} title="Nothing to check out" body="Your order is empty. Add products, then come back here." action={<Link to="/shop" className="btn btn-md btn-grape">Browse products</Link>} /></div>;

  const onSubmit = async (v: CheckoutValues) => {
    const r = buildOrder(lines, v, coupon, me?.id ?? null);
    if (!r.ok) { toast.error(r.error); return; }
    setPlacing(true);
    await new Promise((res) => setTimeout(res, 1000));
    addOrder(r.order);
    commit(r.order.lines);
    if (me && v.saveAddress && addrId === 'new') saveAddress({ label: 'Shop', fullName: v.fullName, company: v.company, phone: v.phone, line1: v.line1, city: v.city, county: v.county ?? '', postcode: v.postcode.toUpperCase(), country: v.country, isDefault: !def });
    navigate(`/order-confirmation/${r.order.id}`, { replace: true });
    clearCart();
    toast.success('Order placed');
  };
  const onInvalid = (e: FieldErrors<CheckoutValues>) => { toast.error('Some details need fixing.'); document.getElementById(`f-${Object.keys(e)[0]}`)?.focus(); };
  const Section = ({ n, t, children }: { n: number; t: string; children: React.ReactNode }) => (
    <section className="panel p-5" aria-labelledby={`s${n}`}><h2 id={`s${n}`} className="mb-4 flex items-center gap-3 text-2xl"><span className="flex h-8 w-8 items-center justify-center rounded-full bg-grape-600 font-display text-lg">{n}</span>{t}</h2>{children}</section>
  );

  return (
    <div className="container-x py-6">
      <Breadcrumbs items={[{ label: 'Cart', to: '/cart' }, { label: 'Checkout' }]} />
      <h1 className="mb-6 text-5xl">Checkout</h1>
      <form noValidate onSubmit={handleSubmit(onSubmit, onInvalid)} className="grid gap-6 lg:grid-cols-[1fr_420px]">
        <div className="space-y-5">
          {!me && <p className="panel flex items-center gap-3 p-4"><Building2 className="shrink-0 text-lime" />Checking out as a guest. <Link to="/login?redirect=/checkout" className="link">Sign in</Link> to use saved addresses and order history.</p>}
          {Section({ n: 1, t: 'Business & contact', children: (
            <div className="grid gap-4 sm:grid-cols-2">
              <TextField label="Business name" autoComplete="organization" {...register('company')} error={errors.company?.message} />
              <TextField label="Contact name" autoComplete="name" {...register('fullName')} error={errors.fullName?.message} />
              <TextField label="Email" type="email" autoComplete="email" {...register('email')} error={errors.email?.message} />
              <TextField label="Phone" type="tel" autoComplete="tel" {...register('phone')} error={errors.phone?.message} />
              <TextField label="PO reference (optional)" className="sm:col-span-2" {...register('poNumber')} error={errors.poNumber?.message} hint="Printed on your invoice and delivery note." />
            </div>
          ) })}
          {Section({ n: 2, t: 'Delivery address', children: (
            <>
              {me && me.addresses.length > 0 && (
                <div className="mb-4 grid gap-2 sm:grid-cols-2">
                  {me.addresses.map((a) => (
                    <label key={a.id} className={cn('cursor-pointer rounded-xl border-2 p-3 text-sm', addrId === a.id ? 'border-lime bg-lime/10' : 'border-white/10')}>
                      <input type="radio" name="saved" className="sr-only" checked={addrId === a.id} onChange={() => setAddrId(a.id)} />
                      <b>{a.label}</b>{a.isDefault && <span className="ml-2 text-xs text-lime">Default</span>}<span className="block text-fg-2">{a.line1}, {a.city} {a.postcode}</span>
                    </label>
                  ))}
                  <label className={cn('flex cursor-pointer items-center rounded-xl border-2 p-3 text-sm font-semibold', addrId === 'new' ? 'border-lime bg-lime/10' : 'border-white/10')}>
                    <input type="radio" name="saved" className="sr-only" checked={addrId === 'new'} onChange={() => { setAddrId('new'); (['line1', 'city', 'county', 'postcode'] as const).forEach((k) => setValue(k, '')); }} />Use a new address
                  </label>
                </div>
              )}
              <div className="grid gap-4 sm:grid-cols-6">
                <TextField label="Street address" autoComplete="street-address" className="sm:col-span-6" {...register('line1')} error={errors.line1?.message} />
                <TextField label="Town / city" autoComplete="address-level2" className="sm:col-span-2" {...register('city')} error={errors.city?.message} />
                <TextField label="County (optional)" autoComplete="address-level1" className="sm:col-span-2" {...register('county')} />
                <TextField label="Postcode" autoComplete="postal-code" className="sm:col-span-2" {...register('postcode')} error={errors.postcode?.message} />
                <SelectField label="Country" className="sm:col-span-3" options={COUNTRIES} {...register('country')} />
              </div>
              {me && addrId === 'new' && <CheckboxField className="mt-4" label="Save this address to my trade account" {...register('saveAddress')} />}
            </>
          ) })}
          {Section({ n: 3, t: 'Delivery', children: (
            <div className="grid gap-3 sm:grid-cols-2">
              {(['standard', 'nextday'] as const).map((m) => {
                const price = m === 'standard' ? std.shipping : SHIPPING_RATES.nextday;
                return (
                  <label key={m} className={cn('flex cursor-pointer gap-3 rounded-xl border-2 p-4', shippingMethod === m ? 'border-lime bg-lime/10' : 'border-white/10')}>
                    <input type="radio" value={m} {...register('shippingMethod')} className="mt-1 h-[18px] w-[18px] accent-lime" />
                    <span className="flex-1"><span className="flex justify-between font-semibold"><span>{SHIPPING_LABELS[m].name}</span><span>{price === 0 ? 'Free' : formatMoney(price)}</span></span><span className="text-sm text-fg-2">{SHIPPING_LABELS[m].eta}. Age-verified on delivery.</span></span>
                  </label>
                );
              })}
            </div>
          ) })}
          {Section({ n: 4, t: 'Payment', children: (
            <>
              <p className="mb-4 flex items-center gap-2 rounded-xl bg-amber-400/15 px-4 py-3 text-sm text-amber-100"><Lock size={15} className="shrink-0" />Demo store: no payment is taken. Don’t enter real card details.</p>
              <div className="grid gap-3 sm:grid-cols-2">
                {PAY.map(({ v, icon: I, note }) => (
                  <label key={v} className={cn('flex cursor-pointer gap-3 rounded-xl border-2 p-4', paymentMethod === v ? 'border-lime bg-lime/10' : 'border-white/10')}>
                    <input type="radio" value={v} {...register('paymentMethod')} className="mt-1 h-[18px] w-[18px] accent-lime" />
                    <span><span className="flex items-center gap-2 font-semibold"><I size={17} />{PAYMENT_LABELS[v]}</span><span className="text-sm text-fg-2">{note}</span></span>
                  </label>
                ))}
              </div>
              {paymentMethod === 'card' && (
                <div className="mt-4 grid gap-4 rounded-xl border border-white/10 p-4 sm:grid-cols-4">
                  <TextField label="Name on card" autoComplete="off" className="sm:col-span-4" {...register('cardName')} error={errors.cardName?.message} />
                  <TextField label="Test card number" inputMode="numeric" autoComplete="off" placeholder="4242 4242 4242 4242" className="sm:col-span-2" {...register('cardNumber')} error={errors.cardNumber?.message} />
                  <TextField label="Expiry" placeholder="MM/YY" autoComplete="off" {...register('cardExpiry')} error={errors.cardExpiry?.message} />
                  <TextField label="CVC" inputMode="numeric" autoComplete="off" placeholder="123" {...register('cardCvc')} error={errors.cardCvc?.message} />
                  <button type="button" onClick={() => { setValue('cardName', watch('fullName') || 'Test Trader'); setValue('cardNumber', '4242 4242 4242 4242'); setValue('cardExpiry', '12/30'); setValue('cardCvc', '123'); }} className="link justify-self-start text-sm sm:col-span-4">Fill in test card</button>
                </div>
              )}
            </>
          ) })}
        </div>
        <aside className="lg:sticky lg:top-[136px] lg:self-start">
          <div className="panel space-y-5 p-5">
            <h2 className="flex items-baseline justify-between text-3xl">Order summary <Link to="/cart" className="font-sans text-sm font-semibold normal-case text-lime">Edit</Link></h2>
            <ul className="max-h-72 space-y-3 overflow-y-auto pr-1">
              {lines.map((l) => (
                <li key={l.product.id} className="flex items-center gap-3">
                  <span className="relative h-14 w-14 shrink-0 rounded-lg bg-white p-0.5"><ModelImage spec={l.product.model} label={modelLabel(l.product)} alt={l.product.name} bg={false} /><span className="absolute -right-2 -top-2 flex h-6 min-w-6 items-center justify-center rounded-full bg-grape-500 px-1 text-[11px] font-bold">{l.quantity}</span></span>
                  <span className="min-w-0 flex-1 text-sm"><span className="line-clamp-2 font-semibold">{l.product.name}</span><span className="text-fg-3">{formatMoney(l.unitPrice)} × {l.quantity}</span></span>
                  <span className="font-semibold">{formatMoney(l.lineTotal)}</span>
                </li>
              ))}
            </ul>
            <CouponForm subtotal={totals.subtotal} />
            <TotalsTable totals={totals} couponCode={coupon?.code} shippingLabel={SHIPPING_LABELS[shippingMethod].name} />
            <CheckboxField label="I confirm I am 18 or over and buying these products for resale." {...register('ageConfirm')} error={errors.ageConfirm?.message} />
            {belowMinimum && <p role="alert" className="rounded-xl bg-amber-400/15 p-3 text-sm font-semibold text-amber-100">Minimum order is {formatMoney(MIN_ORDER)} ex VAT. <Link to="/shop" className="underline">Add more stock</Link>.</p>}
            {stockIssues.length > 0 && <p role="alert" className="rounded-xl bg-red-500/15 p-3 text-sm font-semibold text-red-200">Some lines exceed stock. <Link to="/cart" className="underline">Update your order</Link>.</p>}
            <button disabled={placing || stockIssues.length > 0 || belowMinimum} className="btn btn-lg btn-lime w-full">
              {placing ? <><Loader2 size={18} className="animate-spin" />Placing order…</> : <><Lock size={18} />Place order, {formatMoney(totals.total)}</>}
            </button>
            <p className="text-center text-xs text-fg-3">{count} units. Prices ex VAT; VAT added at 20%. <Link to="/terms" className="underline">Terms of trade</Link></p>
          </div>
        </aside>
      </form>
    </div>
  );
}

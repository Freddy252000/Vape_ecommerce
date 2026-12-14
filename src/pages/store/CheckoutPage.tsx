import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm, type FieldErrors } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import toast from 'react-hot-toast';
import { CircleHelp, Loader2, Lock, ShieldCheck, ShoppingCart, UserRound } from 'lucide-react';
import { checkoutSchema, COUNTRIES, type CheckoutValues, type OrderRequest } from '@/features/checkout/schemas';
import { useCartSummary } from '@/features/cart/useCartSummary';
import { modelLabel } from '@/features/products/modelLabel';
import { useCartStore } from '@/store/cartStore';
import { useCurrentCustomer, useAuthStore } from '@/store/authStore';
import { refreshCatalog } from '@/store/catalogStore';
import { useCatalogLoading } from '@/hooks/useCatalog';
import { api, ApiError, applyFieldErrors, errorMessage } from '@/services/api/client';
import { SHIPPING_LABELS, SHIPPING_RATES } from '@/constants/pricing';
import { ACCEPTED_CARDS, PaymentIcon, WalletButtonContent } from '@/components/common/PaymentIcons';
import { cvcLength, detectCardBrand, formatCardNumber, formatExpiry } from '@/utils/cards';
import { CheckboxField, SelectField, TextField } from '@/components/forms/Field';
import { CouponForm, TotalsTable } from '@/components/cart/CartBits';
import { ModelImage } from '@/components/product/ModelImage';
import { Breadcrumbs, EmptyState, Skeleton } from '@/components/ui/Misc';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { sendOrderEmails } from '@/services/email/orderEmails';
import { useSettingsStore } from '@/store/settingsStore';
import { formatMoney } from '@/utils/money';
import { cn, plural } from '@/utils/format';
import type { Order, PaymentMethod } from '@/types';

const WALLETS = [{ v: 'applepay', label: 'Apple Pay' }, { v: 'googlepay', label: 'Google Pay' }] as const;
const FIELDS = ['fullName', 'email', 'phone', 'line1', 'city', 'county', 'postcode', 'country', 'shippingMethod', 'paymentMethod', 'ageConfirm'] as const;

export default function CheckoutPage() {
  useDocumentTitle('Checkout');
  const navigate = useNavigate();
  const me = useCurrentCustomer();
  const authChecking = useAuthStore((s) => s.status === 'checking');
  const catalogLoading = useCatalogLoading();
  const hasItems = useCartStore((s) => s.items.length > 0);
  if ((catalogLoading && hasItems) || authChecking) return <div className="container-x space-y-4 py-8"><Skeleton className="h-12 w-1/3" /><Skeleton className="h-96 w-full" /></div>;
  return <CheckoutForm key={me?.id ?? 'guest'} navigate={navigate} />;
}

function CheckoutForm({ navigate }: { navigate: ReturnType<typeof useNavigate> }) {
  const me = useCurrentCustomer();
  const clearCart = useCartStore((s) => s.clear);
  const setCoupon = useCartStore((s) => s.setCoupon);
  const items = useCartStore((s) => s.items);
  const [placing, setPlacing] = useState(false);
  const def = me?.addresses.find((a) => a.isDefault) ?? me?.addresses[0];
  const [addrId, setAddrId] = useState(def?.id ?? 'new');
  const { register, handleSubmit, watch, setValue, setError, formState: { errors } } = useForm<CheckoutValues>({
    resolver: zodResolver(checkoutSchema),
    defaultValues: {
      fullName: def?.fullName ?? me?.name ?? '', email: me?.email ?? '', phone: def?.phone ?? me?.phone ?? '',
      line1: def?.line1 ?? '', city: def?.city ?? '', county: def?.county ?? '', postcode: def?.postcode ?? '', country: (def?.country as CheckoutValues['country']) ?? 'United Kingdom',
      shippingMethod: 'standard', paymentMethod: 'card', cardName: '', cardNumber: '', cardExpiry: '', cardCvc: '', saveAddress: !!me && !def,
    },
  });
  const shippingMethod = watch('shippingMethod');
  const paymentMethod = watch('paymentMethod');
  const { lines, totals, coupon, count, stockIssues } = useCartSummary(shippingMethod);
  const std = useCartSummary('standard').totals;

  useEffect(() => {
    if (!me || addrId === 'new') return;
    const a = me.addresses.find((x) => x.id === addrId);
    if (!a) return;
    setValue('fullName', a.fullName); setValue('phone', a.phone);
    setValue('line1', a.line1); setValue('city', a.city); setValue('county', a.county); setValue('postcode', a.postcode); setValue('country', a.country as CheckoutValues['country']);
  }, [addrId]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!lines.length) return <div className="container-x py-8"><EmptyState page icon={<ShoppingCart size={34} />} title="Nothing to check out" body="Your basket is empty. Add products, then come back here." action={<Link to="/shop" className="btn btn-md btn-grape">Browse products</Link>} /></div>;

  const onSubmit = async (v: CheckoutValues) => {
    // The full card number never leaves the browser; only the last 4 digits go to the server for the receipt.
    const { cardName: _n, cardNumber, cardExpiry: _e, cardCvc: _c, ...rest } = v;
    const body: OrderRequest = {
      ...rest,
      saveAddress: !!me && addrId === 'new' && !!v.saveAddress,
      items: items.filter((i) => lines.some((l) => l.product.id === i.productId)),
      couponCode: coupon?.code ?? null,
      cardLast4: v.paymentMethod === 'card' ? (cardNumber ?? '').replace(/\D/g, '').slice(-4) : undefined,
      cardBrand: v.paymentMethod === 'card' ? detectCardBrand(cardNumber ?? '') ?? undefined : undefined,
    };
    setPlacing(true);
    try {
      const { order } = await api.post<{ order: Order }>('/orders', body);
      void sendOrderEmails(order, useSettingsStore.getState().settings);
      clearCart();
      void refreshCatalog();
      if (body.saveAddress) void useAuthStore.getState().init();
      navigate(`/order-confirmation/${order.id}?key=${order.accessKey}`, { replace: true });
      toast.success('Order placed');
    } catch (e) {
      if (e instanceof ApiError && e.fields?.couponCode) setCoupon(null);
      if (e instanceof ApiError && e.status === 409) void refreshCatalog();
      applyFieldErrors(e, setError as never, FIELDS);
      toast.error(errorMessage(e));
      setPlacing(false);
    }
  };
  const onInvalid = (e: FieldErrors<CheckoutValues>) => { toast.error('Some details need fixing.'); document.getElementById(`f-${Object.keys(e)[0]}`)?.focus(); };
  /** Express wallets: in this demo they use the details on the form and approve instantly. */
  const payWith = (wallet: PaymentMethod) => {
    const before = paymentMethod;
    setValue('paymentMethod', wallet);
    void handleSubmit(onSubmit, (e) => { setValue('paymentMethod', before); onInvalid(e); toast('Add your contact and delivery details first, then tap the button again.', { icon: 'ℹ️' }); })();
  };
  const cardNumber = watch('cardNumber') ?? '';
  const brand = detectCardBrand(cardNumber);
  const cardReg = register('cardNumber');
  const expReg = register('cardExpiry');
  const cvcReg = register('cardCvc');
  const Section = ({ n, t, children }: { n: number; t: string; children: React.ReactNode }) => (
    <section className="panel p-5" aria-labelledby={`s${n}`}><h2 id={`s${n}`} className="mb-4 flex items-center gap-3 text-2xl"><span className="flex h-8 w-8 items-center justify-center rounded-full bg-grape-600 font-display text-lg">{n}</span>{t}</h2>{children}</section>
  );

  return (
    <div className="container-x py-6">
      <Breadcrumbs items={[{ label: 'Basket', to: '/cart' }, { label: 'Checkout' }]} />
      <h1 className="mb-6 text-5xl">Checkout</h1>
      <form noValidate onSubmit={handleSubmit(onSubmit, onInvalid)} className="grid gap-6 lg:grid-cols-[1fr_420px]">
        <div className="space-y-5">
          <section aria-labelledby="express-h" className="panel p-5">
            <h2 id="express-h" className="mb-3 text-center font-sans text-base font-medium normal-case text-fg-2">Express checkout</h2>
            <div className="grid grid-cols-2 gap-3">
              {WALLETS.map((w) => (
                <button key={w.v} type="button" disabled={placing} onClick={() => payWith(w.v)} aria-label={`Pay with ${w.label}`}
                  className="flex h-12 items-center justify-center rounded-xl bg-black ring-1 ring-white/20 transition hover:bg-neutral-900 disabled:opacity-60">
                  <WalletButtonContent wallet={w.v} />
                </button>
              ))}
            </div>
            <div className="mt-4 flex items-center gap-3 text-sm font-semibold text-fg-3" aria-hidden><span className="h-px flex-1 bg-white/15" />OR<span className="h-px flex-1 bg-white/15" /></div>
          </section>
          {!me && <p className="panel flex items-center gap-3 p-4"><UserRound className="shrink-0 text-lime" />Checking out as a guest. <Link to="/login?redirect=/checkout" className="link">Sign in</Link> to use saved addresses and track orders.</p>}
          {Section({ n: 1, t: 'Your details', children: (
            <div className="grid gap-4 sm:grid-cols-2">
              <TextField label="Full name" autoComplete="name" className="sm:col-span-2" {...register('fullName')} error={errors.fullName?.message} />
              <TextField label="Email" type="email" autoComplete="email" {...register('email')} error={errors.email?.message} hint="We’ll send your receipt here." />
              <TextField label="Phone" type="tel" autoComplete="tel" {...register('phone')} error={errors.phone?.message} hint="For the courier." />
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
              {me && addrId === 'new' && <CheckboxField className="mt-4" label="Save this address to my account" {...register('saveAddress')} />}
            </>
          ) })}
          {Section({ n: 3, t: 'Delivery', children: (
            <div className="grid gap-3 sm:grid-cols-2">
              {(['standard', 'nextday'] as const).map((m) => {
                const price = m === 'standard' ? std.shipping : SHIPPING_RATES.nextday;
                return (
                  <label key={m} className={cn('flex cursor-pointer gap-3 rounded-xl border-2 p-4', shippingMethod === m ? 'border-lime bg-lime/10' : 'border-white/10')}>
                    <input type="radio" value={m} {...register('shippingMethod')} className="mt-1 h-[18px] w-[18px] accent-lime" />
                    <span className="flex-1"><span className="flex justify-between font-semibold"><span>{SHIPPING_LABELS[m].name}</span><span>{price === 0 ? 'Free' : formatMoney(price)}</span></span><span className="text-sm text-fg-2">{SHIPPING_LABELS[m].eta}. ID checked on delivery.</span></span>
                  </label>
                );
              })}
            </div>
          ) })}
          {Section({ n: 4, t: 'Payment', children: (
            <>
              <p className="-mt-2 mb-4 flex items-center gap-1.5 text-sm text-fg-2"><ShieldCheck size={16} className="text-lime" />All transactions are secure and encrypted.</p>
              <p className="mb-4 flex items-center gap-2 rounded-xl bg-amber-400/15 px-4 py-3 text-sm text-amber-100"><Lock size={15} className="shrink-0" />Demo store: no payment is taken. Don’t enter real card details.</p>
              <div className="overflow-hidden rounded-xl border border-white/15" role="radiogroup" aria-label="Payment method">
                <label className={cn('flex cursor-pointer items-center gap-3 px-4 py-4', paymentMethod === 'card' ? 'bg-grape-600/25 ring-2 ring-inset ring-lime' : 'hover:bg-white/5')}>
                  <input type="radio" value="card" {...register('paymentMethod')} className="h-[18px] w-[18px] accent-lime" />
                  <span className="flex-1 font-semibold">Credit / debit card</span>
                  <span className="flex items-center gap-1.5">
                    {ACCEPTED_CARDS.slice(0, 3).map((c) => <PaymentIcon key={c} mark={c} className="h-6 ring-1 ring-black/10" />)}
                    <span className="flex h-6 items-center rounded-[5px] bg-white px-1.5 text-xs font-bold text-card-ink" title={ACCEPTED_CARDS.slice(3).join(', ')}>+{ACCEPTED_CARDS.length - 3}</span>
                  </span>
                </label>
                {paymentMethod === 'card' && (
                  <div className="grid gap-4 border-t border-white/10 bg-night-950/40 p-4 sm:grid-cols-2">
                    <div className="sm:col-span-2">
                      <label htmlFor="f-cardNumber" className="label">Card number</label>
                      <div className="relative">
                        <input id="f-cardNumber" inputMode="numeric" autoComplete="off" placeholder="1234 1234 1234 1234" aria-invalid={!!errors.cardNumber} aria-describedby={errors.cardNumber ? 'f-cardNumber-err' : undefined}
                          className={cn('input pr-16 tracking-wide', errors.cardNumber && 'input-error')} {...cardReg}
                          onChange={(e) => { e.target.value = formatCardNumber(e.target.value); void cardReg.onChange(e); }} />
                        <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center">{brand ? <PaymentIcon mark={brand} className="h-6 ring-1 ring-black/10" /> : <Lock size={18} className="text-fg-3" />}</span>
                      </div>
                      {errors.cardNumber && <p id="f-cardNumber-err" role="alert" className="mt-1.5 text-sm text-red-300">{errors.cardNumber.message}</p>}
                    </div>
                    <TextField label="Expiration date (MM / YY)" inputMode="numeric" autoComplete="off" placeholder="MM / YY" {...expReg} error={errors.cardExpiry?.message}
                      onChange={(e) => { e.target.value = formatExpiry(e.target.value, watch('cardExpiry') ?? ''); void expReg.onChange(e); }} />
                    <TextField label="Security code" inputMode="numeric" autoComplete="off" placeholder={brand === 'amex' ? '4 digits' : '3 digits'} maxLength={cvcLength(brand)} {...cvcReg} error={errors.cardCvc?.message}
                      hint={<span className="inline-flex items-center gap-1"><CircleHelp size={14} />{brand === 'amex' ? '4 digits on the front of the card' : '3 digits on the back of the card'}</span>}
                      onChange={(e) => { e.target.value = e.target.value.replace(/\D/g, ''); void cvcReg.onChange(e); }} />
                    <TextField label="Name on card" autoComplete="off" className="sm:col-span-2" {...register('cardName')} error={errors.cardName?.message} />
                    <button type="button" onClick={() => { setValue('cardName', watch('fullName') || 'Test Shopper'); setValue('cardNumber', '4242 4242 4242 4242'); setValue('cardExpiry', '12 / 30'); setValue('cardCvc', '123'); }} className="link justify-self-start text-sm sm:col-span-2">Fill in test card</button>
                  </div>
                )}
                <label className={cn('flex cursor-pointer items-center gap-3 border-t border-white/10 px-4 py-4', paymentMethod === 'paypal' ? 'bg-grape-600/25 ring-2 ring-inset ring-lime' : 'hover:bg-white/5')}>
                  <input type="radio" value="paypal" {...register('paymentMethod')} className="h-[18px] w-[18px] accent-lime" />
                  <span className="flex-1 font-semibold">PayPal</span>
                  <span className="rounded-[5px] bg-white px-2 py-0.5 text-sm font-extrabold italic"><span className="text-[#003087]">Pay</span><span className="text-[#009cde]">Pal</span></span>
                </label>
                {paymentMethod === 'paypal' && <p className="border-t border-white/10 bg-night-950/40 p-4 text-sm text-fg-2">After you place the order you’d normally be sent to PayPal to approve it. In this demo it’s approved instantly.</p>}
              </div>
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
            <CheckboxField label="I confirm I am 18 or over. I understand ID may be checked on delivery." {...register('ageConfirm')} error={errors.ageConfirm?.message} />
            {stockIssues.length > 0 && <p role="alert" className="rounded-xl bg-red-500/15 p-3 text-sm font-semibold text-red-200">Some items exceed stock. <Link to="/cart" className="underline">Update your basket</Link>.</p>}
            <button disabled={placing || stockIssues.length > 0} className="btn btn-lg btn-lime w-full">
              {placing ? <><Loader2 size={18} className="animate-spin" />Placing order…</> : <><Lock size={18} />Pay {formatMoney(totals.total)}</>}
            </button>
            <p className="text-center text-xs text-fg-3">{plural(count, 'item')}. Prices include VAT. <Link to="/terms" className="underline">Terms of sale</Link></p>
          </div>
        </aside>
      </form>
    </div>
  );
}

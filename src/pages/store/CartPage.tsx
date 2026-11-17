import { Link } from 'react-router-dom';
import { Lock, ShoppingCart } from 'lucide-react';
import toast from 'react-hot-toast';
import { useCartSummary } from '@/features/cart/useCartSummary';
import { useCartStore } from '@/store/cartStore';
import { confirm } from '@/store/confirmStore';
import { CartLine, CouponForm, OrderMeters, TotalsTable } from '@/components/cart/CartBits';
import { Breadcrumbs, EmptyState, PageHeader } from '@/components/ui/Misc';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { coupons } from '@/data/coupons';
import { plural } from '@/utils/format';

export default function CartPage() {
  useDocumentTitle('Your order');
  const { lines, totals, count, coupon, stockIssues, belowMinimum } = useCartSummary();
  const clear = useCartStore((s) => s.clear);
  if (!lines.length) return <div className="container-x py-8"><EmptyState page icon={<ShoppingCart size={34} />} title="Your order is empty" body="Add stock from the catalogue. Your basket is saved on this device." action={<div className="flex flex-wrap justify-center gap-3"><Link to="/shop" className="btn btn-md btn-grape">Browse products</Link><Link to="/favourites" className="btn btn-md btn-outline">Favourites</Link></div>} /></div>;
  const blocked = stockIssues.length > 0 || belowMinimum;
  return (
    <div className="container-x py-6">
      <PageHeader title="Your order" sub={`${plural(lines.length, 'line')}, ${plural(count, 'unit')}`}><Breadcrumbs items={[{ label: 'Home', to: '/' }, { label: 'Cart' }]} /></PageHeader>
      <div className="grid gap-6 lg:grid-cols-[1fr_400px]">
        <div>
          <div className="panel divide-y divide-white/10 px-4 sm:px-5">{lines.map((l) => <CartLine key={l.product.id} line={l} />)}</div>
          <div className="mt-3 flex justify-between">
            <Link to="/shop" className="btn btn-md btn-ghost">Keep shopping</Link>
            <button onClick={async () => { if (await confirm({ title: 'Empty your order?', body: `All ${plural(lines.length, 'line')} and any trade code will be removed.`, confirmLabel: 'Empty order', tone: 'danger' })) { clear(); toast.success('Order emptied'); } }} className="btn btn-md btn-ghost text-red-300">Empty order</button>
          </div>
        </div>
        <aside className="lg:sticky lg:top-[136px] lg:self-start">
          <div className="panel space-y-5 p-5">
            <h2 className="text-3xl">Summary</h2>
            <OrderMeters net={totals.subtotal - totals.couponDiscount} />
            <CouponForm subtotal={totals.subtotal} />
            <TotalsTable totals={totals} couponCode={coupon?.code} shippingLabel="Standard delivery" />
            {stockIssues.length > 0 && <p role="alert" className="rounded-xl bg-red-500/15 p-3 text-sm font-semibold text-red-200">Some lines exceed available stock. Adjust them to check out.</p>}
            {blocked ? <button disabled className="btn btn-lg btn-lime w-full">Checkout</button> : <Link to="/checkout" className="btn btn-lg btn-lime w-full"><Lock size={18} />Checkout</Link>}
          </div>
          <div className="panel mt-4 p-4 text-sm"><p className="mb-1.5 font-semibold">Trade codes to try</p><ul className="space-y-1 text-fg-2">{coupons.filter((c) => new Date(c.expiresAt) > new Date()).slice(0, 3).map((c) => <li key={c.code}><b className="text-fg">{c.code}</b>: {c.description}</li>)}</ul></div>
        </aside>
      </div>
    </div>
  );
}

import { Link, useParams, useSearchParams } from 'react-router-dom';
import { CheckCircle2, PackageSearch } from 'lucide-react';
import { useCurrentCustomer } from '@/store/authStore';
import { useOrder } from '@/features/orders/useOrders';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { TotalsTable } from '@/components/cart/CartBits';
import { AddressBlock, OrderLines, etaText } from '@/components/common/OrderBits';
import { EmptyState, Skeleton } from '@/components/ui/Misc';
import { SHIPPING_LABELS } from '@/constants/pricing';
import { formatDate, plural } from '@/utils/format';

export default function OrderConfirmationPage() {
  const { id } = useParams();
  const [params] = useSearchParams();
  const { order: o, loading } = useOrder(id, params.get('key'));
  const me = useCurrentCustomer();
  useDocumentTitle(o ? `Order ${o.number} confirmed` : 'Order');
  if (loading) return <div className="container-x max-w-4xl space-y-4 py-8"><Skeleton className="mx-auto h-16 w-2/3" /><Skeleton className="h-64 w-full" /></div>;
  if (!o) return <div className="container-x py-8"><EmptyState page icon={<PackageSearch size={34} />} title="Order not found" body="This link has expired or the order belongs to another account. Sign in to see your orders." action={<Link to="/orders" className="btn btn-md btn-grape">My orders</Link>} /></div>;
  const Info = ({ l, v, s }: { l: string; v: string; s: string }) => <div className="panel p-4"><p className="text-sm text-fg-3">{l}</p><p className="mt-1 font-display text-xl font-bold leading-tight">{v}</p><p className="text-sm text-fg-2">{s}</p></div>;
  return (
    <div className="container-x max-w-4xl py-8">
      <div className="mb-8 text-center">
        <CheckCircle2 size={58} className="mx-auto mb-3 animate-pop text-lime" strokeWidth={1.75} />
        <h1 className="text-5xl leading-none">Order placed</h1>
        <p className="mt-3 text-lg text-fg-2">Thanks, {o.customerName.split(' ')[0]}. Order <b className="text-fg">{o.number}</b> is confirmed. A receipt would be emailed to <b className="text-fg">{o.email}</b>.</p>
      </div>
      <div className="mb-5 grid gap-3 sm:grid-cols-3">
        <Info l="Estimated delivery" v={etaText(o)} s={SHIPPING_LABELS[o.shippingMethod].name} />
        <Info l="Payment" v={o.paymentLabel} s={o.paymentStatus === 'paid' ? 'Approved' : 'Payment due'} />
        <Info l="Placed" v={formatDate(o.createdAt, { day: 'numeric', month: 'long', year: 'numeric' })} s={plural(o.lines.reduce((n, l) => n + l.quantity, 0), 'item')} />
      </div>
      <div className="grid gap-5 md:grid-cols-[1fr_320px]">
        <section className="panel p-5"><h2 className="mb-1 text-2xl">Items</h2><OrderLines order={o} /></section>
        <div className="space-y-5">
          <section className="panel p-5"><h2 className="mb-2 text-2xl">Delivering to</h2><AddressBlock order={o} /></section>
          <section className="panel p-5"><h2 className="mb-3 text-2xl">Total</h2><TotalsTable totals={o.totals} couponCode={o.couponCode} /></section>
        </div>
      </div>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        {me ? <Link to={`/orders/${o.id}`} className="btn btn-lg btn-grape">Track this order</Link> : <Link to="/register" className="btn btn-lg btn-grape">Create an account</Link>}
        <Link to="/shop" className="btn btn-lg btn-outline">Keep shopping</Link>
      </div>
    </div>
  );
}

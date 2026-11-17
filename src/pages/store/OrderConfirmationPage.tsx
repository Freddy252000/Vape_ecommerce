import { Link, useParams } from 'react-router-dom';
import { CheckCircle2, PackageSearch } from 'lucide-react';
import { useOrderStore } from '@/store/orderStore';
import { useCurrentCustomer } from '@/store/authStore';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { TotalsTable } from '@/components/cart/CartBits';
import { AddressBlock, OrderLines, etaText } from '@/components/common/OrderBits';
import { EmptyState } from '@/components/ui/Misc';
import { SHIPPING_LABELS } from '@/constants/pricing';
import { formatDate } from '@/utils/format';

export default function OrderConfirmationPage() {
  const { id } = useParams();
  const o = useOrderStore((s) => s.orders.find((x) => x.id === id));
  const me = useCurrentCustomer();
  useDocumentTitle(o ? `Order ${o.number} confirmed` : 'Order not found');
  if (!o) return <div className="container-x py-8"><EmptyState page icon={<PackageSearch size={34} />} title="Order not found" body="Orders are saved on the device they were placed on." action={<Link to="/orders" className="btn btn-md btn-grape">My orders</Link>} /></div>;
  const Info = ({ l, v, s }: { l: string; v: string; s: string }) => <div className="panel p-4"><p className="text-sm text-fg-3">{l}</p><p className="mt-1 font-display text-xl font-bold leading-tight">{v}</p><p className="text-sm text-fg-2">{s}</p></div>;
  return (
    <div className="container-x max-w-4xl py-8">
      <div className="mb-8 text-center">
        <CheckCircle2 size={58} className="mx-auto mb-3 animate-pop text-lime" strokeWidth={1.75} />
        <h1 className="text-5xl leading-none">Order placed</h1>
        <p className="mt-3 text-lg text-fg-2">Thanks, {o.customerName.split(' ')[0]}. Order <b className="text-fg">{o.number}</b>{o.poNumber && <> (PO {o.poNumber})</>} is confirmed. A copy would be emailed to <b className="text-fg">{o.email}</b>.</p>
      </div>
      <div className="mb-5 grid gap-3 sm:grid-cols-3">
        <Info l="Estimated delivery" v={etaText(o)} s={SHIPPING_LABELS[o.shippingMethod].name} />
        <Info l="Payment" v={o.paymentLabel} s={o.paymentStatus === 'paid' ? 'Approved' : 'Payment due'} />
        <Info l="Placed" v={formatDate(o.createdAt, { day: 'numeric', month: 'long', year: 'numeric' })} s={`${o.lines.reduce((n, l) => n + l.quantity, 0)} units`} />
      </div>
      <div className="grid gap-5 md:grid-cols-[1fr_320px]">
        <section className="panel p-5"><h2 className="mb-1 text-2xl">Items</h2><OrderLines order={o} /></section>
        <div className="space-y-5">
          <section className="panel p-5"><h2 className="mb-2 text-2xl">Delivering to</h2><AddressBlock order={o} /></section>
          <section className="panel p-5"><h2 className="mb-3 text-2xl">Total</h2><TotalsTable totals={o.totals} couponCode={o.couponCode} /></section>
        </div>
      </div>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        {me ? <Link to={`/orders/${o.id}`} className="btn btn-lg btn-grape">Track this order</Link> : <Link to="/register" className="btn btn-lg btn-grape">Open a trade account</Link>}
        <Link to="/shop" className="btn btn-lg btn-outline">Keep shopping</Link>
      </div>
    </div>
  );
}

import { Link, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { PackageSearch, RotateCcw } from 'lucide-react';
import { useOrderStore } from '@/store/orderStore';
import { useInventoryStore } from '@/store/inventoryStore';
import { useCartStore } from '@/store/cartStore';
import { useCurrentCustomer } from '@/store/authStore';
import { useUiStore } from '@/store/uiStore';
import { confirm } from '@/store/confirmStore';
import { useProductMap } from '@/hooks/useCatalog';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { AddressBlock, OrderLines, OrderTimeline, PaymentPill, StatusPill, etaText } from '@/components/common/OrderBits';
import { TotalsTable } from '@/components/cart/CartBits';
import { Breadcrumbs, EmptyState } from '@/components/ui/Misc';
import { SHIPPING_LABELS } from '@/constants/pricing';
import { formatDate, plural } from '@/utils/format';

export default function OrderDetailsPage() {
  const { id } = useParams();
  const me = useCurrentCustomer()!;
  const o = useOrderStore((s) => s.orders.find((x) => x.id === id));
  const cancel = useOrderStore((s) => s.cancel);
  const restore = useInventoryStore((s) => s.restore);
  const add = useCartStore((s) => s.add);
  const setCartOpen = useUiStore((s) => s.setCartOpen);
  const map = useProductMap();
  useDocumentTitle(o ? `Order ${o.number}` : 'Order not found');
  if (!o || (o.customerId !== me.id && o.email !== me.email)) return <div className="container-x py-8"><EmptyState page icon={<PackageSearch size={34} />} title="Order not found" body="This order doesn’t exist or belongs to another account." action={<Link to="/orders" className="btn btn-md btn-grape">Back to orders</Link>} /></div>;
  const reorder = () => {
    const n = o.lines.filter((l) => { const p = map.get(l.productId); return p && add(p.id, l.quantity, p.stock).status !== 'out_of_stock'; }).length;
    if (n) { toast.success(`Added ${plural(n, 'line')} to your order`); setCartOpen(true); } else toast.error('These items are out of stock right now.');
  };
  return (
    <div className="container-x py-6">
      <Breadcrumbs items={[{ label: 'Orders', to: '/orders' }, { label: o.number }]} />
      <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
        <div><h1 className="text-5xl leading-none">Order {o.number}</h1><p className="mt-1 text-fg-2">Placed {formatDate(o.createdAt, { day: 'numeric', month: 'long', year: 'numeric', hour: 'numeric', minute: '2-digit' })}{o.poNumber && `, PO ${o.poNumber}`}</p></div>
        <div className="flex gap-2">
          <button onClick={reorder} className="btn btn-md btn-lime"><RotateCcw size={17} />Reorder</button>
          {o.status === 'processing' && <button onClick={async () => { if (await confirm({ title: 'Cancel this order?', body: o.paymentStatus === 'paid' ? 'Payment will be refunded.' : 'Nothing has been charged.', confirmLabel: 'Cancel order', cancelLabel: 'Keep order', tone: 'danger' }) && cancel(o.id)) { if (!o.id.startsWith('o-seed')) restore(o.lines); toast.success(`Order ${o.number} cancelled`); } }} className="btn btn-md btn-ghost text-red-300">Cancel order</button>}
        </div>
      </div>
      <section className="panel mb-5 p-5">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3"><div className="flex items-center gap-3"><StatusPill status={o.status} /><PaymentPill status={o.paymentStatus} /></div>{o.status !== 'cancelled' && <p>{o.status === 'delivered' ? 'Delivered' : 'Estimated delivery'} <b>{etaText(o)}</b></p>}</div>
        <OrderTimeline order={o} />
      </section>
      <div className="grid gap-5 xl:grid-cols-[1fr_340px]">
        <section className="panel p-5"><h2 className="mb-1 text-2xl">Items</h2><OrderLines order={o} /></section>
        <div className="space-y-5">
          <section className="panel p-5"><h2 className="mb-3 text-2xl">Payment summary</h2><TotalsTable totals={o.totals} couponCode={o.couponCode} shippingLabel={SHIPPING_LABELS[o.shippingMethod].name} /><p className="mt-3 text-sm text-fg-2">{o.paymentLabel}</p></section>
          <section className="panel p-5"><h2 className="mb-2 text-2xl">Delivery address</h2><AddressBlock order={o} /></section>
        </div>
      </div>
    </div>
  );
}

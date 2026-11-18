import { Link, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { PackageSearch, RotateCcw } from 'lucide-react';
import { useCartStore } from '@/store/cartStore';
import { useUiStore } from '@/store/uiStore';
import { confirm } from '@/store/confirmStore';
import { refreshCatalog } from '@/store/catalogStore';
import { useOrder } from '@/features/orders/useOrders';
import { useProductMap } from '@/hooks/useCatalog';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { api, errorMessage } from '@/services/api/client';
import { AddressBlock, OrderLines, OrderTimeline, PaymentPill, StatusPill, etaText } from '@/components/common/OrderBits';
import { TotalsTable } from '@/components/cart/CartBits';
import { Breadcrumbs, EmptyState, Skeleton } from '@/components/ui/Misc';
import { SHIPPING_LABELS } from '@/constants/pricing';
import { formatDate, plural } from '@/utils/format';
import type { Order } from '@/types';

export default function OrderDetailsPage() {
  const { id } = useParams();
  const { order: o, setOrder, loading } = useOrder(id);
  const add = useCartStore((s) => s.add);
  const setCartOpen = useUiStore((s) => s.setCartOpen);
  const map = useProductMap();
  useDocumentTitle(o ? `Order ${o.number}` : 'Order');
  if (loading) return <div className="container-x space-y-4 py-8"><Skeleton className="h-12 w-1/2" /><Skeleton className="h-40 w-full" /><Skeleton className="h-64 w-full" /></div>;
  if (!o) return <div className="container-x py-8"><EmptyState page icon={<PackageSearch size={34} />} title="Order not found" body="This order doesn’t exist or belongs to another account." action={<Link to="/orders" className="btn btn-md btn-grape">Back to orders</Link>} /></div>;
  const reorder = () => {
    const n = o.lines.filter((l) => { const p = map.get(l.productId); return p && add(p.id, l.quantity, p.stock).status !== 'out_of_stock'; }).length;
    if (n) { toast.success(`Added ${plural(n, 'product')} to your basket`); setCartOpen(true); } else toast.error('These items are out of stock right now.');
  };
  const cancel = async () => {
    if (!(await confirm({ title: 'Cancel this order?', body: o.paymentStatus === 'paid' ? 'Your payment will be refunded.' : 'Nothing has been charged.', confirmLabel: 'Cancel order', cancelLabel: 'Keep order', tone: 'danger' }))) return;
    try {
      const { order } = await api.post<{ order: Order }>(`/orders/${o.id}/cancel`);
      setOrder(order);
      void refreshCatalog();
      toast.success(`Order ${o.number} cancelled`);
    } catch (e) { toast.error(errorMessage(e)); }
  };
  return (
    <div className="container-x py-6">
      <Breadcrumbs items={[{ label: 'Orders', to: '/orders' }, { label: o.number }]} />
      <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
        <div><h1 className="text-5xl leading-none">Order {o.number}</h1><p className="mt-1 text-fg-2">Placed {formatDate(o.createdAt, { day: 'numeric', month: 'long', year: 'numeric', hour: 'numeric', minute: '2-digit' })}</p></div>
        <div className="flex gap-2">
          <button onClick={reorder} className="btn btn-md btn-lime"><RotateCcw size={17} />Buy again</button>
          {o.status === 'processing' && <button onClick={cancel} className="btn btn-md btn-ghost text-red-300">Cancel order</button>}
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

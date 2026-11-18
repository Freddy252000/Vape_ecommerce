import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Package, Search } from 'lucide-react';
import { useMyOrders } from '@/features/orders/useOrders';
import { searchOrders } from '@/services/repositories/orderRepository';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { PaymentPill, StatusPill, STATUS_LABEL } from '@/components/common/OrderBits';
import { ModelImage } from '@/components/product/ModelImage';
import { EmptyState, PageHeader, Skeleton } from '@/components/ui/Misc';
import { formatMoney } from '@/utils/money';
import { cn, formatDate, plural } from '@/utils/format';
import type { OrderStatus } from '@/types';

export default function OrdersPage() {
  useDocumentTitle('Orders');
  const { orders: mine, loading, error } = useMyOrders();
  const [q, setQ] = useState('');
  const [st, setSt] = useState<OrderStatus | 'all'>('all');
  const shown = useMemo(() => searchOrders(mine, q).filter((o) => st === 'all' || o.status === st), [mine, q, st]);
  return (
    <div className="container-x py-6">
      <PageHeader title="Orders" sub="Track deliveries and buy your favourites again" />
      {loading ? <div className="space-y-3"><Skeleton className="h-36 w-full" /><Skeleton className="h-36 w-full" /></div>
        : error ? <p role="alert" className="panel p-5 text-red-200">{error}</p>
        : mine.length === 0 ? <EmptyState icon={<Package size={34} />} title="No orders yet" body="Orders you place appear here with live delivery status." action={<Link to="/shop" className="btn btn-md btn-grape">Start shopping</Link>} /> : (
        <>
          <div className="mb-4 flex flex-col gap-3 sm:flex-row">
            <div className="relative flex-1"><Search size={17} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-fg-3" /><label htmlFor="oq" className="sr-only">Search orders</label><input id="oq" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Order number or product" className="input pl-10" /></div>
            <div className="flex gap-1.5 overflow-x-auto no-scrollbar">
              {(['all', 'processing', 'dispatched', 'delivered', 'cancelled'] as const).map((s) => <button key={s} onClick={() => setSt(s)} aria-pressed={st === s} className={cn('h-12 shrink-0 rounded-xl px-4 font-display text-base font-bold uppercase', st === s ? 'bg-grape-600 text-white' : 'border border-white/15 text-fg-2')}>{s === 'all' ? 'All' : STATUS_LABEL[s]}</button>)}
            </div>
          </div>
          {shown.length === 0 ? <p className="panel p-5 text-fg-2">No orders match. Try another search or status.</p> : (
            <ul className="space-y-3">
              {shown.map((o) => (
                <li key={o.id} className="panel overflow-hidden">
                  <div className="flex flex-wrap items-center gap-x-6 gap-y-2 border-b border-white/10 bg-white/5 px-4 py-3 text-sm">
                    <span><span className="block text-fg-3">Order</span><b>{o.number}</b></span>
                    <span><span className="block text-fg-3">Placed</span><b>{formatDate(o.createdAt)}</b></span>
                    <span><span className="block text-fg-3">Total</span><b>{formatMoney(o.totals.total)}</b></span>
                    <span className="ml-auto flex flex-col items-end gap-1"><StatusPill status={o.status} /><PaymentPill status={o.paymentStatus} /></span>
                  </div>
                  <div className="flex flex-wrap items-center gap-4 p-4">
                    <div className="flex -space-x-3">{o.lines.slice(0, 4).map((l) => <span key={l.productId} className="h-14 w-14 rounded-xl bg-white p-0.5 ring-2 ring-night-800"><ModelImage spec={l.model} alt={l.name} bg={false} /></span>)}</div>
                    <p className="min-w-0 flex-1"><span className="line-clamp-1 font-semibold">{o.lines.map((l) => l.name).join(', ')}</span><span className="text-sm text-fg-3">{plural(o.lines.reduce((n, l) => n + l.quantity, 0), 'item')}</span></p>
                    <Link to={`/orders/${o.id}`} className="btn btn-sm btn-outline">View details</Link>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </div>
  );
}

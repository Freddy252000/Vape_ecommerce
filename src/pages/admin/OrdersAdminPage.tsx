import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Download, Search } from 'lucide-react';
import { useApi } from '@/features/admin/useApi';
import { api, errorMessage } from '@/services/api/client';
import { AdminHeader, Card, ErrorNote, FilterChips, Table } from '@/components/admin/AdminUi';
import { PaymentPill, StatusPill } from '@/components/common/OrderBits';
import { Pagination, Skeleton } from '@/components/ui/Misc';
import { formatMoney } from '@/utils/money';
import { formatDate } from '@/utils/format';
import type { Order } from '@/types';

type Row = Order & { itemCount: number };
const STATUSES = [
  { value: 'all', label: 'All' }, { value: 'processing', label: 'Processing' }, { value: 'dispatched', label: 'Dispatched' },
  { value: 'out_for_delivery', label: 'Out for delivery' }, { value: 'delivered', label: 'Delivered' }, { value: 'cancelled', label: 'Cancelled' },
];

export default function OrdersAdminPage() {
  const [params, setParams] = useSearchParams();
  const status = params.get('status') ?? 'all';
  const page = Number(params.get('page') ?? 1);
  const q = params.get('q') ?? '';
  const [text, setText] = useState(q);
  useEffect(() => setText(q), [q]);
  const set = (patch: Record<string, string | null>) => setParams((prev) => {
    const next = new URLSearchParams(prev);
    for (const [k, v] of Object.entries(patch)) { if (v && v !== 'all') next.set(k, v); else next.delete(k); }
    if (!('page' in patch)) next.delete('page');
    return next;
  });
  const qs = new URLSearchParams({ status, page: String(page), q }).toString();
  const { data, loading, error, reload } = useApi<{ orders: Row[]; total: number; page: number; pageCount: number }>(`/admin/orders?${qs}`);

  return (
    <>
      <AdminHeader title="Orders" sub={data ? `${data.total.toLocaleString()} orders` : ' '}>
        <button onClick={() => api.download(`/admin/orders.csv?${new URLSearchParams({ status, q })}`, `orders-${new Date().toISOString().slice(0, 10)}.csv`).catch((e) => toast.error(errorMessage(e)))} className="btn btn-md btn-outline"><Download size={17} />Export CSV</button>
      </AdminHeader>
      <div className="mb-4 flex flex-col gap-3 xl:flex-row xl:items-center">
        <form className="relative xl:w-80" onSubmit={(e) => { e.preventDefault(); set({ q: text.trim() || null }); }}>
          <Search size={17} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-fg-3" />
          <label htmlFor="aq" className="sr-only">Search orders</label>
          <input id="aq" type="search" value={text} onChange={(e) => setText(e.target.value)} onBlur={() => text.trim() !== q && set({ q: text.trim() || null })} placeholder="Order number, name or email" className="input h-10 pl-10" />
        </form>
        <FilterChips label="Status" value={status} options={STATUSES} onChange={(v) => set({ status: v })} />
      </div>
      {error ? <ErrorNote message={error} retry={reload} /> : (
        <Card pad={false}>
          {loading && !data ? <div className="space-y-2 p-5">{Array.from({ length: 6 }, (_, i) => <Skeleton key={i} className="h-12" />)}</div> : (
            <Table head={['Order', 'Date', 'Customer', 'Items', 'Status', 'Payment', 'Total']} empty={data?.orders.length === 0 && <p className="p-5 text-fg-3">No orders match these filters.</p>} className={loading ? 'opacity-60' : ''}>
              {data?.orders.map((o) => (
                <tr key={o.id}>
                  <td><Link to={`/admin/orders/${o.id}`} className="font-semibold text-lime hover:underline">{o.number}</Link></td>
                  <td className="whitespace-nowrap text-fg-2">{formatDate(o.createdAt, { day: 'numeric', month: 'short', year: '2-digit', hour: '2-digit', minute: '2-digit' })}</td>
                  <td><span className="block font-semibold">{o.customerName}</span><span className="text-xs text-fg-3">{o.customerId ? o.email : `${o.email} · guest`}</span></td>
                  <td className="tabular-nums">{o.itemCount}</td>
                  <td><StatusPill status={o.status} /></td>
                  <td><PaymentPill status={o.paymentStatus} /></td>
                  <td className="tabular-nums font-semibold">{formatMoney(o.totals.total)}</td>
                </tr>
              ))}
            </Table>
          )}
          {data && data.pageCount > 1 && <div className="border-t border-white/10 p-4"><Pagination className="" page={data.page} pageCount={data.pageCount} onChange={(p) => set({ page: String(p) })} /></div>}
        </Card>
      )}
    </>
  );
}

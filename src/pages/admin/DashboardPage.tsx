import { useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, ChevronRight, RefreshCw } from 'lucide-react';
import { useApi } from '@/features/admin/useApi';
import { AdminHeader, Card, ErrorNote, FilterChips, pctChange, StatTile, Table } from '@/components/admin/AdminUi';
import { BarList, RevenueChart, ViewToggle } from '@/components/admin/Charts';
import { StatusPill } from '@/components/common/OrderBits';
import { Skeleton } from '@/components/ui/Misc';
import { formatMoney } from '@/utils/money';
import { formatDate } from '@/utils/format';
import type { OrderStatus } from '@/types';

interface Kpi { revenue: number; orders: number; aov: number; units: number; grossProfit: number; netRevenue: number; newCustomers: number }
interface Stats {
  days: number; current: Kpi; previous: Kpi;
  daily: { date: string; revenue: number; orders: number }[];
  topProducts: { id: string; name: string; units: number; revenue: number }[];
  byCategory: { slug: string; name: string; revenue: number; units: number }[];
  statusCounts: Partial<Record<OrderStatus, number>>;
  lowStock: { id: string; name: string; stock: number; sku: string }[];
  recentOrders: { id: string; number: string; customerName: string; createdAt: string; total: number; status: OrderStatus; items: number }[];
}

const RANGES = [{ value: '7', label: '7 days' }, { value: '30', label: '30 days' }, { value: '90', label: '90 days' }];
const n = (v: number) => v.toLocaleString('en-GB');

export default function DashboardPage() {
  const [range, setRange] = useState('30');
  const [tables, setTables] = useState({ revenue: false, category: false });
  const { data, loading, error, reload } = useApi<Stats>(`/admin/stats?days=${range}`);
  const c = data?.current, p = data?.previous;
  const margin = (k?: Kpi) => (k && k.netRevenue > 0 ? (k.grossProfit / k.netRevenue) * 100 : 0);
  const toFulfil = (data?.statusCounts.processing ?? 0);

  return (
    <>
      <AdminHeader title="Dashboard" sub={`Store performance, last ${range} days compared with the ${range} days before.`}>
        <FilterChips label="Date range" value={range} options={RANGES} onChange={setRange} />
        <button onClick={reload} className="btn btn-sm btn-ghost h-10" aria-label="Refresh"><RefreshCw size={16} /></button>
      </AdminHeader>
      {error && !data ? <ErrorNote message={error} retry={reload} /> : loading && !data ? (
        <div className="space-y-4"><div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">{Array.from({ length: 6 }, (_, i) => <Skeleton key={i} className="h-28" />)}</div><Skeleton className="h-72" /></div>
      ) : data && c && p && (
        <div className={loading ? 'opacity-60 transition-opacity' : 'transition-opacity'}>
          {toFulfil > 0 && (
            <Link to="/admin/orders?status=processing" className="panel-glow mb-4 flex items-center justify-between gap-3 p-4">
              <span className="font-semibold">{n(toFulfil)} {toFulfil === 1 ? 'order is' : 'orders are'} waiting to be dispatched</span>
              <span className="flex items-center gap-1 font-display font-bold uppercase text-lime">Fulfil<ChevronRight size={18} /></span>
            </Link>
          )}
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <StatTile hero label="Revenue (inc VAT)" value={formatMoney(c.revenue)} delta={pctChange(c.revenue, p.revenue)} />
            <StatTile label="Orders" value={n(c.orders)} delta={pctChange(c.orders, p.orders)} />
            <StatTile label="Average order value" value={formatMoney(c.aov)} delta={pctChange(c.aov, p.aov)} />
            <StatTile label="Gross profit (ex VAT)" value={formatMoney(c.grossProfit)} delta={pctChange(c.grossProfit, p.grossProfit)} />
            <StatTile label="Gross margin" value={`${margin(c).toFixed(1)}%`} hint={`${margin(p).toFixed(1)}% previous period`} />
            <StatTile label="Items sold" value={n(c.units)} delta={pctChange(c.units, p.units)} />
            <StatTile label="New accounts" value={n(c.newCustomers)} delta={pctChange(c.newCustomers, p.newCustomers)} />
          </div>

          <div className="mt-4 grid gap-4 xl:grid-cols-[1fr_380px]">
            <Card title="Revenue per day" action={<ViewToggle table={tables.revenue} onChange={(t) => setTables((s) => ({ ...s, revenue: t }))} />}>
              <RevenueChart data={data.daily} table={tables.revenue} />
            </Card>
            <Card title="Sales by category" action={<ViewToggle table={tables.category} onChange={(t) => setTables((s) => ({ ...s, category: t }))} />}>
              <BarList label="Revenue by category" table={tables.category} rows={data.byCategory.map((x) => ({ key: x.slug, label: x.name, value: x.revenue, extra: `${n(x.units)} sold` }))} />
            </Card>
          </div>

          <div className="mt-4 grid gap-4 xl:grid-cols-2">
            <Card title="Top products" pad={false} action={<Link to="/admin/products" className="link text-sm">All products</Link>}>
              <Table head={['Product', 'Sold', 'Revenue']} empty={data.topProducts.length === 0 && <p className="p-5 text-fg-3">No sales in this period.</p>}>
                {data.topProducts.map((t) => <tr key={t.id}><td><Link to={`/admin/products/${t.id}`} className="font-semibold hover:text-lime">{t.name}</Link></td><td className="tabular-nums">{n(t.units)}</td><td className="tabular-nums font-semibold">{formatMoney(t.revenue)}</td></tr>)}
              </Table>
            </Card>
            <Card title="Recent orders" pad={false} action={<Link to="/admin/orders" className="link text-sm">All orders</Link>}>
              <Table head={['Order', 'Customer', 'Status', 'Total']}>
                {data.recentOrders.map((o) => <tr key={o.id}><td><Link to={`/admin/orders/${o.id}`} className="font-semibold hover:text-lime">{o.number}</Link><span className="block text-xs text-fg-3">{formatDate(o.createdAt, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</span></td><td>{o.customerName}<span className="block text-xs text-fg-3">{o.items} items</span></td><td><StatusPill status={o.status} /></td><td className="tabular-nums font-semibold">{formatMoney(o.total)}</td></tr>)}
              </Table>
            </Card>
          </div>

          <div className="mt-4 grid gap-4 lg:grid-cols-2">
            <Card title="Order pipeline">
              <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {(['processing', 'dispatched', 'out_for_delivery', 'delivered'] as const).map((s) => (
                  <Link key={s} to={`/admin/orders?status=${s}`} className="rounded-xl border border-white/10 p-3 hover:border-grape-400/60">
                    <dt><StatusPill status={s} /></dt><dd className="mt-2 text-2xl font-semibold">{n(data.statusCounts[s] ?? 0)}</dd>
                  </Link>
                ))}
              </dl>
              <p className="mt-3 text-sm text-fg-3">All-time counts. {n(data.statusCounts.cancelled ?? 0)} cancelled.</p>
            </Card>
            <Card title="Low stock" action={<Link to="/admin/products?stock=low" className="link text-sm">Manage stock</Link>}>
              {data.lowStock.length === 0 ? <p className="text-fg-3">Everything is well stocked.</p> : (
                <ul className="divide-y divide-white/5">
                  {data.lowStock.map((s) => (
                    <li key={s.id} className="flex items-center justify-between gap-3 py-2">
                      <Link to={`/admin/products/${s.id}`} className="min-w-0 truncate hover:text-lime">{s.name}<span className="ml-2 text-xs text-fg-3">{s.sku}</span></Link>
                      <span className={s.stock === 0 ? 'flex shrink-0 items-center gap-1 text-sm font-semibold text-red-300' : 'flex shrink-0 items-center gap-1 text-sm font-semibold text-amber-300'}><AlertTriangle size={14} aria-hidden />{s.stock === 0 ? 'Sold out' : `${s.stock} left`}</span>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          </div>
        </div>
      )}
    </>
  );
}

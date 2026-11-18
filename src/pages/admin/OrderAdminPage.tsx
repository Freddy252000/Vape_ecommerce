import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { ArrowRight, Loader2, Mail, Phone } from 'lucide-react';
import { useApi } from '@/features/admin/useApi';
import { api, errorMessage } from '@/services/api/client';
import { confirm } from '@/store/confirmStore';
import { AdminHeader, Card, ErrorNote } from '@/components/admin/AdminUi';
import { AddressBlock, OrderTimeline, PaymentPill, StatusPill, STATUS_LABEL } from '@/components/common/OrderBits';
import { TotalsTable } from '@/components/cart/CartBits';
import { ModelImage } from '@/components/product/ModelImage';
import { Breadcrumbs, Skeleton } from '@/components/ui/Misc';
import { SHIPPING_LABELS, VAT_RATE } from '@/constants/pricing';
import { formatMoney } from '@/utils/money';
import { formatDate } from '@/utils/format';
import type { Order, OrderStatus, PaymentStatus } from '@/types';

type Resp = { order: Order; customer: { id: string; name: string; email: string } | null; nextStatuses: OrderStatus[] };

export default function OrderAdminPage() {
  const { id } = useParams();
  const { data, setData, loading, error, reload } = useApi<Resp>(`/admin/orders/${id}`);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState('');
  if (error) return <ErrorNote message={error} retry={reload} />;
  if (loading || !data) return <div className="space-y-4"><Skeleton className="h-12 w-1/2" /><Skeleton className="h-40" /><Skeleton className="h-64" /></div>;
  const o = data.order;
  const patch = async (body: { status?: OrderStatus; paymentStatus?: PaymentStatus; note?: string }, ok: string) => {
    setBusy(true);
    try { const r = await api.patch<{ order: Order; nextStatuses: OrderStatus[] }>(`/admin/orders/${o.id}`, body); setData({ ...data, ...r }); toast.success(ok); return true; }
    catch (e) { toast.error(errorMessage(e)); return false; }
    finally { setBusy(false); }
  };
  const move = async (s: OrderStatus) => {
    if (s === 'cancelled' && !(await confirm({ title: `Cancel ${o.number}?`, body: `Stock is returned to inventory${o.paymentStatus === 'paid' ? ' and the payment is marked refunded' : ''}.`, confirmLabel: 'Cancel order', cancelLabel: 'Keep order', tone: 'danger' }))) return;
    await patch({ status: s }, `Order marked ${STATUS_LABEL[s].toLowerCase()}`);
  };
  const cost = o.lines.reduce((s, l) => s + (l.unitCost ?? 0) * l.quantity, 0);
  const net = o.totals.total - o.totals.vat;
  const profit = net - cost - Math.round(o.totals.shipping / (1 + VAT_RATE));

  return (
    <>
      <Breadcrumbs items={[{ label: 'Orders', to: '/admin/orders' }, { label: o.number }]} />
      <AdminHeader title={o.number} sub={<>Placed {formatDate(o.createdAt, { weekday: 'short', day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' })} · {SHIPPING_LABELS[o.shippingMethod].name}</>}>
        {data.nextStatuses.filter((s) => s !== 'cancelled').map((s) => <button key={s} disabled={busy} onClick={() => move(s)} className="btn btn-md btn-lime">{busy ? <Loader2 size={16} className="animate-spin" /> : <ArrowRight size={17} />}Mark {STATUS_LABEL[s].toLowerCase()}</button>)}
        {data.nextStatuses.includes('cancelled') && <button disabled={busy} onClick={() => move('cancelled')} className="btn btn-md btn-ghost text-red-300">Cancel order</button>}
      </AdminHeader>

      <Card className="mb-4">
        <div className="mb-5 flex flex-wrap items-center gap-3"><StatusPill status={o.status} /><PaymentPill status={o.paymentStatus} /></div>
        <OrderTimeline order={o} />
      </Card>

      <div className="grid gap-4 xl:grid-cols-[1fr_360px]">
        <div className="space-y-4">
          <Card title="Items" pad={false}>
            <ul className="divide-y divide-white/5 px-5 pb-2">
              {o.lines.map((l) => (
                <li key={l.productId} className="flex items-center gap-3 py-3">
                  <span className="h-14 w-14 shrink-0 rounded-lg bg-white p-0.5"><ModelImage spec={l.model} alt={l.name} bg={false} /></span>
                  <div className="min-w-0 flex-1"><Link to={`/admin/products/${l.productId}`} className="line-clamp-1 font-semibold hover:text-lime">{l.name}</Link><p className="text-sm text-fg-3">{l.quantity} × {formatMoney(l.unitPrice)} · cost {formatMoney(l.unitCost ?? 0)} ex VAT</p></div>
                  <p className="font-semibold tabular-nums">{formatMoney(l.unitPrice * l.quantity)}</p>
                </li>
              ))}
            </ul>
          </Card>
          <Card title="Activity">
            <ol className="space-y-3 text-sm">
              {(o.events ?? []).slice().reverse().map((e, i) => (
                <li key={i} className="flex gap-3"><span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-grape-400" aria-hidden />
                  <div><p><b>{e.status === 'note' ? 'Note' : e.status === 'payment' ? 'Payment' : STATUS_LABEL[e.status as OrderStatus]}</b>{e.note && <span className="text-fg-2">: {e.note}</span>}</p><p className="text-xs text-fg-3">{formatDate(e.at, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}{e.by && ` · ${e.by}`}</p></div>
                </li>
              ))}
            </ol>
            <form className="mt-4 flex gap-2" onSubmit={async (e) => { e.preventDefault(); if (note.trim() && (await patch({ note: note.trim() }, 'Note added'))) setNote(''); }}>
              <label htmlFor="note" className="sr-only">Add an internal note</label>
              <input id="note" value={note} onChange={(e) => setNote(e.target.value)} maxLength={500} placeholder="Add an internal note" className="input h-11" />
              <button disabled={!note.trim() || busy} className="btn btn-md btn-outline h-11 shrink-0">Add</button>
            </form>
          </Card>
        </div>
        <div className="space-y-4">
          <Card title="Customer">
            <p className="font-semibold">{o.customerName}</p>
            {data.customer ? <Link to={`/admin/customers/${data.customer.id}`} className="link text-sm">View account</Link> : <p className="text-sm text-fg-3">Guest checkout</p>}
            <p className="mt-3 flex items-center gap-2 text-sm text-fg-2"><Mail size={15} />{o.email}</p>
            <p className="mt-1 flex items-center gap-2 text-sm text-fg-2"><Phone size={15} />{o.phone}</p>
          </Card>
          <Card title="Payment">
            <TotalsTable totals={o.totals} couponCode={o.couponCode} shippingLabel={SHIPPING_LABELS[o.shippingMethod].name} />
            <dl className="mt-4 space-y-1.5 border-t border-white/10 pt-4 text-sm">
              <div className="flex justify-between"><dt className="text-fg-3">Net revenue (ex VAT)</dt><dd className="font-semibold">{formatMoney(net)}</dd></div>
              <div className="flex justify-between"><dt className="text-fg-3">Cost of goods</dt><dd className="font-semibold">{formatMoney(cost)}</dd></div>
              <div className="flex justify-between"><dt className="text-fg-3">Gross profit (after delivery)</dt><dd className="font-semibold">{formatMoney(profit)}</dd></div>
            </dl>
            <p className="mt-3 text-sm text-fg-2">{o.paymentLabel}</p>
            <label htmlFor="pay" className="label mt-4">Payment status</label>
            <select id="pay" disabled={busy} value={o.paymentStatus} onChange={(e) => patch({ paymentStatus: e.target.value as PaymentStatus }, 'Payment status updated')} className="input h-11">
              <option value="paid">Paid</option><option value="awaiting">Awaiting payment</option><option value="refunded">Refunded</option>
            </select>
          </Card>
          <Card title="Ship to"><AddressBlock order={o} /></Card>
        </div>
      </div>
    </>
  );
}

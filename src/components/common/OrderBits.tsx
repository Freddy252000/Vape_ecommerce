import { Link } from 'react-router-dom';
import { Check } from 'lucide-react';
import type { Order, OrderStatus, PaymentStatus } from '@/types';
import { ModelImage } from '@/components/product/ModelImage';
import { formatMoney } from '@/utils/money';
import { cn, formatDate } from '@/utils/format';

export const STATUS_LABEL: Record<OrderStatus, string> = { processing: 'Processing', dispatched: 'Dispatched', out_for_delivery: 'Out for delivery', delivered: 'Delivered', cancelled: 'Cancelled' };
const STYLE: Record<OrderStatus, string> = { processing: 'bg-amber-400/20 text-amber-200', dispatched: 'bg-grape-500/30 text-grape-300', out_for_delivery: 'bg-cyan-400/20 text-cyan-200', delivered: 'bg-lime/20 text-lime', cancelled: 'bg-white/10 text-fg-3' };
const PAY: Record<PaymentStatus, string> = { paid: 'text-lime', awaiting: 'text-amber-300', refunded: 'text-fg-3' };

export const StatusPill = ({ status }: { status: OrderStatus }) => <span className={cn('inline-flex rounded-full px-2.5 py-1 font-display text-sm font-bold uppercase tracking-wide', STYLE[status])}>{STATUS_LABEL[status]}</span>;
export const PaymentPill = ({ status }: { status: PaymentStatus }) => <span className={cn('text-xs font-bold uppercase', PAY[status])}>{status === 'awaiting' ? 'Payment due' : `Payment ${status}`}</span>;

const STEPS: OrderStatus[] = ['processing', 'dispatched', 'out_for_delivery', 'delivered'];
export function OrderTimeline({ order }: { order: Order }) {
  if (order.status === 'cancelled') return <p className="rounded-xl bg-white/5 p-4 text-fg-2">This order was cancelled{order.paymentStatus === 'refunded' ? ' and your payment was refunded.' : '.'}</p>;
  const at = STEPS.indexOf(order.status);
  return (
    <ol className="grid grid-cols-4">
      {STEPS.map((s, i) => (
        <li key={s} className="relative flex flex-col items-center text-center">
          {i > 0 && <span aria-hidden className={cn('absolute right-1/2 top-3.5 h-0.5 w-full', i <= at ? 'bg-lime' : 'bg-white/15')} />}
          <span className={cn('relative z-10 flex h-7 w-7 items-center justify-center rounded-full border-2', i <= at ? 'border-lime bg-lime text-lime-900' : 'border-white/20 bg-night-800 text-fg-3')}>{i <= at ? <Check size={15} strokeWidth={3} /> : <span className="text-xs font-bold">{i + 1}</span>}</span>
          <span className={cn('mt-2 text-xs font-semibold sm:text-sm', i <= at ? 'text-fg' : 'text-fg-3')}>{STATUS_LABEL[s]}</span>
        </li>
      ))}
    </ol>
  );
}

export function OrderLines({ order }: { order: Order }) {
  return (
    <ul className="divide-y divide-white/10">
      {order.lines.map((l) => (
        <li key={l.productId} className="flex items-center gap-3 py-3">
          <Link to={`/product/${l.productId}`} className="h-16 w-16 shrink-0 rounded-lg bg-white p-0.5"><ModelImage spec={l.model} alt={l.name} bg={false} /></Link>
          <div className="min-w-0 flex-1">
            <Link to={`/product/${l.productId}`} className="line-clamp-2 font-semibold hover:text-lime">{l.name}</Link>
            <p className="text-sm text-fg-3">{l.quantity} × {formatMoney(l.unitPrice)}{l.unitPrice < l.basePrice && <span className="ml-1 text-lime">(tier price)</span>}</p>
          </div>
          <p className="font-display text-lg font-bold">{formatMoney(l.unitPrice * l.quantity)}</p>
        </li>
      ))}
    </ul>
  );
}

export function AddressBlock({ order }: { order: Order }) {
  const a = order.address;
  return <address className="not-italic leading-relaxed text-fg-2"><b className="text-fg">{a.fullName}</b>{a.company && <><br />{a.company}</>}<br />{a.line1}<br />{a.city}{a.county ? `, ${a.county}` : ''}<br />{a.postcode}<br />{a.country}<br />{a.phone}</address>;
}

export const etaText = (o: Order) => formatDate(o.estimatedDelivery, { weekday: 'long', day: 'numeric', month: 'long' });

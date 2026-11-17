import type { Order, OrderStatus, PaymentMethod, PaymentStatus } from '@/types';
import { PAYMENT_LABELS } from '@/constants/pricing';
import { computeTotals, priceLines } from '@/services/pricing';
import { getBrand, products } from './catalog';
import { findCoupon } from './coupons';
import { seedCustomers } from './customers';

const byId = (id: string) => products.find((p) => p.id === id);
const me = seedCustomers[0];
const shop = me.addresses[0];

interface Seed { n: string; date: string; items: [string, number][]; status: OrderStatus; pay: PaymentMethod; ps: PaymentStatus; coupon?: string; eta: string; po?: string }
const seeds: Seed[] = [
  { n: 'VW-260903-4410', date: '2026-09-03T09:15:00Z', items: [['v001', 100], ['v002', 50], ['v024', 60]], status: 'delivered', pay: 'invoice', ps: 'paid', eta: '2026-09-05T00:00:00Z', po: 'PO-1182' },
  { n: 'VW-261012-7731', date: '2026-10-12T14:02:00Z', items: [['v016', 10], ['v034', 20]], status: 'delivered', pay: 'card', ps: 'paid', coupon: 'TRADE10', eta: '2026-10-15T00:00:00Z' },
  { n: 'VW-261109-2208', date: '2026-11-09T11:30:00Z', items: [['v009', 120], ['v010', 60], ['v024', 100], ['v025', 50]], status: 'dispatched', pay: 'bank', ps: 'paid', eta: '2026-11-17T00:00:00Z', po: 'PO-1240' },
  { n: 'VW-261115-9054', date: '2026-11-15T16:45:00Z', items: [['v030', 24], ['v036', 15]], status: 'processing', pay: 'invoice', ps: 'awaiting', eta: '2026-11-19T00:00:00Z' },
];

export const seedOrders: Order[] = seeds.map((s, i) => {
  const lines = priceLines(s.items.map(([productId, quantity]) => ({ productId, quantity })), byId);
  const c = s.coupon ? findCoupon(s.coupon) : undefined;
  return {
    id: `o-seed-${i + 1}`, number: s.n, customerId: me.id, email: me.email, customerName: me.name, company: me.company, phone: me.phone, createdAt: s.date,
    lines: lines.map((l) => ({ productId: l.product.id, name: l.product.name, meta: l.product.meta, brand: getBrand(l.product.brandId)?.name ?? '', model: l.product.model, unitPrice: l.unitPrice, basePrice: l.product.price, quantity: l.quantity })),
    totals: computeTotals(lines, { coupon: c && { ...c, expiresAt: '2099-01-01T00:00:00Z' } }),
    couponCode: s.coupon, shippingMethod: 'standard', paymentMethod: s.pay,
    paymentLabel: s.pay === 'card' ? 'Card ending 4242 (simulated)' : PAYMENT_LABELS[s.pay], paymentStatus: s.ps, status: s.status,
    address: { fullName: shop.fullName, company: shop.company, phone: shop.phone, line1: shop.line1, city: shop.city, county: shop.county, postcode: shop.postcode, country: shop.country },
    estimatedDelivery: s.eta, poNumber: s.po,
  };
});

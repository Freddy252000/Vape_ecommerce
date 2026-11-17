import { PAYMENT_LABELS, SHIPPING_LABELS, MIN_ORDER } from '@/constants/pricing';
import { getBrand } from '@/data/catalog';
import { computeTotals, validateCoupon, type PricedLine } from '@/services/pricing';
import { addBusinessDays } from '@/utils/format';
import { formatMoney } from '@/utils/money';
import { orderNumber, uid } from '@/utils/id';
import type { Coupon, Order } from '@/types';
import type { CheckoutValues } from './schemas';

export type PlaceOrderResult = { ok: true; order: Order } | { ok: false; error: string };

/** Builds an order from validated checkout values. The card number is used only for its last 4 digits. */
export function buildOrder(lines: PricedLine[], v: CheckoutValues, coupon: Coupon | undefined, customerId: string | null, now = new Date()): PlaceOrderResult {
  if (!lines.length) return { ok: false, error: 'Your order is empty.' };
  const short = lines.find((l) => l.quantity > l.product.stock);
  if (short) return { ok: false, error: short.product.stock === 0 ? `${short.product.name} just sold out. Remove it to continue.` : `Only ${short.product.stock} of ${short.product.name} left. Lower the quantity to continue.` };
  const totals = computeTotals(lines, { coupon, shippingMethod: v.shippingMethod });
  if (totals.subtotal < MIN_ORDER) return { ok: false, error: `The minimum trade order is ${formatMoney(MIN_ORDER)} ex VAT.` };
  const last4 = (v.cardNumber ?? '').replace(/\D/g, '').slice(-4);
  return {
    ok: true,
    order: {
      id: uid('o'), number: orderNumber(now), customerId, email: v.email.trim().toLowerCase(), customerName: v.fullName.trim(), company: v.company.trim(), phone: v.phone.trim(),
      createdAt: now.toISOString(),
      lines: lines.map((l) => ({ productId: l.product.id, name: l.product.name, meta: l.product.meta, brand: getBrand(l.product.brandId)?.name ?? '', model: l.product.model, unitPrice: l.unitPrice, basePrice: l.product.price, quantity: l.quantity })),
      totals,
      couponCode: coupon && validateCoupon(coupon, totals.subtotal).ok ? coupon.code : undefined,
      shippingMethod: v.shippingMethod, paymentMethod: v.paymentMethod,
      paymentLabel: v.paymentMethod === 'card' ? `Card ending ${last4} (simulated)` : PAYMENT_LABELS[v.paymentMethod],
      paymentStatus: v.paymentMethod === 'card' || v.paymentMethod === 'paypal' ? 'paid' : 'awaiting',
      status: 'processing',
      address: { fullName: v.fullName.trim(), company: v.company.trim(), phone: v.phone.trim(), line1: v.line1.trim(), city: v.city.trim(), county: v.county?.trim() ?? '', postcode: v.postcode.trim().toUpperCase(), country: v.country },
      estimatedDelivery: addBusinessDays(now, SHIPPING_LABELS[v.shippingMethod].days).toISOString(),
      poNumber: v.poNumber?.trim() || undefined,
    },
  };
}

import { FREE_SHIPPING_THRESHOLD, SHIPPING_RATES, VAT_RATE } from '@/constants/pricing';
import type { CartItem, Coupon, Pence, Product, ShippingMethod, Totals } from '@/types';

/**
 * Single source of truth for retail prices, shared by the browser and the Node server.
 * Integer pence throughout; every price includes VAT.
 */

export const dealPercent = (p: Pick<Product, 'price' | 'wasPrice'>) =>
  p.wasPrice && p.wasPrice > p.price ? Math.round((1 - p.price / p.wasPrice) * 100) : 0;

/** VAT contained in a VAT-inclusive amount. */
export const vatIncluded = (gross: Pence): Pence => Math.round(gross - gross / (1 + VAT_RATE));
/** Net (ex VAT) value of a VAT-inclusive amount. */
export const netOf = (gross: Pence): Pence => gross - vatIncluded(gross);

/** Gross margin on one unit: (price ex VAT − cost) / price ex VAT. Admin only. */
export const grossMarginPercent = (p: Pick<Product, 'price' | 'cost'>) => {
  if (!p.cost || p.price <= 0) return 0;
  const net = p.price / (1 + VAT_RATE);
  return Math.round(((net - p.cost) / net) * 100);
};

export interface PricedLine { product: Product; quantity: number; unitPrice: Pence; lineTotal: Pence }

export function priceLines(items: CartItem[], lookup: (id: string) => Product | undefined): PricedLine[] {
  return items.flatMap((i) => {
    const product = lookup(i.productId);
    if (!product || i.quantity <= 0) return [];
    return [{ product, quantity: i.quantity, unitPrice: product.price, lineTotal: product.price * i.quantity }];
  });
}

export type CouponCheck = { ok: true; coupon: Coupon } | { ok: false; reason: string };

export function validateCoupon(coupon: Coupon | undefined, subtotal: Pence, now = new Date()): CouponCheck {
  if (!coupon || coupon.active === false) return { ok: false, reason: 'That code isn’t valid. Check the spelling and try again.' };
  if (new Date(coupon.expiresAt) < now) return { ok: false, reason: `${coupon.code} has expired.` };
  if (subtotal < coupon.minSubtotal) return { ok: false, reason: `${coupon.code} needs £${(coupon.minSubtotal / 100).toFixed(2)} in your basket.` };
  return { ok: true, coupon };
}

export function couponDiscount(coupon: Coupon | undefined, subtotal: Pence): Pence {
  if (!coupon) return 0;
  if (coupon.type === 'percent') return Math.round((subtotal * coupon.value) / 100);
  if (coupon.type === 'fixed') return Math.min(coupon.value, subtotal);
  return 0;
}

export function shippingCost(method: ShippingMethod, goods: Pence, coupon?: Coupon): Pence {
  if (goods <= 0) return 0;
  if (method === 'standard' && (coupon?.type === 'freeship' || goods >= FREE_SHIPPING_THRESHOLD)) return 0;
  return SHIPPING_RATES[method];
}

export function computeTotals(lines: PricedLine[], opts: { coupon?: Coupon; shippingMethod?: ShippingMethod; now?: Date } = {}): Totals {
  const subtotal = lines.reduce((s, l) => s + l.lineTotal, 0);
  const valid = opts.coupon && validateCoupon(opts.coupon, subtotal, opts.now).ok ? opts.coupon : undefined;
  const discount = couponDiscount(valid, subtotal);
  const goods = subtotal - discount;
  const shipping = shippingCost(opts.shippingMethod ?? 'standard', goods, valid);
  const total = goods + shipping;
  return { subtotal, couponDiscount: discount, shipping, vat: vatIncluded(total), total };
}

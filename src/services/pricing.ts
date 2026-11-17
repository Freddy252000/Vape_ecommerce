import { FREE_SHIPPING_THRESHOLD, SHIPPING_RATES, TIERS, VAT_RATE } from '@/constants/pricing';
import type { CartItem, Coupon, Pence, Product, ShippingMethod, Totals } from '@/types';

/** Single source of truth for prices. Integer pence throughout; ex VAT unless stated. */

export const tierFor = (qty: number) => [...TIERS].reverse().find((t) => qty >= t.min) ?? TIERS[0];
export const nextTier = (qty: number) => TIERS.find((t) => t.min > qty);
export const tierUnitPrice = (price: Pence, qty: number): Pence => Math.round((price * (100 - tierFor(qty).off)) / 100);

export const dealPercent = (p: Pick<Product, 'price' | 'wasPrice'>) =>
  p.wasPrice && p.wasPrice > p.price ? Math.round((1 - p.price / p.wasPrice) * 100) : 0;

/** Retailer margin at RRP: (RRP ex VAT − trade) / RRP ex VAT. */
export const marginPercent = (p: Pick<Product, 'price' | 'rrp'>) => {
  const rrpEx = p.rrp / (1 + VAT_RATE);
  return Math.max(0, Math.round(((rrpEx - p.price) / rrpEx) * 100));
};

export interface PricedLine { product: Product; quantity: number; unitPrice: Pence; lineTotal: Pence; tierSavings: Pence; tierOff: number }

export function priceLines(items: CartItem[], lookup: (id: string) => Product | undefined): PricedLine[] {
  return items.flatMap((i) => {
    const product = lookup(i.productId);
    if (!product) return [];
    const unitPrice = tierUnitPrice(product.price, i.quantity);
    return [{ product, quantity: i.quantity, unitPrice, lineTotal: unitPrice * i.quantity, tierSavings: (product.price - unitPrice) * i.quantity, tierOff: tierFor(i.quantity).off }];
  });
}

export type CouponCheck = { ok: true; coupon: Coupon } | { ok: false; reason: string };

export function validateCoupon(coupon: Coupon | undefined, subtotal: Pence, now = new Date()): CouponCheck {
  if (!coupon) return { ok: false, reason: 'That code isn’t valid. Check the spelling and try again.' };
  if (new Date(coupon.expiresAt) < now) return { ok: false, reason: `${coupon.code} has expired.` };
  if (subtotal < coupon.minSubtotal) return { ok: false, reason: `${coupon.code} needs £${(coupon.minSubtotal / 100).toFixed(2)} ex VAT in your order.` };
  return { ok: true, coupon };
}

export function couponDiscount(coupon: Coupon | undefined, subtotal: Pence): Pence {
  if (!coupon) return 0;
  if (coupon.type === 'percent') return Math.round((subtotal * coupon.value) / 100);
  if (coupon.type === 'fixed') return Math.min(coupon.value, subtotal);
  return 0;
}

export function shippingCost(method: ShippingMethod, net: Pence, coupon?: Coupon): Pence {
  if (net <= 0) return 0;
  if (method === 'standard' && (coupon?.type === 'freeship' || net >= FREE_SHIPPING_THRESHOLD)) return 0;
  return SHIPPING_RATES[method];
}

export function computeTotals(lines: PricedLine[], opts: { coupon?: Coupon; shippingMethod?: ShippingMethod } = {}): Totals {
  const subtotal = lines.reduce((s, l) => s + l.lineTotal, 0);
  const tierSavings = lines.reduce((s, l) => s + l.tierSavings, 0);
  const valid = opts.coupon && validateCoupon(opts.coupon, subtotal).ok ? opts.coupon : undefined;
  const discount = couponDiscount(valid, subtotal);
  const net = subtotal - discount;
  const shipping = shippingCost(opts.shippingMethod ?? 'standard', net, valid);
  const vat = Math.round((net + shipping) * VAT_RATE);
  return { subtotal, tierSavings, couponDiscount: discount, shipping, vat, total: net + shipping + vat };
}

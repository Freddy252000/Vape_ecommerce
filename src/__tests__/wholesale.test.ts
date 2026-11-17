import { describe, expect, it } from 'vitest';
import { computeTotals, marginPercent, priceLines, shippingCost, tierFor, tierUnitPrice, validateCoupon, nextTier } from '@/services/pricing';
import { brands, categories, products } from '@/data/catalog';
import { findCoupon } from '@/data/coupons';
import { seedOrders } from '@/data/orders';
import { queryProducts } from '@/services/repositories/productRepository';
import { checkoutSchema, luhn, validPostcode } from '@/features/checkout/schemas';
import { buildOrder } from '@/features/checkout/placeOrder';

const byId = (id: string) => products.find((p) => p.id === id);

describe('catalogue', () => {
  it('contains only vape products, all linked and well-formed', () => {
    expect(products).toHaveLength(40);
    expect(categories.map((c) => c.slug)).toEqual(['ready-to-vape', 'prefilled-pods', 'pod-kits', 'nic-salts', 'shortfills', 'coils']);
    for (const p of products) {
      expect(categories.some((c) => c.slug === p.categorySlug)).toBe(true);
      expect(brands.some((b) => b.id === p.brandId)).toBe(true);
      expect(Number.isInteger(p.price) && Number.isInteger(p.rrp)).toBe(true);
      expect(p.rrp).toBeGreaterThan(p.price);
      expect(p.description.length).toBeGreaterThan(60);
      expect(p.barcode).toMatch(/^\d{13}$/);
    }
    expect(new Set(products.map((p) => p.id)).size).toBe(40);
  });
  it('respects UK TPD limits and the single-use ban', () => {
    for (const p of products.filter((x) => x.categorySlug === 'nic-salts')) expect(Number(p.nicotine.match(/\d+/)![0])).toBeLessThanOrEqual(20);
    expect(products.some((p) => /disposable/i.test(p.name))).toBe(false);
    expect(products.filter((p) => p.categorySlug === 'shortfills').every((p) => p.nicType === 'none')).toBe(true);
  });
});

describe('tier pricing', () => {
  it('applies quantity breaks per line', () => {
    expect(tierFor(9).off).toBe(0);
    expect(tierFor(10).off).toBe(5);
    expect(tierFor(50).off).toBe(10);
    expect(tierFor(250).off).toBe(15);
    expect(tierUnitPrice(425, 10)).toBe(404);
    expect(tierUnitPrice(425, 100)).toBe(361);
    expect(nextTier(12)?.min).toBe(50);
    expect(nextTier(150)).toBeUndefined();
  });
  it('computes VAT, delivery and totals in pence', () => {
    const lines = priceLines([{ productId: 'v001', quantity: 10 }], byId); // 10 × £4.04
    const t = computeTotals(lines);
    expect(t.subtotal).toBe(4040);
    expect(t.tierSavings).toBe(210);
    expect(t.shipping).toBe(695);
    expect(t.vat).toBe(Math.round((4040 + 695) * 0.2));
    expect(t.total).toBe(4040 + 695 + t.vat);
    expect(shippingCost('standard', 15000)).toBe(0);
    expect(shippingCost('standard', 14999)).toBe(695);
    expect(shippingCost('nextday', 90000)).toBe(1295);
  });
  it('validates trade codes', () => {
    expect(validateCoupon(findCoupon('first25'), 24999).ok).toBe(false);
    expect(validateCoupon(findCoupon('FIRST25'), 25000).ok).toBe(true);
    expect(validateCoupon(findCoupon('SUMMER20'), 99999, new Date('2026-11-16')).ok).toBe(false);
    const lines = priceLines([{ productId: 'v001', quantity: 20 }], byId);
    expect(computeTotals(lines, { coupon: findCoupon('FREEDEL') }).shipping).toBe(0);
    expect(computeTotals(lines, { coupon: findCoupon('TRADE10') }).couponDiscount).toBe(Math.round(lines[0].lineTotal * 0.1));
  });
  it('reports retailer margin', () => {
    expect(marginPercent({ price: 425, rrp: 899 })).toBe(43);
  });
  it('seed orders total correctly', () => {
    for (const o of seedOrders) expect(o.totals.total).toBe(o.totals.subtotal - o.totals.couponDiscount + o.totals.shipping + o.totals.vat);
  });
});

describe('catalogue queries', () => {
  it('filters by category, nicotine, deals and stock', () => {
    expect(queryProducts(products, { categories: ['coils'] }).total).toBe(5);
    expect(queryProducts(products, { nic: ['salt'] }).items.every((p) => p.nicType === 'salt')).toBe(true);
    expect(queryProducts(products, { deals: true }).items.every((p) => p.wasPrice && p.wasPrice > p.price)).toBe(true);
    expect(queryProducts(products, { inStock: true }).items.every((p) => p.stock > 0)).toBe(true);
    expect(queryProducts(products, { q: 'grape' }).total).toBeGreaterThanOrEqual(2);
    expect(queryProducts(products, {}).pageCount).toBe(4);
  });
});

describe('checkout', () => {
  const base = { fullName: 'Sam Patel', company: 'Cloud Nine Ltd', email: 'sam@example.com', phone: '07700 900123', line1: '14 High Street', city: 'Leeds', postcode: 'LS1 4DY', country: 'United Kingdom' as const, shippingMethod: 'standard' as const, ageConfirm: true as const };
  it('validates UK postcodes, Eircodes and test cards', () => {
    expect(validPostcode('LS1 4DY')).toBe(true);
    expect(validPostcode('sw1a1aa')).toBe(true);
    expect(validPostcode('D02 X285')).toBe(true);
    expect(validPostcode('12345')).toBe(false);
    expect(luhn('4242 4242 4242 4242')).toBe(true);
    expect(checkoutSchema.safeParse({ ...base, paymentMethod: 'invoice' }).success).toBe(true);
    expect(checkoutSchema.safeParse({ ...base, paymentMethod: 'invoice', ageConfirm: false }).success).toBe(false);
    expect(checkoutSchema.safeParse({ ...base, paymentMethod: 'card', cardName: 'S', cardNumber: '1', cardExpiry: '01/20', cardCvc: '1' }).success).toBe(false);
  });
  it('enforces the £50 minimum and stock, and never stores card numbers', () => {
    const v = { ...base, paymentMethod: 'card' as const, cardName: 'Sam', cardNumber: '4242424242424242', cardExpiry: '12/30', cardCvc: '123' };
    expect(buildOrder(priceLines([{ productId: 'v001', quantity: 2 }], byId), v, undefined, null).ok).toBe(false);
    const ok = buildOrder(priceLines([{ productId: 'v001', quantity: 20 }], byId), v, undefined, null);
    expect(ok.ok).toBe(true);
    if (ok.ok) { expect(JSON.stringify(ok.order)).not.toContain('4242424242424242'); expect(ok.order.number).toMatch(/^VW-\d{6}-\d{4}$/); }
    expect(buildOrder(priceLines([{ productId: 'v008', quantity: 20 }], byId), v, undefined, null).ok).toBe(false); // out of stock
  });
});

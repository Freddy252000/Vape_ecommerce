import { describe, expect, it } from 'vitest';
import { computeTotals, dealPercent, grossMarginPercent, netOf, priceLines, shippingCost, validateCoupon, vatIncluded } from '@/services/pricing';
import { products } from '@/data/catalog';
import { brands, categories, departmentOf } from '@/data/taxonomy';
import { detectCardBrand, formatCardNumber, formatExpiry } from '@/utils/cards';
import type { Coupon } from '@/types';

/** Test promo codes (the shop itself ships with none). */
const TEST_COUPONS: Coupon[] = [
  { code: 'WELCOME10', type: 'percent', value: 10, minSubtotal: 0, description: '10% off', expiresAt: '2099-12-31T23:59:59Z' },
  { code: 'SAVE5', type: 'fixed', value: 500, minSubtotal: 3000, description: '£5 off £30', expiresAt: '2099-12-31T23:59:59Z' },
  { code: 'FREEDEL', type: 'freeship', value: 0, minSubtotal: 0, description: 'Free delivery', expiresAt: '2099-12-31T23:59:59Z' },
  { code: 'SUMMER20', type: 'percent', value: 20, minSubtotal: 0, description: 'Expired', expiresAt: '2026-08-31T23:59:59Z' },
];
const findCoupon = (code: string) => TEST_COUPONS.find((c) => c.code === code.trim().toUpperCase());
import { queryProducts } from '@/services/repositories/productRepository';
import { ageOn, checkoutSchema, luhn, orderRequestSchema, registerSchema, validPostcode } from '@/features/checkout/schemas';
import { couponInputSchema, productInputSchema } from '@/features/admin/schemas';

const byId = (id: string) => products.find((p) => p.id === id);

describe('catalogue', () => {
  it('contains vapes and sweets, all linked and well-formed', () => {
    expect(products).toHaveLength(68);
    expect(categories.map((c) => c.slug)).toEqual(['ready-to-vape', 'prefilled-pods', 'pod-kits', 'nic-salts', 'shortfills', 'coils', 'drinks', 'chocolates', 'sweets', 'crisps']);
    expect(products.filter((p) => departmentOf(p.categorySlug) === 'vapes')).toHaveLength(40);
    for (const p of products) {
      expect(categories.some((c) => c.slug === p.categorySlug)).toBe(true);
      expect(brands.some((b) => b.id === p.brandId)).toBe(true);
      expect(Number.isInteger(p.price) && Number.isInteger(p.cost)).toBe(true);
      expect(p.price / 1.2).toBeGreaterThan(p.cost!); // never sold below cost
      if (p.wasPrice) expect(p.wasPrice).toBeGreaterThan(p.price);
      expect(p.description.length).toBeGreaterThan(60);
      expect(p.barcode).toMatch(/^\d{13}$/);
    }
    expect(new Set(products.map((p) => p.id)).size).toBe(68);
    expect(new Set(products.map((p) => p.sku)).size).toBe(68);
    // Vape IDs are unchanged (v001…v040); sweets use their own s-prefix so they never clash with admin-created v-IDs.
    expect(products.filter((p) => departmentOf(p.categorySlug) === 'vapes').every((p) => /^v0[0-4]\d$/.test(p.id))).toBe(true);
    expect(products.filter((p) => departmentOf(p.categorySlug) === 'sweets').every((p) => /^s\d{3}$/.test(p.id))).toBe(true);
  });
  it('keeps sweets nicotine-free, with allergen information and their brands', () => {
    const sweets = products.filter((p) => departmentOf(p.categorySlug) === 'sweets');
    expect(sweets).toHaveLength(28);
    // Products added later keep a fixed id, so earlier ids never shift (existing databases rely on them).
    expect(byId('s001')?.name).toBe('Fizz Lab Blue Raspberry Soda 330ml');
    expect(byId('s008')?.name).toBe('Cocoa Bloom Milk Caramel Bar 45g');
    expect(byId('s027')?.name).toBe('Crunchtown Cheese & Chive 165g');
    expect(byId('s028')).toMatchObject({ name: 'US Fanta Berry 355ml', price: 115, categorySlug: 'drinks', model: { image: '/products/us-fanta-berry.jpg' } });
    for (const p of sweets) {
      expect(p.nicType).toBe('none');
      expect(p.specs.Allergens).toBeTruthy();
      expect(brands.find((b) => b.id === p.brandId)?.department).toBe('sweets');
    }
    expect(queryProducts(products, { department: 'sweets' }).total).toBe(28);
    expect(queryProducts(products, { department: 'vapes', categories: ['chocolates'] }).total).toBe(0);
  });
  it('respects UK TPD limits and the single-use ban', () => {
    for (const p of products.filter((x) => x.categorySlug === 'nic-salts')) expect(Number(p.nicotine.match(/\d+/)![0])).toBeLessThanOrEqual(20);
    expect(products.some((p) => /disposable/i.test(p.name))).toBe(false);
    expect(products.filter((p) => p.categorySlug === 'shortfills').every((p) => p.nicType === 'none')).toBe(true);
  });
  it('filters by category, nicotine, deals and stock', () => {
    expect(queryProducts(products, { categories: ['coils'] }).total).toBe(5);
    expect(queryProducts(products, { nic: ['salt'] }).items.every((p) => p.nicType === 'salt')).toBe(true);
    expect(queryProducts(products, { deals: true }).items.every((p) => dealPercent(p) > 0)).toBe(true);
    expect(queryProducts(products, { inStock: true }).items.every((p) => p.stock > 0)).toBe(true);
    expect(queryProducts(products, { q: 'grape' }).total).toBeGreaterThanOrEqual(2);
  });
});

describe('retail pricing (VAT inclusive)', () => {
  it('prices lines at the shelf price', () => {
    const [l] = priceLines([{ productId: 'v001', quantity: 3 }], byId);
    expect(l.unitPrice).toBe(899);
    expect(l.lineTotal).toBe(2697);
  });
  it('extracts the VAT included in a price', () => {
    expect(vatIncluded(1200)).toBe(200);
    expect(netOf(1200)).toBe(1000);
    expect(vatIncluded(899) + netOf(899)).toBe(899);
  });
  it('charges delivery below £25 and makes standard free above', () => {
    expect(shippingCost('standard', 2499)).toBe(349);
    expect(shippingCost('standard', 2500)).toBe(0);
    expect(shippingCost('nextday', 9000)).toBe(599);
    const t = computeTotals(priceLines([{ productId: 'v001', quantity: 1 }], byId));
    expect(t).toEqual({ subtotal: 899, couponDiscount: 0, shipping: 349, vat: vatIncluded(1248), total: 1248 });
  });
  it('validates promo codes with minimums and expiry', () => {
    expect(validateCoupon(findCoupon('save5'), 2999).ok).toBe(false);
    expect(validateCoupon(findCoupon('SAVE5'), 3000).ok).toBe(true);
    expect(validateCoupon(findCoupon('SUMMER20'), 99999, new Date('2026-11-16')).ok).toBe(false);
    expect(validateCoupon({ ...findCoupon('WELCOME10')!, active: false }, 5000).ok).toBe(false);
    const lines = priceLines([{ productId: 'v001', quantity: 2 }], byId);
    expect(computeTotals(lines, { coupon: findCoupon('FREEDEL') }).shipping).toBe(0);
    expect(computeTotals(lines, { coupon: findCoupon('WELCOME10') }).couponDiscount).toBe(Math.round(1798 * 0.1));
    // A discount can drop the basket back under the free-delivery threshold.
    // 3 × £8.99 = £26.97, minus 10% = £24.27, so delivery is charged again.
    expect(computeTotals(priceLines([{ productId: 'v001', quantity: 3 }], byId)).shipping).toBe(0);
    expect(computeTotals(priceLines([{ productId: 'v001', quantity: 3 }], byId), { coupon: findCoupon('WELCOME10') }).shipping).toBe(349);
  });
  it('reports gross margin for admins', () => {
    expect(grossMarginPercent({ price: 1200, cost: 500 })).toBe(50);
    expect(grossMarginPercent({ price: 1200 })).toBe(0);
  });
});

describe('validation', () => {
  const base = { fullName: 'Sam Patel', email: 'sam@example.com', phone: '07700 900123', line1: '14 High Street', city: 'Leeds', postcode: 'LS1 4DY', country: 'United Kingdom' as const, shippingMethod: 'standard' as const, ageConfirm: true as const };
  it('detects and formats card numbers', () => {
    expect(detectCardBrand('4242 4242')).toBe('visa');
    expect(detectCardBrand('5555 5555')).toBe('mastercard');
    expect(detectCardBrand('2221 0000')).toBe('mastercard');
    expect(detectCardBrand('3782 822463')).toBe('amex');
    expect(detectCardBrand('6011 1111')).toBe('discover');
    expect(detectCardBrand('3056 9309')).toBe('diners');
    expect(detectCardBrand('6200 0000')).toBe('unionpay');
    expect(detectCardBrand('6759 6498')).toBe('maestro');
    expect(detectCardBrand('')).toBeNull();
    expect(formatCardNumber('4242424242424242999')).toBe('4242 4242 4242 4242 999');
    expect(formatCardNumber('378282246310005')).toBe('3782 822463 10005');
    expect(formatExpiry('12')).toBe('12 / ');
    expect(formatExpiry('1225')).toBe('12 / 25');
    expect(formatExpiry('4')).toBe('04 / ');
    expect(formatExpiry('12 /', '12 / ')).toBe('1');
  });
  it('validates postcodes, Eircodes and test cards', () => {
    expect(validPostcode('LS1 4DY')).toBe(true);
    expect(validPostcode('sw1a1aa')).toBe(true);
    expect(validPostcode('D02 X285')).toBe(true);
    expect(validPostcode('12345')).toBe(false);
    expect(luhn('4242 4242 4242 4242')).toBe(true);
    expect(checkoutSchema.safeParse({ ...base, paymentMethod: 'paypal' }).success).toBe(true);
    expect(checkoutSchema.safeParse({ ...base, paymentMethod: 'applepay' }).success).toBe(true);
    expect(checkoutSchema.safeParse({ ...base, paymentMethod: 'card', cardName: 'Sam', cardNumber: '4242 4242 4242 4242', cardExpiry: '12 / 30', cardCvc: '123' }).success).toBe(true);
    // Amex needs a 4-digit security code
    expect(checkoutSchema.safeParse({ ...base, paymentMethod: 'card', cardName: 'Sam', cardNumber: '3782 822463 10005', cardExpiry: '12/30', cardCvc: '123' }).success).toBe(false);
    expect(checkoutSchema.safeParse({ ...base, paymentMethod: 'card', cardName: 'Sam', cardNumber: '3782 822463 10005', cardExpiry: '12/30', cardCvc: '1234' }).success).toBe(true);
    expect(checkoutSchema.safeParse({ ...base, paymentMethod: 'paypal', ageConfirm: false }).success).toBe(false);
    expect(checkoutSchema.safeParse({ ...base, paymentMethod: 'card', cardName: 'S', cardNumber: '1', cardExpiry: '01/20', cardCvc: '1' }).success).toBe(false);
  });
  it('limits order requests and never accepts a card number', () => {
    const ok = { ...base, paymentMethod: 'card' as const, items: [{ productId: 'v001', quantity: 2 }], cardLast4: '4242' };
    expect(orderRequestSchema.safeParse(ok).success).toBe(true);
    expect(orderRequestSchema.safeParse({ ...ok, items: [{ productId: 'v001', quantity: 11 }] }).success).toBe(false);
    expect(orderRequestSchema.safeParse({ ...ok, items: [] }).success).toBe(false);
    expect(orderRequestSchema.safeParse({ ...ok, cardLast4: '4242424242424242' }).success).toBe(false);
  });
  it('requires account holders to be 18+', () => {
    const now = new Date();
    const iso = (y: number) => `${now.getUTCFullYear() - y}-${String(now.getUTCMonth() + 1).padStart(2, '0')}-${String(now.getUTCDate()).padStart(2, '0')}`;
    expect(ageOn(iso(18))).toBe(18);
    const reg = { name: 'Sam', email: 'a@b.co', phone: '07700 900123', password: 'abc12345', confirm: 'abc12345', terms: true as const };
    expect(registerSchema.safeParse({ ...reg, dateOfBirth: iso(18) }).success).toBe(true);
    expect(registerSchema.safeParse({ ...reg, dateOfBirth: iso(17) }).success).toBe(false);
  });
  it('validates admin product and coupon input', () => {
    const p = products[0];
    const input = { name: p.name, brandId: p.brandId, categorySlug: p.categorySlug, nicType: p.nicType, nicotine: p.nicotine, meta: p.meta, packSize: 1, description: p.description, highlights: p.highlights, specs: p.specs, price: 899, wasPrice: null, cost: 425, stock: 5, sku: 'X-1', barcode: p.barcode, model: p.model, tags: [], active: true };
    expect(productInputSchema.safeParse(input).success).toBe(true);
    expect(productInputSchema.safeParse({ ...input, wasPrice: 800 }).success).toBe(false);
    expect(productInputSchema.safeParse({ ...input, barcode: '123' }).success).toBe(false);
    const c = { code: 'spring15', type: 'percent', value: 15, minSubtotal: 0, description: '15% off', expiresAt: '2027-01-01', active: true };
    expect(couponInputSchema.parse(c).code).toBe('SPRING15');
    expect(couponInputSchema.safeParse({ ...c, value: 95 }).success).toBe(false);
  });
});

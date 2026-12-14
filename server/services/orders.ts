import { randomBytes, randomInt } from 'node:crypto';
import { PAYMENT_LABELS, SHIPPING_LABELS } from '../../src/constants/pricing';
import { getBrand } from '../../src/data/taxonomy';
import { computeTotals, priceLines, validateCoupon } from '../../src/services/pricing';
import { addBusinessDays } from '../../src/utils/format';
import type { OrderRequest } from '../../src/features/checkout/schemas';
import type { Order, OrderStatus, PaymentStatus, Product } from '../../src/types';
import { toCoupon, toOrder, toProduct, type DB } from '../db';
import { HttpError, notFound } from '../http';
import type { AuthUser } from '../auth';

const CARD_NAMES: Record<NonNullable<OrderRequest['cardBrand']>, string> = {
  visa: 'Visa', mastercard: 'Mastercard', maestro: 'Maestro', amex: 'Amex', discover: 'Discover', diners: 'Diners Club', unionpay: 'UnionPay', jcb: 'JCB',
};

export const newId = (prefix: string) => `${prefix}-${Date.now().toString(36)}${randomBytes(4).toString('hex')}`;

export function orderNumber(db: DB, date = new Date()): string {
  const ymd = date.toISOString().slice(2, 10).replace(/-/g, '');
  const exists = db.prepare('SELECT 1 FROM orders WHERE number = ?');
  for (;;) {
    const n = `VS-${ymd}-${randomInt(1000, 10000)}`;
    if (!exists.get(n)) return n;
  }
}

/**
 * Places an order atomically: prices are recalculated from the database (never trusted from the
 * browser), stock is checked and decremented, the coupon is re-validated and its use counted.
 */
export function placeOrder(db: DB, input: OrderRequest, user: AuthUser | undefined, now = new Date()): Order {
  const tx = db.transaction(() => {
    const ids = [...new Set(input.items.map((i) => i.productId))];
    if (ids.length !== input.items.length) throw new HttpError(400, 'Each product can only appear once in an order.');
    const rows = db.prepare(`SELECT * FROM products WHERE id IN (${ids.map(() => '?').join(',')}) AND active = 1`).all(...ids);
    const byId = new Map(rows.map((r) => { const p = toProduct(r as Record<string, unknown>, true); return [p.id, p] as const; }));
    const missing = ids.find((id) => !byId.has(id));
    if (missing) throw new HttpError(409, 'A product in your basket is no longer available. Remove it to continue.', { items: missing });

    const lines = priceLines(input.items, (id) => byId.get(id));
    const short = lines.find((l) => l.quantity > l.product.stock);
    if (short) throw new HttpError(409, short.product.stock === 0 ? `${short.product.name} just sold out. Remove it to continue.` : `Only ${short.product.stock} of ${short.product.name} left. Lower the quantity to continue.`, { items: short.product.id });

    let coupon;
    if (input.couponCode) {
      const c = db.prepare('SELECT * FROM coupons WHERE code = ? COLLATE NOCASE').get(input.couponCode.trim());
      const check = validateCoupon(c ? toCoupon(c as Record<string, unknown>) : undefined, lines.reduce((s, l) => s + l.lineTotal, 0), now);
      if (!check.ok) throw new HttpError(400, check.reason, { couponCode: check.reason });
      coupon = check.coupon;
    }
    const totals = computeTotals(lines, { coupon, shippingMethod: input.shippingMethod, now });

    const id = newId('o');
    const number = orderNumber(db, now);
    const accessKey = randomBytes(16).toString('hex');
    const paid = true; // every method is simulated and approves instantly
    const address = { fullName: input.fullName, phone: input.phone, line1: input.line1, city: input.city, county: input.county ?? '', postcode: input.postcode.toUpperCase(), country: input.country };

    db.prepare(`INSERT INTO orders (id, number, user_id, email, customer_name, phone, created_at, subtotal, coupon_discount, shipping, vat, total, coupon_code,
      shipping_method, payment_method, payment_label, payment_status, status, address, estimated_delivery, access_key)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'processing', ?, ?, ?)`).run(
      id, number, user?.id ?? null, input.email.toLowerCase(), input.fullName, input.phone, now.toISOString(),
      totals.subtotal, totals.couponDiscount, totals.shipping, totals.vat, totals.total, coupon?.code ?? null,
      input.shippingMethod, input.paymentMethod,
      input.paymentMethod === 'card' ? `${input.cardBrand ? CARD_NAMES[input.cardBrand] : 'Card'} ending ${input.cardLast4 ?? '••••'} (simulated)` : PAYMENT_LABELS[input.paymentMethod],
      paid ? 'paid' : 'awaiting', JSON.stringify(address), addBusinessDays(now, SHIPPING_LABELS[input.shippingMethod].days).toISOString(), accessKey,
    );
    const item = db.prepare('INSERT INTO order_items (order_id, product_id, name, meta, brand, model, unit_price, base_price, unit_cost, quantity) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)');
    const take = db.prepare('UPDATE products SET stock = stock - ?, sold = sold + ? WHERE id = ? AND stock >= ?');
    for (const l of lines) {
      const p: Product = l.product;
      item.run(id, p.id, p.name, p.meta, getBrand(p.brandId)?.name ?? '', JSON.stringify(p.model), l.unitPrice, p.wasPrice ?? p.price, p.cost ?? 0, l.quantity);
      if (take.run(l.quantity, l.quantity, p.id, l.quantity).changes !== 1) throw new HttpError(409, `${p.name} just sold out.`);
    }
    if (coupon) db.prepare('UPDATE coupons SET uses = uses + 1 WHERE code = ?').run(coupon.code);
    db.prepare('INSERT INTO order_events (order_id, status, at, note) VALUES (?, ?, ?, ?)').run(id, 'processing', now.toISOString(), 'Order placed');

    if (user && input.saveAddress) {
      const has = db.prepare('SELECT COUNT(*) n FROM addresses WHERE user_id = ?').get(user.id) as { n: number };
      db.prepare('INSERT INTO addresses (id, user_id, label, full_name, phone, line1, city, county, postcode, country, is_default) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)')
        .run(newId('a'), user.id, 'Home', address.fullName, address.phone, address.line1, address.city, address.county, address.postcode, address.country, has.n === 0 ? 1 : 0);
    }
    return { ...getOrder(db, id)!, accessKey };
  });
  return tx();
}

export const getOrder = (db: DB, id: string, admin = false) => {
  const r = db.prepare('SELECT * FROM orders WHERE id = ?').get(id);
  return r ? toOrder(db, r as Record<string, unknown>, { admin }) : undefined;
};

const NEXT: Record<OrderStatus, OrderStatus[]> = {
  processing: ['dispatched', 'cancelled'],
  dispatched: ['out_for_delivery', 'delivered'],
  out_for_delivery: ['delivered'],
  delivered: [],
  cancelled: [],
};
export const allowedNext = (s: OrderStatus) => NEXT[s];

/** Moves an order along its lifecycle. Cancelling restores stock and refunds a paid order. */
export function updateOrder(db: DB, id: string, patch: { status?: OrderStatus; paymentStatus?: PaymentStatus; note?: string }, by: string, now = new Date()) {
  return db.transaction(() => {
    const o = getOrder(db, id, true);
    if (!o) throw notFound('Order not found.');
    const at = now.toISOString();
    const event = db.prepare('INSERT INTO order_events (order_id, status, at, note, by) VALUES (?, ?, ?, ?, ?)');
    if (patch.status && patch.status !== o.status) {
      if (!NEXT[o.status].includes(patch.status)) throw new HttpError(409, `An order that is ${o.status.replace(/_/g, ' ')} can’t be moved to ${patch.status.replace(/_/g, ' ')}.`);
      db.prepare('UPDATE orders SET status = ? WHERE id = ?').run(patch.status, id);
      if (patch.status === 'cancelled') {
        const give = db.prepare('UPDATE products SET stock = stock + ?, sold = MAX(0, sold - ?) WHERE id = ?');
        for (const l of o.lines) give.run(l.quantity, l.quantity, l.productId);
        if (o.paymentStatus === 'paid' && !patch.paymentStatus) {
          db.prepare("UPDATE orders SET payment_status = 'refunded' WHERE id = ?").run(id);
          event.run(id, 'payment', at, 'Payment refunded', by);
        }
      }
      if (patch.status === 'delivered') db.prepare('UPDATE orders SET estimated_delivery = ? WHERE id = ?').run(at, id);
      event.run(id, patch.status, at, null, by);
    }
    if (patch.paymentStatus && patch.paymentStatus !== o.paymentStatus) {
      db.prepare('UPDATE orders SET payment_status = ? WHERE id = ?').run(patch.paymentStatus, id);
      event.run(id, 'payment', at, `Payment marked ${patch.paymentStatus}`, by);
    }
    if (patch.note) event.run(id, 'note', at, patch.note, by);
    return getOrder(db, id, true)!;
  })();
}

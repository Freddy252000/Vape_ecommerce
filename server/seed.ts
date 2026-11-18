import bcrypt from 'bcryptjs';
import { randomBytes } from 'node:crypto';
import { products } from '../src/data/catalog';
import { coupons } from '../src/data/coupons';
import { getBrand } from '../src/data/taxonomy';
import { ADMIN_EMAIL, ADMIN_PASSWORD, DEMO_EMAIL, DEMO_PASSWORD } from '../src/data/customers';
import { PAYMENT_LABELS, SHIPPING_LABELS } from '../src/constants/pricing';
import { computeTotals, priceLines } from '../src/services/pricing';
import { addBusinessDays } from '../src/utils/format';
import type { OrderStatus, PaymentMethod, ShippingMethod } from '../src/types';
import { PRODUCT_COLS, productColumns, type DB } from './db';

/** Small deterministic PRNG so every fresh database gets the same demo history. */
function rng(seed: number) {
  return () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

const FIRST = ['Olivia', 'Jack', 'Amelia', 'Harry', 'Isla', 'Noah', 'Ava', 'Leo', 'Mia', 'Oscar', 'Freya', 'Arthur', 'Grace', 'Charlie', 'Sofia', 'Theo', 'Ella', 'Jacob', 'Aisha', 'Ravi', 'Niamh', 'Cian', 'Zara', 'Ethan'];
const LAST = ['Smith', 'Jones', 'Taylor', 'Brown', 'Williams', 'Wilson', 'Evans', 'Khan', 'Patel', 'Murphy', 'Walsh', 'Hughes', 'Roberts', 'Begum', 'Kelly', 'Davies'];
const PLACES: [string, string, string][] = [['Leeds', 'West Yorkshire', 'LS6 2AB'], ['Manchester', 'Greater Manchester', 'M14 5RG'], ['Bristol', '', 'BS3 4QT'], ['Glasgow', '', 'G12 8QQ'], ['Cardiff', '', 'CF24 3AA'], ['Norwich', 'Norfolk', 'NR2 3DD'], ['Birmingham', 'West Midlands', 'B29 6BD'], ['Dublin', 'Co. Dublin', 'D02 X285'], ['Brighton', 'East Sussex', 'BN2 1TW'], ['Newcastle', 'Tyne and Wear', 'NE1 7RU']];
const REVIEWERS = ['Priya K.', 'Dan M.', 'Aisha R.', 'Tom H.', 'Lewis B.', 'Sophie W.', 'Marek Z.', 'Chloe P.', 'Ollie S.', 'Hannah G.'];
const REVIEW_TPL = [
  { r: 5, t: 'My new favourite', b: 'Flavour is spot on from the first puff to the last. Arrived the next day, well packed.' },
  { r: 5, t: 'Really consistent', b: 'Never had a leak or a burnt taste. I’ve reordered this a few times now.' },
  { r: 4, t: 'Great, quick delivery', b: 'Tastes great and the courier checked my ID on the door as promised. Would buy again.' },
  { r: 4, t: 'Good value', b: 'Lasts longer than I expected for the price. The offer price made it even better.' },
  { r: 5, t: 'Best I’ve tried', b: 'Smooth and full of flavour. Helped me stay off cigarettes.' },
  { r: 3, t: 'Decent but not for me', b: 'Nothing wrong with it, just a bit sweeter than I like. My partner loves it though.' },
];

export async function seed(db: DB, opts: { now?: Date; orders?: number } = {}) {
  const has = db.prepare('SELECT COUNT(*) n FROM products').get() as { n: number };
  if (has.n > 0) return false;
  const now = opts.now ?? new Date();
  const rand = rng(20261118);
  const pick = <T>(a: readonly T[]) => a[Math.floor(rand() * a.length)];
  const iso = (d: Date) => d.toISOString();

  // Hash outside the transaction (bcrypt is async).
  const [adminHash, demoHash, guestHash] = await Promise.all([bcrypt.hash(ADMIN_PASSWORD, 10), bcrypt.hash(DEMO_PASSWORD, 10), bcrypt.hash(randomBytes(16).toString('hex'), 10)]);

  db.transaction(() => {
    const insP = db.prepare(`INSERT INTO products (${PRODUCT_COLS.join(',')}) VALUES (${PRODUCT_COLS.map((c) => `@${c}`).join(',')})`);
    for (const p of products) insP.run(productColumns(p));

    const insC = db.prepare('INSERT INTO coupons (code, type, value, min_subtotal, description, expires_at, active) VALUES (?, ?, ?, ?, ?, ?, 1)');
    for (const c of coupons) insC.run(c.code, c.type, c.value, c.minSubtotal, c.description, c.expiresAt);

    const insU = db.prepare('INSERT INTO users (id, role, name, email, phone, date_of_birth, marketing, password_hash, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)');
    const insA = db.prepare('INSERT INTO addresses (id, user_id, label, full_name, phone, line1, city, county, postcode, country, is_default) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)');
    insU.run('u-admin', 'admin', 'Store Admin', ADMIN_EMAIL, '0113 496 0000', null, 0, adminHash, '2025-01-06T09:00:00Z');
    insU.run('u-demo', 'customer', 'Sam Patel', DEMO_EMAIL, '07700 900123', '1992-04-17', 1, demoHash, '2025-02-03T10:00:00Z');
    insA.run('a-demo-1', 'u-demo', 'Home', 'Sam Patel', '07700 900123', '14 Cardigan Road', 'Leeds', 'West Yorkshire', 'LS6 1LF', 'United Kingdom', 1);
    insA.run('a-demo-2', 'u-demo', 'Work', 'Sam Patel', '07700 900123', '2 Wellington Place', 'Leeds', 'West Yorkshire', 'LS1 4AP', 'United Kingdom', 0);

    // Registered customers with their own address.
    const customers: { id: string; name: string; email: string; phone: string; city: [string, string, string] }[] = [
      { id: 'u-demo', name: 'Sam Patel', email: DEMO_EMAIL, phone: '07700 900123', city: ['Leeds', 'West Yorkshire', 'LS6 1LF'] },
    ];
    for (let i = 0; i < 36; i++) {
      const name = `${pick(FIRST)} ${pick(LAST)}`;
      const id = `u-seed-${i + 1}`;
      const email = `${name.toLowerCase().replace(/\s+/g, '.')}${i + 1}@example.com`;
      const phone = `07700 9${String(10000 + i * 137).slice(0, 5)}`;
      const city = pick(PLACES);
      const joined = new Date(now.getTime() - Math.floor(rand() * 200 + 2) * 86_400_000);
      insU.run(id, 'customer', name, email, phone, `19${70 + Math.floor(rand() * 35)}-0${1 + Math.floor(rand() * 9)}-1${Math.floor(rand() * 9)}`, rand() > 0.5 ? 1 : 0, guestHash, iso(joined));
      insA.run(`a-seed-${i + 1}`, id, 'Home', name, phone, `${10 + Math.floor(rand() * 180)} ${pick(['High Street', 'Station Road', 'Church Lane', 'Park Avenue', 'Victoria Street'])}`, city[0], city[1], city[2], city[2].startsWith('D') ? 'Ireland' : 'United Kingdom', 1);
      customers.push({ id, name, email, phone, city });
    }

    // Reviews.
    const insR = db.prepare('INSERT INTO reviews (id, product_id, user_id, author, rating, title, body, date, verified, status) VALUES (?, ?, NULL, ?, ?, ?, ?, ?, ?, ?)');
    for (const p of products) {
      const n = 3 + Math.floor(rand() * 3);
      for (let i = 0; i < n; i++) {
        const t = pick(REVIEW_TPL);
        const d = new Date(now.getTime() - Math.floor(rand() * 240 + 1) * 86_400_000);
        insR.run(`${p.id}-r${i}`, p.id, pick(REVIEWERS), p.rating >= 4.6 && t.r === 3 ? 4 : t.r, t.t, t.b, iso(d), rand() > 0.25 ? 1 : 0, 'published');
      }
    }

    // Order history: the last ~120 days, more orders recently, a weekend bump.
    const insO = db.prepare(`INSERT INTO orders (id, number, user_id, email, customer_name, phone, created_at, subtotal, coupon_discount, shipping, vat, total, coupon_code,
      shipping_method, payment_method, payment_label, payment_status, status, address, estimated_delivery, access_key)
      VALUES (@id, @number, @user_id, @email, @customer_name, @phone, @created_at, @subtotal, @coupon_discount, @shipping, @vat, @total, @coupon_code,
      @shipping_method, @payment_method, @payment_label, @payment_status, @status, @address, @estimated_delivery, @access_key)`);
    const insI = db.prepare('INSERT INTO order_items (order_id, product_id, name, meta, brand, model, unit_price, base_price, unit_cost, quantity) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)');
    const insE = db.prepare('INSERT INTO order_events (order_id, status, at, note, by) VALUES (?, ?, ?, ?, ?)');
    const byId = new Map(products.map((p) => [p.id, p]));
    const weighted = products.flatMap((p) => Array(Math.max(1, Math.round(p.sold / 3000))).fill(p.id) as string[]);
    const usedNumbers = new Set<string>();
    const total = opts.orders ?? 420;
    for (let k = 0; k < total; k++) {
      const daysAgo = Math.floor(Math.pow(rand(), 1.35) * 120);
      const created = new Date(now.getTime() - daysAgo * 86_400_000 - Math.floor(rand() * 13 + 8) * 3_600_000 - Math.floor(rand() * 60) * 60_000);
      if (created > now) continue;
      const guest = rand() < 0.3;
      const c = guest ? null : (k % 9 === 0 ? customers[0] : pick(customers));
      const name = c?.name ?? `${pick(FIRST)} ${pick(LAST)}`;
      const place = c?.city ?? pick(PLACES);
      const items = new Map<string, number>();
      const lineCount = 1 + Math.floor(Math.pow(rand(), 2) * 4);
      for (let j = 0; j < lineCount; j++) { const id = pick(weighted); items.set(id, Math.min(10, (items.get(id) ?? 0) + 1 + Math.floor(Math.pow(rand(), 3) * 4))); }
      const lines = priceLines([...items].map(([productId, quantity]) => ({ productId, quantity })), (id) => byId.get(id));
      const couponCode = rand() < 0.18 ? pick(['WELCOME10', 'SAVE5', 'FREEDEL']) : undefined;
      const coupon = couponCode ? coupons.find((x) => x.code === couponCode) : undefined;
      const shippingMethod: ShippingMethod = rand() < 0.22 ? 'nextday' : 'standard';
      const totals = computeTotals(lines, { coupon, shippingMethod, now: created });
      const payment: PaymentMethod = rand() < 0.72 ? 'card' : 'paypal';
      const ageDays = (now.getTime() - created.getTime()) / 86_400_000;
      const status: OrderStatus = rand() < 0.04 ? 'cancelled' : ageDays < 1 ? 'processing' : ageDays < 2 ? pick(['processing', 'dispatched'] as const) : ageDays < 3.5 ? pick(['dispatched', 'out_for_delivery', 'delivered'] as const) : 'delivered';
      const eta = addBusinessDays(created, SHIPPING_LABELS[shippingMethod].days);
      let number: string;
      do { number = `VS-${iso(created).slice(2, 10).replace(/-/g, '')}-${1000 + Math.floor(rand() * 9000)}`; } while (usedNumbers.has(number));
      usedNumbers.add(number);
      const id = `o-seed-${k + 1}`;
      const address = { fullName: name, phone: c?.phone ?? '07700 900999', line1: `${10 + Math.floor(rand() * 180)} ${pick(['Mill Lane', 'King Street', 'Queens Road', 'The Crescent'])}`, city: place[0], county: place[1], postcode: place[2], country: place[2].startsWith('D') ? 'Ireland' : 'United Kingdom' };
      insO.run({
        id, number, user_id: c?.id ?? null, email: c?.email ?? `${name.toLowerCase().replace(/\s+/g, '.')}@example.net`, customer_name: name, phone: address.phone,
        created_at: iso(created), subtotal: totals.subtotal, coupon_discount: totals.couponDiscount, shipping: totals.shipping, vat: totals.vat, total: totals.total,
        coupon_code: totals.couponDiscount > 0 || coupon?.type === 'freeship' ? couponCode ?? null : null, shipping_method: shippingMethod, payment_method: payment,
        payment_label: payment === 'card' ? `Card ending ${4000 + Math.floor(rand() * 5999)} (simulated)` : PAYMENT_LABELS.paypal,
        payment_status: status === 'cancelled' ? 'refunded' : 'paid', status, address: JSON.stringify(address),
        estimated_delivery: iso(status === 'delivered' && eta > now ? now : eta), access_key: randomBytes(8).toString('hex'),
      });
      for (const l of lines) insI.run(id, l.product.id, l.product.name, l.product.meta, getBrand(l.product.brandId)?.name ?? '', JSON.stringify(l.product.model), l.unitPrice, l.product.wasPrice ?? l.product.price, l.product.cost ?? 0, l.quantity);
      insE.run(id, 'processing', iso(created), 'Order placed', null);
      const step = (s: OrderStatus, h: number) => insE.run(id, s, iso(new Date(Math.min(now.getTime(), created.getTime() + h * 3_600_000))), null, 'system');
      if (status === 'cancelled') step('cancelled', 2);
      if (['dispatched', 'out_for_delivery', 'delivered'].includes(status)) step('dispatched', 20);
      if (['out_for_delivery', 'delivered'].includes(status)) step('out_for_delivery', shippingMethod === 'nextday' ? 26 : 50);
      if (status === 'delivered') step('delivered', shippingMethod === 'nextday' ? 30 : 56);
    }
    db.prepare('UPDATE coupons SET uses = (SELECT COUNT(*) FROM orders WHERE orders.coupon_code = coupons.code)').run();
  })();
  return true;
}

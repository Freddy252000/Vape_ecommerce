import { Router } from 'express';
import { LOW_STOCK_THRESHOLD, VAT_RATE } from '../../src/constants/pricing';
import { categories, getCategory, brands } from '../../src/data/taxonomy';
import { adminProfileSchema, couponInputSchema, customerUpdateSchema, orderUpdateSchema, productInputSchema, reviewModerationSchema, settingsInputSchema, stockAdjustSchema, userCreateSchema } from '../../src/features/admin/schemas';
import { getSettings, saveSettings } from '../settings';
import type { Product } from '../../src/types';
import { hashPassword, requireAdmin } from '../auth';
import { PRODUCT_COLS, productColumns, toCoupon, toCustomer, toOrder, toProduct, toReview, type DB } from '../db';
import { ah, HttpError, intParam, notFound, parse, strParam } from '../http';
import { allowedNext, getOrder, newId, updateOrder } from '../services/orders';

type Row = Record<string, unknown>;
const DAY = 86_400_000;
const like = (q: string) => `%${q.replace(/[%_\\]/g, (c) => `\\${c}`)}%`;
const slugify = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
const csvCell = (v: unknown) => { const s = String(v ?? ''); return /^[=+\-@\t\r]/.test(s) ? `"'${s.replace(/"/g, '""')}"` : /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };

export function adminRoutes(db: DB) {
  const r = Router();
  r.use(requireAdmin);

  /* ------------------------------------------------------------ store settings */
  r.get('/settings', (_req, res) => { res.json({ settings: getSettings(db) }); });
  r.put('/settings', (req, res) => { res.json({ settings: saveSettings(db, parse(settingsInputSchema, req.body)) }); });

  /* ------------------------------------------------------------ dashboard */
  r.get('/stats', (req, res) => {
    const days = intParam(req.query.days, 30, 7, 365);
    const now = Date.now();
    const end = new Date(now).toISOString();
    const start = new Date(now - days * DAY).toISOString();
    const prevStart = new Date(now - 2 * days * DAY).toISOString();

    const kpi = (from: string, to: string) => {
      const o = db.prepare(`SELECT COUNT(*) orders, COALESCE(SUM(total),0) revenue, COALESCE(SUM(vat),0) vat FROM orders WHERE status != 'cancelled' AND created_at >= ? AND created_at < ?`).get(from, to) as { orders: number; revenue: number; vat: number };
      const i = db.prepare(`SELECT COALESCE(SUM(i.quantity),0) units, COALESCE(SUM(i.unit_cost * i.quantity),0) cost FROM order_items i JOIN orders o ON o.id = i.order_id WHERE o.status != 'cancelled' AND o.created_at >= ? AND o.created_at < ?`).get(from, to) as { units: number; cost: number };
      const c = db.prepare(`SELECT COUNT(*) n FROM users WHERE role = 'customer' AND created_at >= ? AND created_at < ?`).get(from, to) as { n: number };
      const net = o.revenue - o.vat;
      return { revenue: o.revenue, orders: o.orders, aov: o.orders ? Math.round(o.revenue / o.orders) : 0, units: i.units, grossProfit: net - i.cost, netRevenue: net, newCustomers: c.n };
    };

    const dailyRows = db.prepare(`SELECT substr(created_at,1,10) day, COUNT(*) orders, SUM(total) revenue FROM orders WHERE status != 'cancelled' AND created_at >= ? GROUP BY day`).all(start) as { day: string; orders: number; revenue: number }[];
    const byDay = new Map(dailyRows.map((d) => [d.day, d]));
    const daily = Array.from({ length: days }, (_, k) => {
      const day = new Date(now - (days - 1 - k) * DAY).toISOString().slice(0, 10);
      return { date: day, orders: byDay.get(day)?.orders ?? 0, revenue: byDay.get(day)?.revenue ?? 0 };
    });

    const topProducts = db.prepare(`SELECT i.product_id id, i.name, SUM(i.quantity) units, SUM(i.unit_price * i.quantity) revenue FROM order_items i JOIN orders o ON o.id = i.order_id
      WHERE o.status != 'cancelled' AND o.created_at >= ? GROUP BY i.product_id ORDER BY revenue DESC LIMIT 8`).all(start);
    const catRows = db.prepare(`SELECT p.category_slug slug, SUM(i.unit_price * i.quantity) revenue, SUM(i.quantity) units FROM order_items i JOIN orders o ON o.id = i.order_id JOIN products p ON p.id = i.product_id
      WHERE o.status != 'cancelled' AND o.created_at >= ? GROUP BY p.category_slug`).all(start) as { slug: string; revenue: number; units: number }[];
    const byCategory = categories.map((c) => ({ slug: c.slug, name: c.short, revenue: catRows.find((x) => x.slug === c.slug)?.revenue ?? 0, units: catRows.find((x) => x.slug === c.slug)?.units ?? 0 })).sort((a, b) => b.revenue - a.revenue);
    const statusCounts = Object.fromEntries((db.prepare('SELECT status, COUNT(*) n FROM orders GROUP BY status').all() as { status: string; n: number }[]).map((s) => [s.status, s.n]));
    const lowStock = db.prepare('SELECT id, name, stock, sku FROM products WHERE active = 1 AND stock <= ? ORDER BY stock, name LIMIT 10').all(LOW_STOCK_THRESHOLD);
    const recentOrders = db.prepare('SELECT * FROM orders ORDER BY created_at DESC LIMIT 8').all().map((o) => {
      const x = toOrder(db, o as Row);
      return { id: x.id, number: x.number, customerName: x.customerName, createdAt: x.createdAt, total: x.totals.total, status: x.status, items: x.lines.reduce((n, l) => n + l.quantity, 0) };
    });

    res.json({ days, current: kpi(start, end), previous: kpi(prevStart, start), daily, topProducts, byCategory, statusCounts, lowStock, recentOrders, vatRate: VAT_RATE });
  });

  /* ------------------------------------------------------------ products */
  r.get('/products', (_req, res) => {
    const sales = new Map((db.prepare(`SELECT i.product_id id, SUM(i.quantity) units FROM order_items i JOIN orders o ON o.id = i.order_id WHERE o.status != 'cancelled' AND o.created_at >= ? GROUP BY i.product_id`)
      .all(new Date(Date.now() - 30 * DAY).toISOString()) as { id: string; units: number }[]).map((s) => [s.id, s.units]));
    const products = db.prepare('SELECT * FROM products ORDER BY category_slug, name').all().map((p) => ({ ...toProduct(p as Row, true), units30d: sales.get((p as Row).id as string) ?? 0 }));
    res.json({ products, categories, brands });
  });

  r.get('/products/:id', (req, res) => {
    const p = db.prepare('SELECT * FROM products WHERE id = ?').get(req.params.id);
    if (!p) throw notFound('Product not found.');
    const log = db.prepare('SELECT delta, reason, note, at, by FROM inventory_log WHERE product_id = ? ORDER BY id DESC LIMIT 30').all(req.params.id);
    res.json({ product: toProduct(p as Row, true), inventoryLog: log });
  });

  const productFromInput = (v: ReturnType<typeof productInputSchema.parse>, base: Partial<Product>): Product => ({
    id: base.id!, slug: slugify(v.name), createdAt: base.createdAt ?? new Date().toISOString(), rating: base.rating ?? 0, reviewCount: base.reviewCount ?? 0, sold: base.sold ?? 0,
    ...v, flavour: v.flavour || undefined, flavourNotes: v.flavourNotes || undefined, wasPrice: v.wasPrice ?? undefined,
  });
  const checkRefs = (v: { brandId: string; categorySlug: string }) => {
    if (!brands.some((b) => b.id === v.brandId)) throw new HttpError(400, 'Unknown brand.', { brandId: 'Unknown brand.' });
    if (!getCategory(v.categorySlug)) throw new HttpError(400, 'Unknown category.', { categorySlug: 'Unknown category.' });
  };
  const skuClash = (sku: string, id: string) => {
    if (db.prepare('SELECT 1 FROM products WHERE sku = ? AND id != ?').get(sku, id)) throw new HttpError(409, 'Another product already uses this SKU.', { sku: 'SKU already in use.' });
  };

  r.post('/products', (req, res) => {
    const v = parse(productInputSchema, req.body);
    checkRefs(v);
    const last = db.prepare("SELECT id FROM products WHERE id LIKE 'v%' ORDER BY CAST(substr(id,2) AS INTEGER) DESC LIMIT 1").get() as { id: string } | undefined;
    const id = `v${String((last ? Number(last.id.slice(1)) : 0) + 1).padStart(3, '0')}`;
    skuClash(v.sku, id);
    const p = productFromInput(v, { id });
    db.transaction(() => {
      db.prepare(`INSERT INTO products (${PRODUCT_COLS.join(',')}) VALUES (${PRODUCT_COLS.map((c) => `@${c}`).join(',')})`).run(productColumns(p));
      if (p.stock > 0) db.prepare('INSERT INTO inventory_log (product_id, delta, reason, note, at, by) VALUES (?, ?, ?, ?, ?, ?)').run(id, p.stock, 'delivery', 'Opening stock', new Date().toISOString(), req.user!.email);
    })();
    res.status(201).json({ product: toProduct(db.prepare('SELECT * FROM products WHERE id = ?').get(id) as Row, true) });
  });

  r.put('/products/:id', (req, res) => {
    const row = db.prepare('SELECT * FROM products WHERE id = ?').get(req.params.id) as Row | undefined;
    if (!row) throw notFound('Product not found.');
    const v = parse(productInputSchema, req.body);
    checkRefs(v);
    skuClash(v.sku, req.params.id);
    const current = toProduct(row, true);
    const next = productFromInput(v, current);
    // Stock is only changed through POST /products/:id/stock (logged, and safe against concurrent sales),
    // and sold/rating stay server-owned, so they are left out of this UPDATE.
    const set = PRODUCT_COLS.filter((c) => !['id', 'created_at', 'stock', 'sold', 'rating', 'review_count'].includes(c)).map((c) => `${c} = @${c}`).join(', ');
    db.prepare(`UPDATE products SET ${set} WHERE id = @id`).run(productColumns(next));
    res.json({ product: toProduct(db.prepare('SELECT * FROM products WHERE id = ?').get(req.params.id) as Row, true) });
  });

  r.post('/products/:id/stock', (req, res) => {
    const v = parse(stockAdjustSchema, req.body);
    const p = db.prepare('SELECT stock FROM products WHERE id = ?').get(req.params.id) as { stock: number } | undefined;
    if (!p) throw notFound('Product not found.');
    if (p.stock + v.delta < 0) throw new HttpError(400, `Stock can’t go below zero (currently ${p.stock}).`, { delta: 'Too many removed.' });
    db.transaction(() => {
      db.prepare('UPDATE products SET stock = stock + ?, updated_at = ? WHERE id = ?').run(v.delta, new Date().toISOString(), req.params.id);
      db.prepare('INSERT INTO inventory_log (product_id, delta, reason, note, at, by) VALUES (?, ?, ?, ?, ?, ?)').run(req.params.id, v.delta, v.reason, v.note ?? null, new Date().toISOString(), req.user!.email);
    })();
    res.json({ product: toProduct(db.prepare('SELECT * FROM products WHERE id = ?').get(req.params.id) as Row, true) });
  });

  r.delete('/products/:id', (req, res) => {
    const sold = db.prepare('SELECT 1 FROM order_items WHERE product_id = ? LIMIT 1').get(req.params.id);
    if (sold) throw new HttpError(409, 'This product appears on past orders, so it can’t be deleted. Hide it from the shop instead.');
    if (db.prepare('DELETE FROM products WHERE id = ?').run(req.params.id).changes === 0) throw notFound('Product not found.');
    res.json({ ok: true });
  });

  /* ------------------------------------------------------------ orders */
  const orderFilter = (q: Record<string, unknown>) => {
    const where: string[] = []; const args: unknown[] = [];
    const term = strParam(q.q);
    if (term) { where.push("(number LIKE ? ESCAPE '\\' OR email LIKE ? ESCAPE '\\' OR customer_name LIKE ? ESCAPE '\\')"); args.push(like(term), like(term), like(term)); }
    const status = strParam(q.status);
    if (status && status !== 'all') { where.push('status = ?'); args.push(status); }
    const pay = strParam(q.payment);
    if (pay && pay !== 'all') { where.push('payment_status = ?'); args.push(pay); }
    const from = strParam(q.from); if (from) { where.push('created_at >= ?'); args.push(from); }
    const to = strParam(q.to); if (to) { where.push('created_at < ?'); args.push(to); }
    return { sql: where.length ? `WHERE ${where.join(' AND ')}` : '', args };
  };

  r.get('/orders', (req, res) => {
    const { sql, args } = orderFilter(req.query);
    const pageSize = intParam(req.query.pageSize, 20, 5, 100);
    const total = (db.prepare(`SELECT COUNT(*) n FROM orders ${sql}`).get(...args) as { n: number }).n;
    const pageCount = Math.max(1, Math.ceil(total / pageSize));
    const page = intParam(req.query.page, 1, 1, pageCount);
    const rows = db.prepare(`SELECT * FROM orders ${sql} ORDER BY created_at DESC LIMIT ? OFFSET ?`).all(...args, pageSize, (page - 1) * pageSize);
    const orders = rows.map((o) => { const x = toOrder(db, o as Row); return { ...x, events: undefined, itemCount: x.lines.reduce((n, l) => n + l.quantity, 0) }; });
    res.json({ orders, total, page, pageCount });
  });

  r.get('/orders.csv', (req, res) => {
    const { sql, args } = orderFilter(req.query);
    const rows = db.prepare(`SELECT * FROM orders ${sql} ORDER BY created_at DESC LIMIT 10000`).all(...args) as Row[];
    const head = ['Order', 'Date', 'Customer', 'Email', 'Status', 'Payment', 'Items', 'Subtotal', 'Discount', 'Delivery', 'VAT', 'Total', 'Code', 'Postcode'];
    const items = db.prepare('SELECT SUM(quantity) n FROM order_items WHERE order_id = ?');
    const lines = rows.map((o) => {
      const a = JSON.parse(String(o.address)) as { postcode?: string };
      return [o.number, o.created_at, o.customer_name, o.email, o.status, o.payment_status, (items.get(o.id) as { n: number }).n,
        ...[o.subtotal, o.coupon_discount, o.shipping, o.vat, o.total].map((p) => ((p as number) / 100).toFixed(2)), o.coupon_code ?? '', a.postcode ?? ''].map(csvCell).join(',');
    });
    res.set('Content-Type', 'text/csv; charset=utf-8').set('Content-Disposition', `attachment; filename="orders-${new Date().toISOString().slice(0, 10)}.csv"`).send([head.join(','), ...lines].join('\n'));
  });

  r.get('/orders/:id', (req, res) => {
    const o = getOrder(db, req.params.id, true);
    if (!o) throw notFound('Order not found.');
    const customer = o.customerId ? db.prepare('SELECT id, name, email FROM users WHERE id = ?').get(o.customerId) : null;
    res.json({ order: o, customer, nextStatuses: allowedNext(o.status) });
  });

  r.patch('/orders/:id', (req, res) => {
    const v = parse(orderUpdateSchema, req.body);
    const o = updateOrder(db, req.params.id, v, req.user!.email);
    res.json({ order: o, nextStatuses: allowedNext(o.status) });
  });

  /* ------------------------------------------------------------ customers */
  r.get('/customers', (req, res) => {
    const term = strParam(req.query.q);
    const role = strParam(req.query.role);
    const where: string[] = []; const args: unknown[] = [];
    if (term) { where.push("(u.name LIKE ? ESCAPE '\\' OR u.email LIKE ? ESCAPE '\\')"); args.push(like(term), like(term)); }
    if (role === 'admin' || role === 'customer') { where.push('u.role = ?'); args.push(role); }
    const sql = where.length ? `WHERE ${where.join(' AND ')}` : '';
    const pageSize = 20;
    const total = (db.prepare(`SELECT COUNT(*) n FROM users u ${sql}`).get(...args) as { n: number }).n;
    const pageCount = Math.max(1, Math.ceil(total / pageSize));
    const page = intParam(req.query.page, 1, 1, pageCount);
    const sort = ({ spent: 'spent DESC', orders: 'orders DESC', recent: 'u.created_at DESC', name: 'u.name' } as Record<string, string>)[strParam(req.query.sort)] ?? 'u.created_at DESC';
    const customers = db.prepare(`SELECT u.id, u.role, u.name, u.email, u.phone, u.marketing, u.created_at createdAt,
        COUNT(o.id) orders, COALESCE(SUM(CASE WHEN o.status != 'cancelled' THEN o.total END),0) spent, MAX(o.created_at) lastOrder
      FROM users u LEFT JOIN orders o ON o.user_id = u.id ${sql} GROUP BY u.id ORDER BY ${sort} LIMIT ? OFFSET ?`).all(...args, pageSize, (page - 1) * pageSize)
      .map((c) => ({ ...(c as Row), marketing: !!(c as Row).marketing }));
    res.json({ customers, total, page, pageCount });
  });

  r.get('/customers/:id', (req, res) => {
    const u = db.prepare('SELECT * FROM users WHERE id = ?').get(req.params.id) as Row | undefined;
    if (!u) throw notFound('Customer not found.');
    const orders = db.prepare('SELECT * FROM orders WHERE user_id = ? ORDER BY created_at DESC').all(req.params.id).map((o) => toOrder(db, o as Row));
    res.json({ customer: toCustomer(db, u), orders });
  });

  const emailTaken = (email: string, exceptId = '') => !!db.prepare('SELECT 1 FROM users WHERE email = ? COLLATE NOCASE AND id != ?').get(email, exceptId);
  const taken = () => new HttpError(409, 'Another account already uses this email.', { email: 'Another account already uses this email.' });

  /** Add a customer or a staff member (role "admin"). */
  r.post('/customers', ah(async (req, res) => {
    const v = parse(userCreateSchema, req.body);
    if (emailTaken(v.email)) throw taken();
    const id = newId('u');
    db.prepare('INSERT INTO users (id, role, name, email, phone, date_of_birth, marketing, password_hash, created_at) VALUES (?, ?, ?, ?, ?, ?, 0, ?, ?)')
      .run(id, v.role, v.name, v.email.toLowerCase(), v.phone, v.dateOfBirth || null, await hashPassword(v.password), new Date().toISOString());
    res.status(201).json({ customer: toCustomer(db, db.prepare('SELECT * FROM users WHERE id = ?').get(id) as Row) });
  }));

  /** Change another account's role, details or password. Admins change their own details under /admin/me. */
  r.patch('/customers/:id', ah(async (req, res) => {
    const v = parse(customerUpdateSchema, req.body);
    const self = req.params.id === req.user!.id;
    if (!db.prepare('SELECT 1 FROM users WHERE id = ?').get(req.params.id)) throw notFound('Customer not found.');
    if (self && v.role && v.role !== 'admin') throw new HttpError(400, 'You can’t remove your own admin access.');
    if (self && v.password) throw new HttpError(400, 'Change your own password under My account.');
    if (v.email && emailTaken(v.email, req.params.id)) throw taken();
    const set: Record<string, unknown> = {};
    if (v.role) set.role = v.role;
    if (v.name) set.name = v.name;
    if (v.email) set.email = v.email.toLowerCase();
    if (v.phone !== undefined) set.phone = v.phone;
    if (v.password) set.password_hash = await hashPassword(v.password);
    if (Object.keys(set).length) db.prepare(`UPDATE users SET ${Object.keys(set).map((k) => `${k} = @${k}`).join(', ')} WHERE id = @id`).run({ ...set, id: req.params.id });
    res.json({ customer: toCustomer(db, db.prepare('SELECT * FROM users WHERE id = ?').get(req.params.id) as Row) });
  }));

  /** The signed-in admin's own name, sign-in email and phone. Their password goes through /account/password (needs the current one). */
  r.put('/me', (req, res) => {
    const v = parse(adminProfileSchema, req.body);
    if (emailTaken(v.email, req.user!.id)) throw taken();
    db.prepare('UPDATE users SET name = ?, email = ?, phone = ? WHERE id = ?').run(v.name, v.email.toLowerCase(), v.phone, req.user!.id);
    res.json({ user: toCustomer(db, db.prepare('SELECT * FROM users WHERE id = ?').get(req.user!.id) as Row) });
  });

  /* ------------------------------------------------------------ coupons */
  r.get('/coupons', (_req, res) => {
    res.json({ coupons: db.prepare('SELECT * FROM coupons ORDER BY active DESC, expires_at DESC').all().map((c) => toCoupon(c as Row)) });
  });
  r.post('/coupons', (req, res) => {
    const v = parse(couponInputSchema, req.body);
    if (db.prepare('SELECT 1 FROM coupons WHERE code = ? COLLATE NOCASE').get(v.code)) throw new HttpError(409, 'That code already exists.', { code: 'That code already exists.' });
    db.prepare('INSERT INTO coupons (code, type, value, min_subtotal, description, expires_at, active) VALUES (?, ?, ?, ?, ?, ?, ?)').run(v.code, v.type, v.type === 'freeship' ? 0 : v.value, v.minSubtotal, v.description, new Date(v.expiresAt).toISOString(), v.active ? 1 : 0);
    res.status(201).json({ coupon: toCoupon(db.prepare('SELECT * FROM coupons WHERE code = ?').get(v.code) as Row) });
  });
  r.put('/coupons/:code', (req, res) => {
    const v = parse(couponInputSchema, { ...req.body, code: req.params.code });
    const changed = db.prepare('UPDATE coupons SET type = ?, value = ?, min_subtotal = ?, description = ?, expires_at = ?, active = ? WHERE code = ?')
      .run(v.type, v.type === 'freeship' ? 0 : v.value, v.minSubtotal, v.description, new Date(v.expiresAt).toISOString(), v.active ? 1 : 0, req.params.code).changes;
    if (!changed) throw notFound('Code not found.');
    res.json({ coupon: toCoupon(db.prepare('SELECT * FROM coupons WHERE code = ?').get(req.params.code) as Row) });
  });
  r.delete('/coupons/:code', (req, res) => {
    if (db.prepare('DELETE FROM coupons WHERE code = ?').run(req.params.code).changes === 0) throw notFound('Code not found.');
    res.json({ ok: true });
  });

  /* ------------------------------------------------------------ reviews */
  r.get('/reviews', (req, res) => {
    const status = strParam(req.query.status);
    const rating = intParam(req.query.rating, 0, 0, 5);
    const where: string[] = []; const args: unknown[] = [];
    if (status === 'published' || status === 'hidden') { where.push('r.status = ?'); args.push(status); }
    if (rating) { where.push('r.rating = ?'); args.push(rating); }
    const sql = where.length ? `WHERE ${where.join(' AND ')}` : '';
    const pageSize = 25;
    const total = (db.prepare(`SELECT COUNT(*) n FROM reviews r ${sql}`).get(...args) as { n: number }).n;
    const pageCount = Math.max(1, Math.ceil(total / pageSize));
    const page = intParam(req.query.page, 1, 1, pageCount);
    const reviews = db.prepare(`SELECT r.*, p.name product_name FROM reviews r JOIN products p ON p.id = r.product_id ${sql} ORDER BY r.date DESC LIMIT ? OFFSET ?`).all(...args, pageSize, (page - 1) * pageSize).map((x) => toReview(x as Row));
    res.json({ reviews, total, page, pageCount });
  });
  r.patch('/reviews/:id', (req, res) => {
    const v = parse(reviewModerationSchema, req.body);
    if (db.prepare('UPDATE reviews SET status = ? WHERE id = ?').run(v.status, req.params.id).changes === 0) throw notFound('Review not found.');
    res.json({ ok: true });
  });
  r.delete('/reviews/:id', (req, res) => {
    if (db.prepare('DELETE FROM reviews WHERE id = ?').run(req.params.id).changes === 0) throw notFound('Review not found.');
    res.json({ ok: true });
  });

  /* ------------------------------------------------------------ newsletter */
  r.get('/newsletter', (_req, res) => {
    res.json({ subscribers: db.prepare('SELECT email, created_at createdAt FROM newsletter ORDER BY created_at DESC').all() });
  });

  return r;
}

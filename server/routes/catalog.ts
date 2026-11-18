import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { newsletterSchema, reviewSchema } from '../../src/features/checkout/schemas';
import { validateCoupon } from '../../src/services/pricing';
import { toCoupon, toProduct, toReview, type DB } from '../db';
import { HttpError, notFound, parse } from '../http';
import { newId } from '../services/orders';

export function catalogRoutes(db: DB) {
  const r = Router();
  const writeLimit = rateLimit({ windowMs: 10 * 60_000, limit: 30, standardHeaders: 'draft-7', legacyHeaders: false, message: { error: 'Too many requests. Try again in a few minutes.' } });

  r.get('/catalog', (_req, res) => {
    const products = db.prepare('SELECT * FROM products WHERE active = 1 ORDER BY id').all().map((p) => toProduct(p as Record<string, unknown>));
    res.set('Cache-Control', 'no-cache').json({ products });
  });

  r.get('/products/:id', (req, res) => {
    const p = db.prepare('SELECT * FROM products WHERE id = ? AND active = 1').get(req.params.id);
    if (!p) throw notFound('Product not found.');
    res.json({ product: toProduct(p as Record<string, unknown>) });
  });

  r.get('/products/:id/reviews', (req, res) => {
    const reviews = db.prepare("SELECT * FROM reviews WHERE product_id = ? AND status = 'published' ORDER BY date DESC LIMIT 100").all(req.params.id).map((x) => toReview(x as Record<string, unknown>));
    res.json({ reviews: reviews.map(({ status: _s, ...rest }) => rest) });
  });

  r.post('/products/:id/reviews', writeLimit, (req, res) => {
    const v = parse(reviewSchema, req.body);
    const p = db.prepare('SELECT id, rating, review_count FROM products WHERE id = ? AND active = 1').get(req.params.id) as { id: string; rating: number; review_count: number } | undefined;
    if (!p) throw notFound('Product not found.');
    // "Verified buyer" only when the signed-in shopper has a delivered order containing this product.
    const verified = req.user ? !!db.prepare("SELECT 1 FROM orders o JOIN order_items i ON i.order_id = o.id WHERE o.user_id = ? AND i.product_id = ? AND o.status = 'delivered' LIMIT 1").get(req.user.id, p.id) : false;
    const id = newId('r');
    const date = new Date().toISOString();
    db.transaction(() => {
      db.prepare("INSERT INTO reviews (id, product_id, user_id, author, rating, title, body, date, verified, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'published')")
        .run(id, p.id, req.user?.id ?? null, v.author, v.rating, v.title, v.body, date, verified ? 1 : 0);
      const n = p.review_count + 1;
      db.prepare('UPDATE products SET review_count = ?, rating = ? WHERE id = ?').run(n, Math.round(((p.rating * p.review_count + v.rating) / n) * 10) / 10, p.id);
    })();
    res.status(201).json({ review: { id, productId: p.id, author: v.author, rating: v.rating, title: v.title, body: v.body, date, verified } });
  });

  /** Live promo codes, shown as "codes to try" in the demo basket. */
  r.get('/coupons/public', (_req, res) => {
    const coupons = db.prepare('SELECT * FROM coupons WHERE active = 1 AND expires_at > ? ORDER BY min_subtotal').all(new Date().toISOString()).map((c) => {
      const { uses: _u, active: _a, ...rest } = toCoupon(c as Record<string, unknown>);
      return rest;
    });
    res.json({ coupons });
  });

  r.post('/coupons/validate', writeLimit, (req, res) => {
    const code = typeof req.body?.code === 'string' ? req.body.code.trim() : '';
    const subtotal = Number(req.body?.subtotal);
    if (!code || !Number.isFinite(subtotal) || subtotal < 0) throw new HttpError(400, 'Enter a code.');
    const row = db.prepare('SELECT * FROM coupons WHERE code = ? COLLATE NOCASE').get(code);
    const check = validateCoupon(row ? toCoupon(row as Record<string, unknown>) : undefined, subtotal);
    if (!check.ok) throw new HttpError(400, check.reason);
    const { uses: _u, active: _a, ...coupon } = check.coupon;
    res.json({ coupon });
  });

  r.post('/newsletter', writeLimit, (req, res) => {
    const { email } = parse(newsletterSchema, req.body);
    const added = db.prepare('INSERT OR IGNORE INTO newsletter (email, created_at) VALUES (?, ?)').run(email.toLowerCase(), new Date().toISOString()).changes > 0;
    res.status(added ? 201 : 200).json({ subscribed: true, alreadySubscribed: !added });
  });

  return r;
}

import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { timingSafeEqual } from 'node:crypto';
import { orderRequestSchema } from '../../src/features/checkout/schemas';
import { requireUser } from '../auth';
import { toOrder, type DB } from '../db';
import { notFound, parse, HttpError } from '../http';
import { getOrder, placeOrder, updateOrder } from '../services/orders';

const sameKey = (a: string, b: string) => a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));

export function orderRoutes(db: DB) {
  const r = Router();
  const placeLimit = rateLimit({ windowMs: 10 * 60_000, limit: 30, standardHeaders: 'draft-7', legacyHeaders: false, message: { error: 'Too many orders from this connection. Try again shortly.' } });

  r.post('/orders', placeLimit, (req, res) => {
    const input = parse(orderRequestSchema, req.body);
    const order = placeOrder(db, input, req.user);
    res.status(201).json({ order });
  });

  r.get('/orders', requireUser, (req, res) => {
    const rows = db.prepare('SELECT * FROM orders WHERE user_id = ? ORDER BY created_at DESC').all(req.user!.id);
    res.json({ orders: rows.map((o) => toOrder(db, o as Record<string, unknown>)) });
  });

  /** Owners, admins, or a guest holding the order's access key (from the confirmation link). */
  r.get('/orders/:id', (req, res) => {
    const row = db.prepare('SELECT user_id, access_key FROM orders WHERE id = ?').get(req.params.id) as { user_id: string | null; access_key: string } | undefined;
    const key = typeof req.query.key === 'string' ? req.query.key : '';
    const allowed = row && ((req.user && (row.user_id === req.user.id || req.user.role === 'admin')) || (key && sameKey(key, row.access_key)));
    if (!allowed) throw notFound('Order not found.');
    res.json({ order: getOrder(db, req.params.id) });
  });

  r.post('/orders/:id/cancel', requireUser, (req, res) => {
    const o = getOrder(db, req.params.id);
    if (!o || o.customerId !== req.user!.id) throw notFound('Order not found.');
    if (o.status !== 'processing') throw new HttpError(409, 'This order has already been dispatched, so it can’t be cancelled. You can return it instead.');
    updateOrder(db, o.id, { status: 'cancelled' }, 'customer');
    res.json({ order: getOrder(db, o.id) });
  });

  return r;
}

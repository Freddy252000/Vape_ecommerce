import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { addressSchema, loginSchema, passwordSchema, profileSchema, registerRequestSchema } from '../../src/features/checkout/schemas';
import { checkPassword, hashPassword, requireUser, signToken } from '../auth';
import { toCustomer, type DB } from '../db';
import { ah, HttpError, notFound, parse } from '../http';
import { newId } from '../services/orders';

export function accountRoutes(db: DB) {
  const r = Router();
  const authLimit = rateLimit({ windowMs: 15 * 60_000, limit: 20, standardHeaders: 'draft-7', legacyHeaders: false, message: { error: 'Too many sign-in attempts. Wait 15 minutes and try again.' } });
  const userRow = (id: string) => db.prepare('SELECT * FROM users WHERE id = ?').get(id) as Record<string, unknown>;
  const me = (id: string) => toCustomer(db, userRow(id));

  r.post('/auth/register', authLimit, ah(async (req, res) => {
    const v = parse(registerRequestSchema, req.body);
    if (db.prepare('SELECT 1 FROM users WHERE email = ?').get(v.email)) throw new HttpError(409, 'An account with this email already exists. Sign in instead.', { email: 'An account with this email already exists.' });
    const id = newId('u');
    db.prepare("INSERT INTO users (id, role, name, email, phone, date_of_birth, marketing, password_hash, created_at) VALUES (?, 'customer', ?, ?, ?, ?, ?, ?, ?)")
      .run(id, v.name, v.email.toLowerCase(), v.phone, v.dateOfBirth, v.marketing ? 1 : 0, await hashPassword(v.password), new Date().toISOString());
    res.status(201).json({ token: signToken({ id, role: 'customer' }), user: me(id) });
  }));

  r.post('/auth/login', authLimit, ah(async (req, res) => {
    const v = parse(loginSchema, req.body);
    const u = db.prepare('SELECT * FROM users WHERE email = ?').get(v.email) as Record<string, unknown> | undefined;
    // Same message either way so the endpoint doesn't reveal which emails have accounts.
    if (!u || !(await checkPassword(v.password, u.password_hash as string))) throw new HttpError(401, 'Email or password is incorrect.');
    res.json({ token: signToken({ id: u.id as string, role: u.role as 'customer' | 'admin' }), user: toCustomer(db, u) });
  }));

  r.get('/auth/me', requireUser, (req, res) => { res.json({ user: me(req.user!.id) }); });

  r.patch('/account', requireUser, (req, res) => {
    const v = parse(profileSchema, req.body);
    const clash = db.prepare('SELECT 1 FROM users WHERE email = ? AND id != ?').get(v.email, req.user!.id);
    if (clash) throw new HttpError(409, 'Another account already uses this email.', { email: 'Another account already uses this email.' });
    db.prepare('UPDATE users SET name = ?, email = ?, phone = ?, marketing = ? WHERE id = ?').run(v.name, v.email.toLowerCase(), v.phone, v.marketing ? 1 : 0, req.user!.id);
    res.json({ user: me(req.user!.id) });
  });

  r.post('/account/password', requireUser, authLimit, ah(async (req, res) => {
    const v = parse(passwordSchema, req.body);
    const u = userRow(req.user!.id);
    if (!(await checkPassword(v.current, u.password_hash as string))) throw new HttpError(400, 'Current password is incorrect.', { current: 'Current password is incorrect.' });
    db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(await hashPassword(v.next), req.user!.id);
    res.json({ ok: true });
  }));

  /* ---------- addresses ---------- */
  const owned = (userId: string, id: string) => {
    if (!db.prepare('SELECT 1 FROM addresses WHERE id = ? AND user_id = ?').get(id, userId)) throw notFound('Address not found.');
  };
  const makeDefault = (userId: string, id: string) => db.prepare('UPDATE addresses SET is_default = (id = ?) WHERE user_id = ?').run(id, userId);

  r.post('/account/addresses', requireUser, (req, res) => {
    const v = parse(addressSchema, req.body);
    const uid = req.user!.id;
    const count = (db.prepare('SELECT COUNT(*) n FROM addresses WHERE user_id = ?').get(uid) as { n: number }).n;
    if (count >= 10) throw new HttpError(400, 'You can save up to 10 addresses.');
    const id = newId('a');
    db.transaction(() => {
      db.prepare('INSERT INTO addresses (id, user_id, label, full_name, phone, line1, city, county, postcode, country, is_default) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0)')
        .run(id, uid, v.label, v.fullName, v.phone, v.line1, v.city, v.county, v.postcode.toUpperCase(), v.country);
      if (v.isDefault || count === 0) makeDefault(uid, id);
    })();
    res.status(201).json({ user: me(uid) });
  });

  r.put('/account/addresses/:id', requireUser, (req, res) => {
    const v = parse(addressSchema, req.body);
    const uid = req.user!.id;
    owned(uid, req.params.id);
    db.transaction(() => {
      db.prepare('UPDATE addresses SET label = ?, full_name = ?, phone = ?, line1 = ?, city = ?, county = ?, postcode = ?, country = ? WHERE id = ?')
        .run(v.label, v.fullName, v.phone, v.line1, v.city, v.county, v.postcode.toUpperCase(), v.country, req.params.id);
      if (v.isDefault) makeDefault(uid, req.params.id);
    })();
    res.json({ user: me(uid) });
  });

  r.delete('/account/addresses/:id', requireUser, (req, res) => {
    const uid = req.user!.id;
    owned(uid, req.params.id);
    db.transaction(() => {
      db.prepare('DELETE FROM addresses WHERE id = ?').run(req.params.id);
      const first = db.prepare('SELECT id FROM addresses WHERE user_id = ? ORDER BY is_default DESC, rowid LIMIT 1').get(uid) as { id: string } | undefined;
      if (first) makeDefault(uid, first.id);
    })();
    res.json({ user: me(uid) });
  });

  r.post('/account/addresses/:id/default', requireUser, (req, res) => {
    owned(req.user!.id, req.params.id);
    makeDefault(req.user!.id, req.params.id);
    res.json({ user: me(req.user!.id) });
  });

  return r;
}

import bcrypt from 'bcryptjs';
import { products } from '../src/data/catalog';
import { departmentOf } from '../src/data/taxonomy';
import { ADMIN_EMAIL, ADMIN_PASSWORD } from '../src/data/customers';
import { COMPANY_DETAILS, CONTACT_DETAILS } from '../src/constants/store';
import { PRODUCT_COLS, productColumns, type DB } from './db';

/** Products added after launch, in release order. Each release is added once to databases seeded before it. */
const CATALOG_RELEASES: { key: string; ids: (id: string) => boolean }[] = [
  { key: 'catalog_sweets_v1', ids: (id) => /^s\d{3}$/.test(id) && id !== 's028' },
  { key: 'catalog_us_fanta_berry', ids: (id) => id === 's028' },
];
const metaTable = (db: DB) => db.exec('CREATE TABLE IF NOT EXISTS meta (key TEXT PRIMARY KEY, value TEXT NOT NULL)');

/** First run only: load the product catalogue and the admin account. No demo customers, orders, reviews or promo codes. */
export async function seed(db: DB) {
  const has = db.prepare('SELECT COUNT(*) n FROM products').get() as { n: number };
  if (has.n > 0) return false;
  // Hosting secrets ADMIN_EMAIL / ADMIN_PASSWORD set the first admin login; otherwise the defaults in src/data/customers.ts.
  const adminEmail = (process.env.ADMIN_EMAIL || ADMIN_EMAIL).trim().toLowerCase();
  const adminHash = await bcrypt.hash(process.env.ADMIN_PASSWORD || ADMIN_PASSWORD, 10); // outside the transaction: bcrypt is async

  db.transaction(() => {
    metaTable(db);
    for (const r of CATALOG_RELEASES) db.prepare('INSERT OR IGNORE INTO meta (key, value) VALUES (?, ?)').run(r.key, new Date().toISOString()); // a fresh seed already includes them
    const insP = db.prepare(`INSERT INTO products (${PRODUCT_COLS.join(',')}) VALUES (${PRODUCT_COLS.map((c) => `@${c}`).join(',')})`);
    for (const p of products) insP.run({ ...productColumns(p), rating: 0, review_count: 0 }); // ratings come from real reviews only
    db.prepare('INSERT INTO users (id, role, name, email, phone, date_of_birth, marketing, password_hash, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)')
      .run('u-admin', 'admin', 'Store Admin', adminEmail, '', null, 0, adminHash, new Date().toISOString());
  })();
  return true;
}

/**
 * Adds catalogue products introduced after a database was first seeded (the sweets range, then US Fanta Berry).
 * Each release runs once; products the admin later deletes are not re-added.
 */
export function addCatalogUpdates(db: DB) {
  metaTable(db);
  const ins = db.prepare(`INSERT OR IGNORE INTO products (${PRODUCT_COLS.join(',')}) VALUES (${PRODUCT_COLS.map((c) => `@${c}`).join(',')})`);
  let added = 0;
  for (const r of CATALOG_RELEASES) {
    if (db.prepare('SELECT 1 FROM meta WHERE key = ?').get(r.key)) continue;
    db.transaction(() => {
      for (const p of products.filter((x) => departmentOf(x.categorySlug) === 'sweets' && r.ids(x.id))) added += ins.run({ ...productColumns(p), rating: 0, review_count: 0 }).changes;
      db.prepare('INSERT INTO meta (key, value) VALUES (?, ?)').run(r.key, new Date().toISOString());
    })();
  }
  return added;
}

/** Settings filled in once per database, in order. Only blank fields are filled; anything the admin typed is kept. */
const SETTINGS_RELEASES: { key: string; values: Record<string, string>; replace?: string[] }[] = [
  { key: 'company_details_v1', values: COMPANY_DETAILS },
  { key: 'contact_email_v1', values: CONTACT_DETAILS },
  // The shop was renamed: swap the old default name, but keep any name the admin chose.
  { key: 'store_name_cherry_retail', values: { storeName: 'Cherry Retail' }, replace: ['Vape Store'] },
];

/** Applies any settings releases this database hasn't had yet. Returns true if one ran. */
export function applyCompanyDetails(db: DB) {
  let ran = false;
  for (const r of SETTINGS_RELEASES) ran = fillSettingsOnce(db, r.key, r.values, r.replace) || ran;
  return ran;
}

function fillSettingsOnce(db: DB, KEY: string, values: Record<string, string>, replace: string[] = []) {
  metaTable(db);
  if (db.prepare('SELECT 1 FROM meta WHERE key = ?').get(KEY)) return false;
  db.transaction(() => {
    const row = db.prepare('SELECT data FROM settings WHERE id = 1').get() as { data: string } | undefined;
    let data: Record<string, unknown> = {};
    try { data = row ? JSON.parse(row.data) : {}; } catch { /* rewrite below */ }
    for (const [k, v] of Object.entries(values)) if (!data[k] || replace.includes(data[k] as string)) data[k] = v;
    db.prepare(`INSERT INTO settings (id, data, logo, logo_version, updated_at) VALUES (1, ?, NULL, NULL, ?)
      ON CONFLICT(id) DO UPDATE SET data = excluded.data, updated_at = excluded.updated_at`).run(JSON.stringify(data), new Date().toISOString());
    db.prepare('INSERT INTO meta (key, value) VALUES (?, ?)').run(KEY, new Date().toISOString());
  })();
  return true;
}

/**
 * Emergency admin access. When the hosting secret ADMIN_RESET_PASSWORD is set, every start sets that password on the
 * admin account ADMIN_RESET_EMAIL (or ADMIN_EMAIL, or the built-in default). If no account has that email, the original
 * admin account (u-admin) is moved to it, or a new admin is created. Remove the secret once you can sign in.
 */
export async function resetAdminFromEnv(db: DB, env: NodeJS.ProcessEnv = process.env) {
  const password = env.ADMIN_RESET_PASSWORD;
  if (!password) return null;
  if (password.length < 8) throw new Error('ADMIN_RESET_PASSWORD must be at least 8 characters.');
  const email = (env.ADMIN_RESET_EMAIL || env.ADMIN_EMAIL || ADMIN_EMAIL).trim().toLowerCase();
  setAdminLogin(db, email, await bcrypt.hash(password, 10));
  return email;
}

/** Gives `email` admin access with this password hash: that account if it exists, else the original admin account moved to it, else a new admin. */
function setAdminLogin(db: DB, email: string, hash: string) {
  db.transaction(() => {
    const byEmail = db.prepare('SELECT id FROM users WHERE email = ? COLLATE NOCASE').get(email) as { id: string } | undefined;
    const original = db.prepare("SELECT id FROM users WHERE id = 'u-admin'").get() as { id: string } | undefined;
    if (byEmail) db.prepare("UPDATE users SET role = 'admin', password_hash = ? WHERE id = ?").run(hash, byEmail.id);
    else if (original) db.prepare("UPDATE users SET role = 'admin', email = ?, password_hash = ? WHERE id = 'u-admin'").run(email, hash);
    else db.prepare('INSERT INTO users (id, role, name, email, phone, date_of_birth, marketing, password_hash, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)')
      .run('u-admin', 'admin', 'Store Admin', email, '', null, 0, hash, new Date().toISOString());
  })();
}

/**
 * The shop's admin login, set once on every database. Only a bcrypt hash is kept here, never the password itself.
 * Runs once, so a password changed later in Admin → My account is kept.
 */
const ADMIN_LOGIN = { key: 'admin_login_sales_v1', email: 'sales@cherryretail.co.uk', hash: '$2a$12$ZLrfcdAKjq/37b/PbsppWORrglk7IhZyo5OFJQ1x5RHwSjDLm7zlW' };

export function applyAdminLogin(db: DB) {
  metaTable(db);
  if (db.prepare('SELECT 1 FROM meta WHERE key = ?').get(ADMIN_LOGIN.key)) return null;
  setAdminLogin(db, ADMIN_LOGIN.email, ADMIN_LOGIN.hash);
  db.prepare('INSERT INTO meta (key, value) VALUES (?, ?)').run(ADMIN_LOGIN.key, new Date().toISOString());
  return ADMIN_LOGIN.email;
}

const DEMO_COUPONS = ['WELCOME10', 'SAVE5', 'FREEDEL', 'BUNDLE15', 'SUMMER20'];

/**
 * One-off clean-up for databases created by the old demo seed. Removes only rows with the demo seed's fixed IDs
 * (u-demo / u-seed-*, o-seed-*, <product>-r<n> reviews, the five sample codes), so real customers and orders are kept.
 * Runs once per database; afterwards admins can recreate any of those codes freely.
 */
export function removeDemoData(db: DB) {
  db.exec('CREATE TABLE IF NOT EXISTS meta (key TEXT PRIMARY KEY, value TEXT NOT NULL)');
  if (db.prepare("SELECT 1 FROM meta WHERE key = 'demo_data_removed'").get()) return null;
  const counts = db.transaction(() => {
    const orders = db.prepare("DELETE FROM orders WHERE id LIKE 'o-seed-%'").run().changes; // items and events cascade
    const customers = db.prepare("DELETE FROM users WHERE role = 'customer' AND (id = 'u-demo' OR id LIKE 'u-seed-%')").run().changes; // addresses cascade
    // Seed reviews were `<product>-r0`…`-r4`; real ones get random `r…` IDs.
    const reviews = db.prepare("DELETE FROM reviews WHERE user_id IS NULL AND id IN (product_id || '-r0', product_id || '-r1', product_id || '-r2', product_id || '-r3', product_id || '-r4')").run().changes;
    const coupons = db.prepare(`DELETE FROM coupons WHERE code IN (${DEMO_COUPONS.map(() => '?').join(',')})`).run(...DEMO_COUPONS).changes;
    // Ratings now reflect real, published reviews only.
    db.prepare(`UPDATE products SET
      review_count = (SELECT COUNT(*) FROM reviews r WHERE r.product_id = products.id AND r.status = 'published'),
      rating = COALESCE((SELECT ROUND(AVG(r.rating), 1) FROM reviews r WHERE r.product_id = products.id AND r.status = 'published'), 0)`).run();
    db.prepare("INSERT INTO meta (key, value) VALUES ('demo_data_removed', ?)").run(new Date().toISOString());
    return { orders, customers, reviews, coupons };
  })();
  return counts;
}

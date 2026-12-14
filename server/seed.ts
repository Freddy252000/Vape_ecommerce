import bcrypt from 'bcryptjs';
import { products } from '../src/data/catalog';
import { departmentOf } from '../src/data/taxonomy';
import { ADMIN_EMAIL, ADMIN_PASSWORD } from '../src/data/customers';
import { PRODUCT_COLS, productColumns, type DB } from './db';

/** First run only: load the product catalogue and the admin account. No demo customers, orders, reviews or promo codes. */
export async function seed(db: DB) {
  const has = db.prepare('SELECT COUNT(*) n FROM products').get() as { n: number };
  if (has.n > 0) return false;
  // Hosting secrets ADMIN_EMAIL / ADMIN_PASSWORD set the first admin login; otherwise the defaults in src/data/customers.ts.
  const adminEmail = (process.env.ADMIN_EMAIL || ADMIN_EMAIL).trim().toLowerCase();
  const adminHash = await bcrypt.hash(process.env.ADMIN_PASSWORD || ADMIN_PASSWORD, 10); // outside the transaction: bcrypt is async

  db.transaction(() => {
    db.exec('CREATE TABLE IF NOT EXISTS meta (key TEXT PRIMARY KEY, value TEXT NOT NULL)');
    db.prepare("INSERT OR IGNORE INTO meta (key, value) VALUES ('catalog_sweets_v1', ?)").run(new Date().toISOString()); // a fresh seed already includes them
    const insP = db.prepare(`INSERT INTO products (${PRODUCT_COLS.join(',')}) VALUES (${PRODUCT_COLS.map((c) => `@${c}`).join(',')})`);
    for (const p of products) insP.run({ ...productColumns(p), rating: 0, review_count: 0 }); // ratings come from real reviews only
    db.prepare('INSERT INTO users (id, role, name, email, phone, date_of_birth, marketing, password_hash, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)')
      .run('u-admin', 'admin', 'Store Admin', adminEmail, '', null, 0, adminHash, new Date().toISOString());
  })();
  return true;
}

/**
 * Adds catalogue products introduced after a database was first seeded (the sweets & snacks range).
 * Runs once per catalogue release; products the admin later deletes are not re-added.
 */
export function addCatalogUpdates(db: DB) {
  const KEY = 'catalog_sweets_v1';
  db.exec('CREATE TABLE IF NOT EXISTS meta (key TEXT PRIMARY KEY, value TEXT NOT NULL)');
  if (db.prepare('SELECT 1 FROM meta WHERE key = ?').get(KEY)) return 0;
  return db.transaction(() => {
    const ins = db.prepare(`INSERT OR IGNORE INTO products (${PRODUCT_COLS.join(',')}) VALUES (${PRODUCT_COLS.map((c) => `@${c}`).join(',')})`);
    let added = 0;
    for (const p of products.filter((x) => departmentOf(x.categorySlug) === 'sweets')) added += ins.run({ ...productColumns(p), rating: 0, review_count: 0 }).changes;
    db.prepare('INSERT INTO meta (key, value) VALUES (?, ?)').run(KEY, new Date().toISOString());
    return added;
  })();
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

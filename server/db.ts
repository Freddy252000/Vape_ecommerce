import Database from 'better-sqlite3';
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import type { Address, Coupon, Customer, Order, OrderEvent, OrderLine, Product, Review } from '../src/types';

export type DB = Database.Database;

const SCHEMA = `
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  role TEXT NOT NULL DEFAULT 'customer' CHECK (role IN ('customer','admin')),
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE COLLATE NOCASE,
  phone TEXT NOT NULL DEFAULT '',
  date_of_birth TEXT,
  marketing INTEGER NOT NULL DEFAULT 0,
  password_hash TEXT NOT NULL,
  created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS addresses (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  label TEXT NOT NULL, full_name TEXT NOT NULL, phone TEXT NOT NULL,
  line1 TEXT NOT NULL, city TEXT NOT NULL, county TEXT NOT NULL DEFAULT '', postcode TEXT NOT NULL, country TEXT NOT NULL,
  is_default INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS idx_addresses_user ON addresses(user_id);

CREATE TABLE IF NOT EXISTS products (
  id TEXT PRIMARY KEY,
  slug TEXT NOT NULL,
  name TEXT NOT NULL,
  brand_id TEXT NOT NULL,
  category_slug TEXT NOT NULL,
  flavour TEXT, flavour_notes TEXT,
  nic_type TEXT NOT NULL, nicotine TEXT NOT NULL, meta TEXT NOT NULL,
  pack_size INTEGER NOT NULL DEFAULT 1,
  description TEXT NOT NULL,
  highlights TEXT NOT NULL DEFAULT '[]',
  specs TEXT NOT NULL DEFAULT '{}',
  price INTEGER NOT NULL CHECK (price > 0),
  was_price INTEGER,
  cost INTEGER NOT NULL DEFAULT 0,
  rating REAL NOT NULL DEFAULT 0,
  review_count INTEGER NOT NULL DEFAULT 0,
  stock INTEGER NOT NULL DEFAULT 0 CHECK (stock >= 0),
  sold INTEGER NOT NULL DEFAULT 0,
  sku TEXT NOT NULL UNIQUE,
  barcode TEXT NOT NULL,
  model TEXT NOT NULL,
  tags TEXT NOT NULL DEFAULT '[]',
  active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS orders (
  id TEXT PRIMARY KEY,
  number TEXT NOT NULL UNIQUE,
  user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
  email TEXT NOT NULL, customer_name TEXT NOT NULL, phone TEXT NOT NULL,
  created_at TEXT NOT NULL,
  subtotal INTEGER NOT NULL, coupon_discount INTEGER NOT NULL, shipping INTEGER NOT NULL, vat INTEGER NOT NULL, total INTEGER NOT NULL,
  coupon_code TEXT,
  shipping_method TEXT NOT NULL, payment_method TEXT NOT NULL, payment_label TEXT NOT NULL,
  payment_status TEXT NOT NULL, status TEXT NOT NULL,
  address TEXT NOT NULL,
  estimated_delivery TEXT NOT NULL,
  access_key TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_orders_user ON orders(user_id);
CREATE INDEX IF NOT EXISTS idx_orders_created ON orders(created_at);

CREATE TABLE IF NOT EXISTS order_items (
  order_id TEXT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  product_id TEXT NOT NULL,
  name TEXT NOT NULL, meta TEXT NOT NULL, brand TEXT NOT NULL, model TEXT NOT NULL,
  unit_price INTEGER NOT NULL, base_price INTEGER NOT NULL, unit_cost INTEGER NOT NULL DEFAULT 0,
  quantity INTEGER NOT NULL CHECK (quantity > 0),
  PRIMARY KEY (order_id, product_id)
);
CREATE INDEX IF NOT EXISTS idx_items_product ON order_items(product_id);

CREATE TABLE IF NOT EXISTS order_events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  order_id TEXT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  status TEXT NOT NULL, at TEXT NOT NULL, note TEXT, by TEXT
);
CREATE INDEX IF NOT EXISTS idx_events_order ON order_events(order_id);

CREATE TABLE IF NOT EXISTS reviews (
  id TEXT PRIMARY KEY,
  product_id TEXT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
  author TEXT NOT NULL, rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
  title TEXT NOT NULL, body TEXT NOT NULL, date TEXT NOT NULL,
  verified INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'published'
);
CREATE INDEX IF NOT EXISTS idx_reviews_product ON reviews(product_id);

CREATE TABLE IF NOT EXISTS coupons (
  code TEXT PRIMARY KEY,
  type TEXT NOT NULL, value INTEGER NOT NULL, min_subtotal INTEGER NOT NULL DEFAULT 0,
  description TEXT NOT NULL, expires_at TEXT NOT NULL,
  active INTEGER NOT NULL DEFAULT 1,
  uses INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS inventory_log (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  product_id TEXT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  delta INTEGER NOT NULL, reason TEXT NOT NULL, note TEXT, at TEXT NOT NULL, by TEXT
);

CREATE TABLE IF NOT EXISTS newsletter (
  email TEXT PRIMARY KEY COLLATE NOCASE,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS settings (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  data TEXT NOT NULL,
  logo TEXT,
  logo_version TEXT,
  updated_at TEXT NOT NULL
);
`;

export function openDb(path: string): DB {
  if (path !== ':memory:') mkdirSync(dirname(path), { recursive: true });
  const db = new Database(path);
  db.pragma('journal_mode = WAL');
  db.pragma('foreign_keys = ON');
  db.exec(SCHEMA);
  return db;
}

/* ---------------------------------------------------------------- row mappers */

type Row = Record<string, unknown>;
const json = <T>(v: unknown, fallback: T): T => { try { return v ? JSON.parse(String(v)) as T : fallback; } catch { return fallback; } };

/** `admin` includes cost and the active flag; shoppers never see them. */
export function toProduct(r: Row, admin = false): Product {
  const p: Product = {
    id: r.id as string, slug: r.slug as string, name: r.name as string, brandId: r.brand_id as string, categorySlug: r.category_slug as string,
    flavour: (r.flavour as string) || undefined, flavourNotes: (r.flavour_notes as string) || undefined,
    nicType: r.nic_type as Product['nicType'], nicotine: r.nicotine as string, meta: r.meta as string, packSize: r.pack_size as number,
    description: r.description as string, highlights: json(r.highlights, []), specs: json(r.specs, {}),
    price: r.price as number, wasPrice: (r.was_price as number) || undefined,
    rating: r.rating as number, reviewCount: r.review_count as number, stock: r.stock as number, sold: r.sold as number,
    sku: r.sku as string, barcode: r.barcode as string, model: json(r.model, { kind: 'bottle', body: '#7c3aed', accent: '#a3e635' }),
    createdAt: r.created_at as string, tags: json(r.tags, []),
  };
  if (admin) { p.cost = r.cost as number; p.active = !!r.active; }
  return p;
}

export const toAddress = (r: Row): Address => ({
  id: r.id as string, label: r.label as string, fullName: r.full_name as string, phone: r.phone as string,
  line1: r.line1 as string, city: r.city as string, county: r.county as string, postcode: r.postcode as string, country: r.country as string, isDefault: !!r.is_default,
});

export function toCustomer(db: DB, r: Row): Customer {
  const addresses = db.prepare('SELECT * FROM addresses WHERE user_id = ? ORDER BY is_default DESC, rowid').all(r.id).map((a) => toAddress(a as Row));
  return {
    id: r.id as string, role: r.role as Customer['role'], name: r.name as string, email: r.email as string, phone: r.phone as string,
    dateOfBirth: (r.date_of_birth as string) || undefined, marketing: !!r.marketing, createdAt: r.created_at as string, addresses,
  };
}

export function toOrder(db: DB, r: Row, opts: { admin?: boolean } = {}): Order {
  const lines: OrderLine[] = db.prepare('SELECT * FROM order_items WHERE order_id = ? ORDER BY rowid').all(r.id).map((x) => {
    const i = x as Row;
    const line: OrderLine = { productId: i.product_id as string, name: i.name as string, meta: i.meta as string, brand: i.brand as string, model: json(i.model, { kind: 'bottle', body: '#7c3aed', accent: '#a3e635' }), unitPrice: i.unit_price as number, basePrice: i.base_price as number, quantity: i.quantity as number };
    if (opts.admin) line.unitCost = i.unit_cost as number;
    return line;
  });
  const events: OrderEvent[] = db.prepare('SELECT status, at, note, by FROM order_events WHERE order_id = ? ORDER BY id').all(r.id).map((x) => {
    const e = x as Row;
    const ev: OrderEvent = { status: e.status as OrderEvent['status'], at: e.at as string };
    if (e.note) ev.note = e.note as string;
    if (opts.admin && e.by) ev.by = e.by as string;
    return ev;
  });
  return {
    id: r.id as string, number: r.number as string, customerId: (r.user_id as string) ?? null, email: r.email as string, customerName: r.customer_name as string, phone: r.phone as string,
    createdAt: r.created_at as string, lines,
    totals: { subtotal: r.subtotal as number, couponDiscount: r.coupon_discount as number, shipping: r.shipping as number, vat: r.vat as number, total: r.total as number },
    couponCode: (r.coupon_code as string) || undefined,
    shippingMethod: r.shipping_method as Order['shippingMethod'], paymentMethod: r.payment_method as Order['paymentMethod'], paymentLabel: r.payment_label as string,
    paymentStatus: r.payment_status as Order['paymentStatus'], status: r.status as Order['status'],
    address: json(r.address, {} as Order['address']), estimatedDelivery: r.estimated_delivery as string,
    events: opts.admin ? events : events.filter((e) => e.status !== 'note'),
  };
}

export const toReview = (r: Row): Review => ({
  id: r.id as string, productId: r.product_id as string, author: r.author as string, rating: r.rating as number, title: r.title as string, body: r.body as string,
  date: r.date as string, verified: !!r.verified, status: r.status as Review['status'], ...(r.product_name ? { productName: r.product_name as string } : {}),
});

export const toCoupon = (r: Row): Coupon => ({
  code: r.code as string, type: r.type as Coupon['type'], value: r.value as number, minSubtotal: r.min_subtotal as number,
  description: r.description as string, expiresAt: r.expires_at as string, active: !!r.active, uses: r.uses as number,
});

/** Product → column values, for INSERT and UPDATE. */
export function productColumns(p: Product) {
  return {
    id: p.id, slug: p.slug, name: p.name, brand_id: p.brandId, category_slug: p.categorySlug, flavour: p.flavour ?? null, flavour_notes: p.flavourNotes ?? null,
    nic_type: p.nicType, nicotine: p.nicotine, meta: p.meta, pack_size: p.packSize, description: p.description,
    highlights: JSON.stringify(p.highlights), specs: JSON.stringify(p.specs), price: p.price, was_price: p.wasPrice ?? null, cost: p.cost ?? 0,
    rating: p.rating, review_count: p.reviewCount, stock: p.stock, sold: p.sold, sku: p.sku, barcode: p.barcode, model: JSON.stringify(p.model),
    tags: JSON.stringify(p.tags), active: p.active === false ? 0 : 1, created_at: p.createdAt, updated_at: new Date().toISOString(),
  };
}
export const PRODUCT_COLS = Object.keys(productColumns({ highlights: [], specs: {}, model: {}, tags: [] } as unknown as Product));

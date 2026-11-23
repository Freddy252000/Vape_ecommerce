import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { AddressInfo } from 'node:net';
import type { Server } from 'node:http';
import { openDb, type DB } from '../db';
import { seed } from '../seed';
import { createApp } from '../app';
import { ADMIN_EMAIL, ADMIN_PASSWORD, DEMO_EMAIL, DEMO_PASSWORD } from '../../src/data/customers';
import type { Order, Product } from '../../src/types';

let db: DB;
let server: Server;
let base = '';
let adminToken = '';
let shopperToken = '';

async function call<T = Record<string, unknown>>(method: string, path: string, body?: unknown, token?: string) {
  const res = await fetch(base + path, {
    method,
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const json = res.headers.get('content-type')?.includes('json') ? await res.json() : await res.text();
  return { status: res.status, body: json as T & { error?: string; fields?: Record<string, string> } };
}

const checkout = { fullName: 'Guest Shopper', email: 'guest@example.com', phone: '07700 900555', line1: '1 Test Street', city: 'Leeds', county: '', postcode: 'LS1 1AA', country: 'United Kingdom', shippingMethod: 'standard', paymentMethod: 'card', cardLast4: '4242', ageConfirm: true };
const stockOf = (id: string) => (db.prepare('SELECT stock FROM products WHERE id = ?').get(id) as { stock: number }).stock;

beforeAll(async () => {
  db = openDb(':memory:');
  await seed(db, { orders: 60 });
  server = createApp(db, { serveStatic: false }).listen(0);
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}/api`;
  adminToken = (await call<{ token: string }>('POST', '/auth/login', { email: ADMIN_EMAIL, password: ADMIN_PASSWORD })).body.token;
  shopperToken = (await call<{ token: string }>('POST', '/auth/login', { email: DEMO_EMAIL, password: DEMO_PASSWORD })).body.token;
});
afterAll(() => { server?.close(); db?.close(); });

describe('catalogue API', () => {
  it('lists active products without cost prices', async () => {
    const r = await call<{ products: Product[] }>('GET', '/catalog');
    expect(r.status).toBe(200);
    expect(r.body.products).toHaveLength(40);
    expect(r.body.products.every((p) => p.cost === undefined && p.active === undefined)).toBe(true);
  });
  it('validates promo codes on the server', async () => {
    expect((await call('POST', '/coupons/validate', { code: 'save5', subtotal: 3500 })).status).toBe(200);
    const r = await call('POST', '/coupons/validate', { code: 'SUMMER20', subtotal: 5000 });
    expect(r.status).toBe(400);
    expect(r.body.error).toMatch(/expired/);
  });
});

describe('auth', () => {
  it('rejects wrong passwords and under-18 sign-ups', async () => {
    expect((await call('POST', '/auth/login', { email: DEMO_EMAIL, password: 'nope1234' })).status).toBe(401);
    const y = new Date().getUTCFullYear() - 16;
    const r = await call('POST', '/auth/register', { name: 'Kid', email: 'kid@example.com', phone: '07700 900001', dateOfBirth: `${y}-01-01`, password: 'abc12345' });
    expect(r.status).toBe(400);
    expect(r.body.fields?.dateOfBirth).toBeTruthy();
  });
  it('registers adults and returns the profile', async () => {
    const r = await call<{ token: string; user: { role: string } }>('POST', '/auth/register', { name: 'New Adult', email: 'adult@example.com', phone: '07700 900002', dateOfBirth: '1990-05-05', password: 'abc12345', role: 'admin' });
    expect(r.status).toBe(201);
    expect(r.body.user.role).toBe('customer'); // role in the body is ignored
    expect((await call('GET', '/auth/me', undefined, r.body.token)).status).toBe(200);
    expect((await call('POST', '/auth/register', { name: 'Dup', email: 'ADULT@example.com', phone: '07700 900003', dateOfBirth: '1990-05-05', password: 'abc12345' })).status).toBe(409);
  });
  it('keeps the admin API behind the admin role', async () => {
    expect((await call('GET', '/admin/stats')).status).toBe(401);
    expect((await call('GET', '/admin/stats', undefined, shopperToken)).status).toBe(403);
    expect((await call('GET', '/admin/stats', undefined, 'not-a-token')).status).toBe(401);
    expect((await call('GET', '/admin/stats', undefined, adminToken)).status).toBe(200);
  });
});

describe('placing orders', () => {
  it('prices on the server, takes stock and lets a guest view it only with the key', async () => {
    const before = stockOf('v001');
    const r = await call<{ order: Order }>('POST', '/orders', { ...checkout, items: [{ productId: 'v001', quantity: 2, price: 1 }] });
    expect(r.status).toBe(201);
    const o = r.body.order;
    expect(o.totals).toMatchObject({ subtotal: 1798, shipping: 349, total: 2147 });
    expect(o.paymentLabel).toContain('4242');
    expect(o.customerId).toBeNull();
    expect(stockOf('v001')).toBe(before - 2);
    expect((await call('GET', `/orders/${o.id}`)).status).toBe(404);
    expect((await call('GET', `/orders/${o.id}?key=wrong`)).status).toBe(404);
    expect((await call('GET', `/orders/${o.id}?key=${o.accessKey}`)).status).toBe(200);
    expect((await call('GET', `/orders/${o.id}`, undefined, shopperToken)).status).toBe(404); // someone else's order
  });
  it('rejects sold-out items, over-limit quantities, unknown products and bad codes', async () => {
    expect((await call('POST', '/orders', { ...checkout, items: [{ productId: 'v008', quantity: 1 }] })).status).toBe(409); // sold out
    expect((await call('POST', '/orders', { ...checkout, items: [{ productId: 'v001', quantity: 11 }] })).status).toBe(400);
    expect((await call('POST', '/orders', { ...checkout, items: [{ productId: 'nope', quantity: 1 }] })).status).toBe(409);
    expect((await call('POST', '/orders', { ...checkout, items: [{ productId: 'v001', quantity: 1 }], couponCode: 'SUMMER20' })).status).toBe(400);
    expect((await call('POST', '/orders', { ...checkout, ageConfirm: false, items: [{ productId: 'v001', quantity: 1 }] })).status).toBe(400);
  });
  it('applies a valid code and lets the owner cancel, restoring stock', async () => {
    const before = stockOf('v024');
    const r = await call<{ order: Order }>('POST', '/orders', { ...checkout, items: [{ productId: 'v024', quantity: 10 }], couponCode: 'welcome10', saveAddress: true }, shopperToken);
    expect(r.status).toBe(201);
    expect(r.body.order.couponCode).toBe('WELCOME10');
    expect(r.body.order.totals.couponDiscount).toBe(Math.round(r.body.order.totals.subtotal * 0.1));
    expect(stockOf('v024')).toBe(before - 10);
    const mine = await call<{ orders: Order[] }>('GET', '/orders', undefined, shopperToken);
    expect(mine.body.orders.some((o) => o.id === r.body.order.id)).toBe(true);
    const c = await call<{ order: Order }>('POST', `/orders/${r.body.order.id}/cancel`, {}, shopperToken);
    expect(c.body.order.status).toBe('cancelled');
    expect(c.body.order.paymentStatus).toBe('refunded');
    expect(stockOf('v024')).toBe(before);
    expect((await call('POST', `/orders/${r.body.order.id}/cancel`, {}, shopperToken)).status).toBe(409);
  });
  it('never sells more than the stock on hand', async () => {
    db.prepare('UPDATE products SET stock = 3 WHERE id = ?').run('v002');
    const results = await Promise.all([1, 2, 3].map(() => call('POST', '/orders', { ...checkout, items: [{ productId: 'v002', quantity: 2 }] })));
    expect(results.filter((r) => r.status === 201)).toHaveLength(1);
    expect(stockOf('v002')).toBe(1);
  });
});

describe('admin', () => {
  it('reports dashboard stats', async () => {
    const r = await call<{ current: { revenue: number; orders: number }; daily: unknown[]; byCategory: unknown[] }>('GET', '/admin/stats?days=30', undefined, adminToken);
    expect(r.body.daily).toHaveLength(30);
    expect(r.body.byCategory).toHaveLength(6);
    expect(r.body.current.orders).toBeGreaterThan(0);
  });
  it('moves orders through allowed statuses only', async () => {
    const o = (await call<{ order: Order }>('POST', '/orders', { ...checkout, items: [{ productId: 'v010', quantity: 1 }] })).body.order;
    expect((await call('PATCH', `/admin/orders/${o.id}`, { status: 'delivered' }, adminToken)).status).toBe(409);
    const d = await call<{ order: Order; nextStatuses: string[] }>('PATCH', `/admin/orders/${o.id}`, { status: 'dispatched', note: 'Royal Mail TT123' }, adminToken);
    expect(d.body.order.status).toBe('dispatched');
    expect(d.body.nextStatuses).toEqual(['out_for_delivery', 'delivered']);
    expect(d.body.order.events?.some((e) => e.note === 'Royal Mail TT123')).toBe(true);
    const csv = await fetch(`${base}/admin/orders.csv?q=${o.number}`, { headers: { Authorization: `Bearer ${adminToken}` } });
    expect(await csv.text()).toContain(o.number);
  });
  it('edits products without clobbering live stock, and logs stock adjustments', async () => {
    const { product } = (await call<{ product: Product }>('GET', '/admin/products/v003', undefined, adminToken)).body;
    const live = stockOf('v003');
    const { id: _i, slug: _s, rating: _r, reviewCount: _c, sold: _d, createdAt: _a, ...input } = product;
    const r = await call<{ product: Product }>('PUT', '/admin/products/v003', { ...input, price: 999, wasPrice: 1199, stock: 0 }, adminToken);
    expect(r.status).toBe(200);
    expect(r.body.product.price).toBe(999);
    expect(stockOf('v003')).toBe(live);
    expect((await call('POST', '/admin/products/v003/stock', { delta: -(live + 1), reason: 'count' }, adminToken)).status).toBe(400);
    const s = await call<{ product: Product }>('POST', '/admin/products/v003/stock', { delta: 25, reason: 'delivery', note: 'PO 77' }, adminToken);
    expect(s.body.product.stock).toBe(live + 25);
    const log = await call<{ inventoryLog: { delta: number }[] }>('GET', '/admin/products/v003', undefined, adminToken);
    expect(log.body.inventoryLog[0].delta).toBe(25);
    expect((await call('DELETE', '/admin/products/v001', undefined, adminToken)).status).toBe(409); // has orders
  });
  it('hides products from the shop', async () => {
    const { product } = (await call<{ product: Product }>('GET', '/admin/products/v005', undefined, adminToken)).body;
    const { id: _i, slug: _s, rating: _r, reviewCount: _c, sold: _d, createdAt: _a, ...input } = product;
    await call('PUT', '/admin/products/v005', { ...input, active: false }, adminToken);
    const cat = await call<{ products: Product[] }>('GET', '/catalog');
    expect(cat.body.products.some((p) => p.id === 'v005')).toBe(false);
    expect((await call('POST', '/orders', { ...checkout, items: [{ productId: 'v005', quantity: 1 }] })).status).toBe(409);
  });
  it('manages promo codes and moderates reviews', async () => {
    const c = await call('POST', '/admin/coupons', { code: 'flash30', type: 'percent', value: 30, minSubtotal: 0, description: '30% off today', expiresAt: '2030-01-01', active: true }, adminToken);
    expect(c.status).toBe(201);
    expect((await call('POST', '/coupons/validate', { code: 'FLASH30', subtotal: 1000 })).status).toBe(200);
    await call('PUT', '/admin/coupons/FLASH30', { type: 'percent', value: 30, minSubtotal: 0, description: '30% off today', expiresAt: '2030-01-01', active: false }, adminToken);
    expect((await call('POST', '/coupons/validate', { code: 'FLASH30', subtotal: 1000 })).status).toBe(400);

    const before = (await call<{ reviews: { id: string }[] }>('GET', '/products/v001/reviews')).body.reviews;
    await call('PATCH', `/admin/reviews/${before[0].id}`, { status: 'hidden' }, adminToken);
    const after = (await call<{ reviews: { id: string }[] }>('GET', '/products/v001/reviews')).body.reviews;
    expect(after).toHaveLength(before.length - 1);
  });
  it('stops admins removing their own access', async () => {
    expect((await call('PATCH', '/admin/customers/u-admin', { role: 'customer' }, adminToken)).status).toBe(400);
  });
});

describe('store settings', () => {
  const PNG = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=';
  const input = { storeName: 'Cloud Nine Vapes', tagline: 'Fresh drops weekly', aboutText: '', footerText: '', contactName: 'Priya', email: 'help@cloudnine.test', phone: '0113 496 0001', whatsapp: '', openingHours: 'Mon–Fri 9–5', addressLine1: '1 Market St', addressLine2: '', city: 'Leeds', postcode: 'LS1 6DT', country: 'United Kingdom', companyName: 'Cloud Nine Ltd', companyNumber: '01234567', vatNumber: '', instagram: 'https://instagram.com/cloudnine', facebook: '', tiktok: '' };

  it('starts with defaults and is public to read', async () => {
    const r = await call<{ settings: { storeName: string; logoUrl: string } }>('GET', '/settings');
    expect(r.status).toBe(200);
    expect(r.body.settings.storeName).toBe('Vape Store');
    expect(r.body.settings.logoUrl).toBe('');
  });

  it('only admins can change settings, and input is validated', async () => {
    expect((await call('PUT', '/admin/settings', input)).status).toBe(401);
    expect((await call('PUT', '/admin/settings', input, shopperToken)).status).toBe(403);
    const bad = await call('PUT', '/admin/settings', { ...input, storeName: '', email: 'nope', instagram: 'javascript:alert(1)' }, adminToken);
    expect(bad.status).toBe(400);
    expect(Object.keys(bad.body.fields ?? {})).toEqual(expect.arrayContaining(['storeName', 'email', 'instagram']));
    expect((await call('PUT', '/admin/settings', { ...input, logo: 'data:text/html;base64,PHNjcmlwdD4=' }, adminToken)).status).toBe(400);
  });

  it('saves details and serves the uploaded logo as an image', async () => {
    const saved = await call<{ settings: { storeName: string; logoUrl: string; city: string } }>('PUT', '/admin/settings', { ...input, logo: PNG }, adminToken);
    expect(saved.status).toBe(200);
    expect(saved.body.settings).toMatchObject({ storeName: 'Cloud Nine Vapes', city: 'Leeds' });
    expect(saved.body.settings.logoUrl).toMatch(/^\/api\/settings\/logo\?v=/);

    const pub = (await call<{ settings: { storeName: string } }>('GET', '/settings')).body.settings;
    expect(pub.storeName).toBe('Cloud Nine Vapes');

    const img = await fetch(`${base}/settings/logo`);
    expect(img.status).toBe(200);
    expect(img.headers.get('content-type')).toBe('image/png');

    // Saving without `logo` keeps it; '' removes it.
    expect((await call<{ settings: { logoUrl: string } }>('PUT', '/admin/settings', { ...input, tagline: 'x' }, adminToken)).body.settings.logoUrl).not.toBe('');
    expect((await call<{ settings: { logoUrl: string } }>('PUT', '/admin/settings', { ...input, logo: '' }, adminToken)).body.settings.logoUrl).toBe('');
    expect((await fetch(`${base}/settings/logo`)).status).toBe(404);
  });
});

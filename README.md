# Cherry Retail: vapes and sweets shop with admin dashboard

A B2C vape storefront, an admin dashboard at `/admin`, and a Node.js API backed by SQLite.

- **Frontend:** React 18, TypeScript, Vite, Tailwind, React Router, Zustand, React Hook Form + Zod, three.js.
- **Backend:** Node 22, Express, better-sqlite3, bcrypt, JWT, helmet and rate limiting.
- **Shared code:** pricing rules (`src/services/pricing.ts`) and validation schemas (`src/features/**/schemas.ts`) run in both the browser and the server, so the totals a shopper sees are recalculated by the server from database prices when the order is placed.

## Run it
```bash
npm install
npm run dev        # API on :4000 + web on http://localhost:5173 (Vite proxies /api)
npm test           # unit tests + API integration tests (in-memory SQLite)
npm run typecheck
npm run db:reset   # wipe server/data/store.db and re-seed the demo data
```

The database is created and seeded automatically on first start, at `server/data/store.db`. The seed adds 40 products, coupons, about 37 customers, reviews and around 420 orders over the last 120 days, so the dashboard has data to show.

### Production
```bash
npm run build
JWT_SECRET=<long random string> npm start   # serves the API and the built app on :4000
```
`npm start` refuses to run without `JWT_SECRET`. Other settings are `PORT`, `DB_PATH` and `JWT_TTL` (default `7d`).

## Try it
- **Age gate:** choose "Yes, I'm 18 or over".
- **Demo shopper:** `shopper@demo.shop` / `demo1234`. Has past orders and two saved addresses.
- **Admin:** `admin@demo.shop` / `admin1234` at `/admin/login`.
- **Promo codes:**
  - `WELCOME10`
  - `SAVE5` (needs £30+)
  - `FREEDEL`
  - `BUNDLE15` (needs £60+, expires 31 Dec 2026)
  - `SUMMER20` (expired)
- **Test card:** `4242 4242 4242 4242`, any future expiry, any CVC. Only the last 4 digits are sent to the server.

## Retail rules (`src/constants/pricing.ts`, integer pence)
- **Prices:** every price includes VAT at 20%. Receipts show the VAT included.
- **Delivery:** standard £3.49, free from £25. Next day £5.99.
- **Purchase limit:** 10 of any product per order.
- **Stock:** stock is checked and taken inside a database transaction. Cancelling an order puts the stock back and refunds a paid order.

## Admin dashboard (`/admin`)
- **Dashboard:**
  - Revenue, orders, average order value, gross profit and margin, items sold and new accounts, each compared with the previous period (7, 30 or 90 days).
  - A revenue-per-day chart and sales by category, each with a table view.
  - Top products, recent orders, the order pipeline and low-stock alerts.
- **Orders:**
  - Search, filter by status, and export to CSV.
  - Move an order processing → dispatched → out for delivery → delivered; illegal jumps are rejected.
  - Cancel orders, change payment status, add internal notes, and see a full activity log and per-order profit.
- **Products:**
  - Create and edit products, including price, "was" price, cost, badges, the 3D model colours and visibility.
  - Stock is changed only through logged adjustments (delivery, count, damage, return).
  - Products that appear on orders can be hidden but not deleted.
- **Customers:** spend and order history, addresses, marketing opt-in, and granting or removing admin access (admins can't remove their own).
- **Promo codes:** create, edit, pause and delete codes, and see how often each is used.
- **Reviews:** hide, publish or delete reviews, filtered by rating.

## API overview
| Area | Endpoints |
|---|---|
| Catalogue | `GET /api/catalog`, `GET /api/products/:id`, `GET/POST /api/products/:id/reviews`, `GET /api/coupons/public`, `POST /api/coupons/validate`, `POST /api/newsletter` |
| Auth & account | `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me`, `PATCH /api/account`, `POST /api/account/password`, `/api/account/addresses[/:id[/default]]` |
| Orders | `POST /api/orders` (guest or signed in), `GET /api/orders`, `GET /api/orders/:id` (owner, admin, or `?key=` from the confirmation link), `POST /api/orders/:id/cancel` |
| Admin (role `admin`) | `GET /api/admin/stats?days=`, `/api/admin/products[/:id[/stock]]`, `/api/admin/orders[/:id]`, `GET /api/admin/orders.csv`, `/api/admin/customers[/:id]`, `/api/admin/coupons[/:code]`, `/api/admin/reviews[/:id]`, `GET /api/admin/newsletter` |

## Security notes
- **Passwords:** hashed with bcrypt.
- **Sessions:** JWTs, with the user's role re-read from the database on every request, so removing admin access takes effect immediately.
- **Server-owned data:** prices, totals, stock, coupon validity and the "verified buyer" flag are all decided on the server.
- **Cost prices:** never sent to shoppers.
- **Rate limits:** sign-in, registration, order placement, reviews and coupon checks are rate limited.
- **Headers:** helmet sets a strict Content Security Policy.
- **Token storage:** the JWT is kept in `localStorage`. For a real launch, consider httpOnly cookies with CSRF protection, email verification, and a real payment provider.

## Structure
```
server/
  index.ts        start-up (opens DB, seeds, listens)
  app.ts          Express app (also used by tests)
  db.ts           SQLite schema and row mappers
  seed.ts         demo data
  auth.ts         bcrypt, JWT, requireUser / requireAdmin
  routes/         catalog, account, orders, admin
  services/       order placement and status changes (transactions)
  __tests__/      API integration tests
src/
  services/api/   fetch client
  store/          Zustand: catalog, auth (token only persisted), cart, favourites, session, ui
  pages/store, pages/account, pages/auth   storefront
  pages/admin, layouts/AdminLayout, components/admin   admin dashboard (separate lazy chunk)
  data/           taxonomy (categories, brands), seed catalogue, coupons, content
```

## Compliance notes
- **Age checks:** the 18+ gate on entry, date-of-birth checks at registration, 18+ confirmation at checkout, and "ID checked on delivery" messaging.
- **Nicotine warning:** shown site-wide and on nicotine products.
- **No disposables:** the catalogue has no single-use vapes (banned in the UK since 1 June 2025).
- **Fictional brands:** all brands are made up. Have a compliance professional review the site before using it in production.

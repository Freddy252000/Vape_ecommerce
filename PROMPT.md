# Prompt: Vape Wholesale e-commerce website (customer-facing, vape products only)

Act as a senior React developer, e-commerce architect and UI/UX designer. Build a complete, polished, fully working **B2B vape wholesale** storefront for UK and Irish retailers. Frontend only, with mock data as the backend. Customer-facing site only: no admin dashboard.

## Stack
React 18, TypeScript (strict), Vite, Tailwind CSS, React Router, Zustand (persisted to localStorage), React Hook Form + Zod, Lucide icons, React Hot Toast, three.js for 3D. Vitest for unit tests. No real backend, APIs or payment providers.

## Products: vapes only
Stock **only vape products**, no other merchandise. Six categories:
1. **Ready-to-Vape kits**: rechargeable, refillable prefilled devices (the UK banned single-use disposables on 1 June 2025, so do not list disposables).
2. **Prefilled pods** (2-packs for those kits).
3. **Pod kits** (refillable hardware).
4. **Nic salt e-liquids** (10ml, max 20mg/ml).
5. **Shortfills** (100ml, 0mg).
6. **Coils** (5-packs).

~40 products across ~8 fictional brands (no real trademarks). Every product has: name, brand, flavour and flavour notes, a written description, highlights, a specs table, nicotine type and strength, pack size, trade price (ex VAT), optional previous price for deals, RRP (inc VAT), retailer margin, rating and review count, stock, units sold, SKU, valid EAN-13 barcode, badges (Best seller / New arrival / Top rated / Deal). Keep all data in separate TypeScript files, never inside components.

## 3D product models
Every product is shown as a **3D model** generated in code with three.js (no asset files): a ready-to-vape device, a pod pack, a pod kit, a 10ml bottle, a 100ml shortfill bottle and a coil pack. Each model carries a printed label with brand, flavour and spec, and the UK nicotine warning band on nicotine products. Product cards and lists use snapshots rendered by a single shared off-screen WebGL renderer. The product page has an interactive viewer: drag to rotate, pinch or scroll to zoom, auto-spin, pause and reset. The homepage hero has a 3D cloud mascot in sunglasses. Degrade gracefully: icon fallback without WebGL, freeze animation or render on demand on slow devices, pause off-screen canvases, and offer a "lite" switch (`localStorage vw:lite = 1`).

## Design (match the reference image)
Dark navy-to-purple gradient background; italic gradient "VAPE" wordmark over a winged "WHOLESALE" line; tagline "Bigger orders. Better prices. More profit."; a glowing "Wholesale pricing for retailers & businesses" banner with a lime "Save more. Stock more." button; "Shop by category ✨" tiles; white product cards with coloured corner ribbons, flavour in blue, a lime "Wholesale price" tag, large green price with struck RRP or previous price, and a purple "Add to order" button; an "Order more. Save more!" tiers banner; and an app-style bottom tab bar on phones (Home, Deals, Orders, Favourites, Account). Condensed uppercase display type (Barlow Condensed), Barlow for body text. Mobile-first and fully responsive, with no horizontal scrolling at 320px.

## Cart controls on every card (required)
Before adding: **Add to order**. After adding, the button becomes a **− qty +** stepper (the quantity is typeable) plus a **View cart** button that opens the cart drawer. − at 1 removes the line. The same controls appear in quick view, on the product page (with 10 / 50 / 100 quick picks and +10 / +50 / +100), in the cart drawer and on the cart page.

## Wholesale rules (centralised, integer pence)
- Quantity tiers per line: 1–9 list price, 10+ 5% off, 50+ 10% off, 100+ 15% off. Show the tier table on the product page, tier tags in the cart, and "add N more for X% off" nudges.
- Prices ex VAT; VAT 20% added at checkout. Show retailer margin at RRP.
- Minimum order £50 ex VAT; standard tracked delivery £6.95, free from £150 ex VAT; next-day £12.95.
- Trade codes with minimums and expiry: TRADE10, FIRST25, FREEDEL, BULK15, plus an expired one.
- Never allow more than available stock; placing an order reduces stock and cancelling restores it.

## Compliance
- 18+ age gate on first visit; nothing from the catalogue renders until it's confirmed.
- UK nicotine warning bar site-wide and on nicotine product pages.
- Checkout requires confirming 18+ and buying for resale.
- Note TPD limits, MHRA notification and Challenge 25 in content.

## Pages and routes
`/`, `/shop` (search, category, brand, nicotine type, price range, in stock, deals; 7 sorts including highest margin; pagination; filters in the URL; mobile filter drawer), `/category/:slug`, `/deals`, `/product/:id` (3D viewer, tiers, specs, reviews with a form, "goes well with", recently viewed), `/cart`, `/checkout` (business name, contact, PO reference, UK postcode / Eircode validation, saved addresses, delivery speed, simulated card / 30-day invoice / bank transfer / PayPal; never store card numbers), `/order-confirmation/:id`, `/wholesale-tiers`, `/favourites`, `/login`, `/register` (trade account: company, optional VAT number, 18+ confirmation), `/account` (business details, password, addresses), `/orders` (search by order number, PO or product; status filter), `/orders/:id` (timeline, cancel while processing, reorder), `/faq`, `/delivery`, `/returns`, `/privacy`, `/terms`, and a 404 page.

Also include: header search with suggestions and keyboard navigation, quick view, toasts, confirmation dialogs, loading skeletons, empty states, a seeded demo trade account with past orders, and accessible labels throughout.

## Testing before delivery
Run the TypeScript checks, unit tests for pricing, tiers, VAT, delivery, codes, catalogue rules, postcodes and order building, and the production build. Then test every route in a real browser: the age gate, the card stepper and View cart, tier nudges, the minimum order, checkout validation and order placement, sign-in, order search, reorder, and mobile widths from 320px. Fix everything found.

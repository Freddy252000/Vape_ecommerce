# Vape Wholesale: B2B vape storefront (demo)

A complete customer-facing wholesale store for vape products only. It uses React 18, TypeScript, Vite, Tailwind, React Router, Zustand, React Hook Form + Zod and three.js. All data is mock data, and baskets, accounts, orders and favourites are saved in `localStorage`. The full specification is in `PROMPT.md`.

## Run it
```bash
npm install
npm run dev            # http://localhost:5173
npm run typecheck
npm test               # Vitest: pricing, tiers, VAT, codes, catalogue rules, checkout
npm run build          # dist/ (configure your host to serve index.html for unknown paths)
npm run build:preview  # dist-preview/index.html, one self-contained file
```

## Try it
- **Age gate:** choose "Yes, I'm 18 or over".
- **Demo trade account:** `trade@demo.shop` / `demo1234`, with past orders, PO numbers and two delivery addresses.
- **Trade codes:** `TRADE10`, `FIRST25` (needs £250+), `FREEDEL`, `BULK15` (needs £1,000+, expires 31 Dec 2026), `SUMMER20` (expired).
- **Test card:** `4242 4242 4242 4242`, any future expiry, any CVC. Only the last four digits are kept.
- **Stock limits to try:** low stock on `v006`, `v014` and `v038`; sold out on `v008` and `v021`.
- **Lite mode:** run `localStorage.setItem('vw:lite','1')` in the browser console, then reload, to turn off 3D.

## Rules (all in `src/services/pricing.ts`, integer pence)
- **Tiers per line:** 10+ 5% off, 50+ 10% off, 100+ 15% off.
- **VAT:** 20%, added on goods after discounts plus delivery.
- **Minimum order:** £50 ex VAT.
- **Delivery:** standard £6.95, free from £150 ex VAT. Next day £12.95.

## 3D
- **Models:** `src/three/models.ts` builds every product type in code, with printed labels drawn on a canvas, so there are no asset files to manage.
- **Thumbnails:** `src/three/thumbnails.ts` renders product images with one shared WebGL context.
- **Viewer:** `ProductViewer3D` is the interactive viewer on the product page.
- **Slow devices:** pages fall back to icons without WebGL. If frames are slow, the viewer renders only while you drag and the mascot holds still.
- **New products:** to add one, give it a `model: { kind, body, accent, liquid }` in `src/data/catalog.ts`.

## Compliance notes
- **Age gate:** nothing from the catalogue renders until 18+ is confirmed.
- **Nicotine warning:** shown site-wide and on nicotine products.
- **Checkout:** customers must confirm they are 18+ and buying for resale.
- **No disposables:** single-use vapes have been banned in the UK since 1 June 2025, so the catalogue uses rechargeable Ready-to-Vape kits instead.
- **Brands are fictional.** Have a compliance professional review anything before using it in production.

## Structure
```
src/
  app/          router and App
  three/        3D models, studio scene, thumbnail renderer
  data/         catalogue (products, categories, brands), coupons, customers, orders, reviews, content
  services/     pricing, repositories, storage
  store/        Zustand stores (cart, favourites, session/age, orders, auth, inventory, reviews, ui)
  features/     cart hooks, checkout schemas and order builder, shop URL params, reviews
  components/   ui, forms, product (card, 3D viewer, quick view), cart, common (header, bottom nav, age gate)
  layouts/      StoreLayout, RequireAuth
  pages/        store/, auth/, account/
  __tests__/    unit tests
```

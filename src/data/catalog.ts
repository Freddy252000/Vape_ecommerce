import type { Brand, Category, ModelKind, NicType, Product } from '@/types';

export const categories: Category[] = [
  { slug: 'ready-to-vape', name: 'Ready-to-Vape', short: 'Ready-to-Vape', tagline: '120+ flavours', description: 'Rechargeable, refillable prefilled kits: the legal replacement for single-use disposables.', model: { kind: 'stick', body: '#f472b6', accent: '#f9a8d4', liquid: '#f0abfc' } },
  { slug: 'prefilled-pods', name: 'Prefilled Pods', short: 'Prefilled Pods', tagline: 'Click & vape', description: 'Replacement 2ml pods for ready-to-vape kits. Keep the device, swap the flavour.', model: { kind: 'pods', body: '#38bdf8', accent: '#0f172a', liquid: '#7dd3fc' } },
  { slug: 'pod-kits', name: 'Pod Kits', short: 'Pod Kits', tagline: 'All systems', description: 'Refillable pod devices for nic salts and freebase liquids, from pocket MTL to sub-ohm.', model: { kind: 'podkit', body: '#1f2937', accent: '#22d3ee', liquid: '#67e8f9' } },
  { slug: 'nic-salts', name: 'Nic Salt E-Liquids', short: 'Nic Salts', tagline: 'Top brands', description: '10ml nicotine salt e-liquids in 10mg and 20mg, TPD compliant.', model: { kind: 'bottle', body: '#8b5cf6', accent: '#a3e635', liquid: '#a3e635' } },
  { slug: 'shortfills', name: 'Shortfills', short: 'Shortfills', tagline: '50ml & 100ml', description: 'Nicotine-free 100ml shortfills with space for nicotine shots.', model: { kind: 'chubby', body: '#f97316', accent: '#fde047', liquid: '#fdba74' } },
  { slug: 'coils', name: 'Coils', short: 'Coils', tagline: 'High performance', description: 'Mesh and regular coils in 5-packs for the most popular tanks and pod kits.', model: { kind: 'coil', body: '#cbd5e1', accent: '#7c3aed' } },
];

export const brands: Brand[] = [
  { id: 'cloudburst', name: 'Cloudburst', tagline: 'Big flavour, little device' },
  { id: 'vaporix', name: 'Vaporix', tagline: 'Pod hardware, engineered' },
  { id: 'nimbus', name: 'Nimbus Labs', tagline: 'Small-batch nic salts' },
  { id: 'haze', name: 'Haze & Co.', tagline: 'Dessert and bakery blends' },
  { id: 'kryo', name: 'Kryo', tagline: 'Ice-cold menthols' },
  { id: 'voltaic', name: 'Voltaic', tagline: 'Coils that last' },
  { id: 'drift', name: 'Drift', tagline: 'Fruit-forward shortfills' },
  { id: 'lumo', name: 'Lumo', tagline: 'Prefilled pods, done right' },
];

export const getCategory = (slug: string) => categories.find((c) => c.slug === slug);
export const getBrand = (id: string) => brands.find((b) => b.id === id);

/* ------------------------------------------------------------------ */

type Row = [name: string, brand: string, flavour: string, notes: string, body: string, accent: string, liquid: string,
  price: number, was: number, rrp: number, rating: number, reviews: number, stock: number, sold: number, age: number, extra?: Partial<Product>];

interface CatTemplate {
  kind: ModelKind;
  nicType: NicType;
  nicotine: string;
  meta: string;
  packSize: number;
  describe: (r: Row) => string;
  highlights: (r: Row) => string[];
  specs: (r: Row) => Record<string, string>;
}

const T: Record<string, CatTemplate> = {
  'ready-to-vape': {
    kind: 'stick', nicType: 'salt', nicotine: '20mg nic salt', meta: '2ml · 20mg · ~600 puffs', packSize: 1,
    describe: (r) => `${r[3]} A rechargeable ready-to-vape kit with a replaceable 2ml prefilled pod and a USB-C battery, so customers keep the device and swap pods. Fully compliant with UK TPD rules and the June 2025 single-use vape ban.`,
    highlights: () => ['Rechargeable USB-C battery, reusable device', 'Replaceable 2ml prefilled pod', 'Up to 600 puffs per pod', 'Display-ready retail box with tamper seal'],
    specs: () => ({ Capacity: '2ml prefilled pod', Nicotine: '20mg/ml nic salt', Battery: '550mAh, USB-C', Puffs: 'Up to 600 per pod', Draw: 'Auto (draw-activated)', Compliance: 'UK TPD, MHRA notified' }),
  },
  'prefilled-pods': {
    kind: 'pods', nicType: 'salt', nicotine: '20mg nic salt', meta: '2 × 2ml · 20mg', packSize: 2,
    describe: (r) => `${r[3]} Two 2ml prefilled pods per pack that click straight into the matching ready-to-vape kit. Leak-resistant silicone seals and a fresh mesh coil in every pod.`,
    highlights: () => ['2 pods per pack', 'Mesh coil in every pod for consistent flavour', 'Click-in magnetic fit', 'Recyclable pod shells'],
    specs: (r) => ({ 'Pack size': '2 pods', Capacity: '2ml per pod', Nicotine: '20mg/ml nic salt', Coil: '1.0Ω mesh', Compatibility: `${brandName(r[1])} Reload kits` }),
  },
  'pod-kits': {
    kind: 'podkit', nicType: 'none', nicotine: 'Hardware', meta: '1000mAh · 2ml · USB-C', packSize: 1,
    describe: (r) => `${r[3]} A refillable pod kit with adjustable airflow, a side-fill pod and fast USB-C charging. Works with nic salts and freebase liquids, so it suits customers moving on from ready-to-vape kits.`,
    highlights: () => ['Adjustable airflow, MTL to restricted DL', 'Side-fill 2ml pod with viewing window', 'Fast USB-C charging', 'Two pods included in the box'],
    specs: () => ({ Battery: '1000mAh internal', Capacity: '2ml refillable pod', Output: '5–25W', Coils: '0.8Ω and 1.2Ω included', Charging: 'USB-C, 1A', Activation: 'Button and draw' }),
  },
  'nic-salts': {
    kind: 'bottle', nicType: 'salt', nicotine: '20mg nic salt', meta: '10ml · 20mg', packSize: 1,
    describe: (r) => `${r[3]} A 50/50 VG/PG nicotine salt e-liquid that hits smoothly at higher strengths, made for pod kits and ready-to-vape refills. Child-resistant cap and tamper-evident seal.`,
    highlights: () => ['50/50 VG/PG for pod kits', 'Smooth nic salt throat hit', 'Child-resistant, tamper-evident cap', 'Made in the UK'],
    specs: () => ({ Volume: '10ml', Nicotine: '20mg/ml nic salt', Ratio: '50/50 VG/PG', 'Best for': 'Pod kits, MTL', Origin: 'United Kingdom', Compliance: 'UK TPD, MHRA notified' }),
  },
  shortfills: {
    kind: 'chubby', nicType: 'none', nicotine: '0mg (shortfill)', meta: '100ml · 0mg · 70/30', packSize: 1,
    describe: (r) => `${r[3]} A 100ml high-VG shortfill in a 120ml bottle, leaving space for up to two nicotine shots. Big cloud production for sub-ohm tanks.`,
    highlights: () => ['100ml in a 120ml bottle', 'Room for two 10ml nic shots (up to 3mg)', '70/30 VG/PG for sub-ohm', 'Nicotine-free as sold'],
    specs: () => ({ Volume: '100ml in 120ml bottle', Nicotine: '0mg (add shots)', Ratio: '70/30 VG/PG', 'Best for': 'Sub-ohm tanks', Origin: 'United Kingdom' }),
  },
  coils: {
    kind: 'coil', nicType: 'none', nicotine: 'Hardware', meta: '5 pack · mesh', packSize: 5,
    describe: (r) => `${r[3]} Organic cotton and stainless mesh for even heating and longer life. Sold in retail-ready 5-packs.`,
    highlights: () => ['5 coils per pack', 'Organic Japanese cotton', 'Kanthal or stainless mesh', 'Retail-ready hang pack'],
    specs: (r) => ({ 'Pack size': '5 coils', Resistance: r[0].match(/\d\.\d+Ω/)?.[0] ?? '0.4Ω', Material: 'Stainless mesh', Wick: 'Organic cotton', Range: r[0].includes('0.15') ? '60–80W' : '25–40W' }),
  },
};

const brandName = (id: string) => brands.find((b) => b.id === id)?.name ?? id;

const rows: Record<string, Row[]> = {
  'ready-to-vape': [
    ['Cloudburst Reload 600: Blue Razz Lemonade', 'cloudburst', 'Blue Razz Lemonade', 'Tangy blue raspberry over sharp, fizzy lemonade.', '#2563eb', '#a3e635', '#60a5fa', 4.25, 4.95, 8.99, 4.8, 2140, 3200, 18400, 120, { tags: ['best-seller'] }],
    ['Cloudburst Reload 600: Watermelon Ice', 'cloudburst', 'Watermelon Ice', 'Juicy watermelon finished with a clean menthol chill.', '#ef4444', '#22c55e', '#fb7185', 4.25, 0, 8.99, 4.7, 1880, 2800, 16100, 160],
    ['Cloudburst Reload 600: Grape Burst', 'cloudburst', 'Grape Burst', 'Deep, sweet red grape like a grape soda.', '#7c3aed', '#c084fc', '#a855f7', 4.25, 0, 8.99, 4.6, 1310, 2100, 11200, 90],
    ['Lumo Bar Kit: Strawberry Kiwi', 'lumo', 'Strawberry Kiwi', 'Ripe strawberry with a tart green kiwi edge.', '#f43f5e', '#84cc16', '#fda4af', 4.45, 4.95, 9.49, 4.6, 960, 1650, 7400, 40],
    ['Lumo Bar Kit: Mango Ice', 'lumo', 'Mango Ice', 'Sun-ripe Alphonso mango with a cool exhale.', '#f59e0b', '#fde68a', '#fcd34d', 4.45, 0, 9.49, 4.5, 820, 1400, 6300, 70],
    ['Kryo Frost Kit: Arctic Mint', 'kryo', 'Arctic Mint', 'Peppermint and spearmint with a hard koolada blast.', '#0ea5e9', '#e0f2fe', '#bae6fd', 3.95, 0, 7.99, 4.4, 540, 18, 3900, 200],
    ['Kryo Frost Kit: Cherry Cola', 'kryo', 'Cherry Cola', 'Cola nut and black cherry over crushed ice.', '#991b1b', '#fca5a5', '#f87171', 3.95, 0, 7.99, 4.3, 410, 900, 2600, 12, { tags: ['new'] }],
    ['Cloudburst Reload 600: Pink Lemonade', 'cloudburst', 'Pink Lemonade', 'Raspberry pink lemonade, sweet and sharp in equal measure.', '#ec4899', '#fde047', '#f9a8d4', 4.25, 0, 8.99, 4.7, 1120, 0, 9900, 210],
  ],
  'prefilled-pods': [
    ['Cloudburst Reload Pods: Blue Razz Lemonade (2 pack)', 'cloudburst', 'Blue Razz Lemonade', 'The best-selling flavour as a refill.', '#3b82f6', '#111827', '#60a5fa', 3.45, 0, 5.99, 4.7, 1520, 4100, 14800, 110],
    ['Cloudburst Reload Pods: Watermelon Ice (2 pack)', 'cloudburst', 'Watermelon Ice', 'Watermelon and menthol, refill edition.', '#f43f5e', '#111827', '#fb7185', 3.45, 0, 5.99, 4.6, 1210, 3600, 12100, 140],
    ['Lumo Pods: Strawberry Kiwi (2 pack)', 'lumo', 'Strawberry Kiwi', 'Strawberry and kiwi for Lumo Bar kits.', '#fb7185', '#1f2937', '#fda4af', 3.65, 0, 6.49, 4.5, 640, 2200, 5200, 35],
    ['Lumo Pods: Mixed Berry (2 pack)', 'lumo', 'Mixed Berry', 'Blackberry, blueberry and raspberry, jammy and full.', '#6d28d9', '#1f2937', '#a78bfa', 3.25, 3.65, 6.49, 4.4, 480, 1900, 4100, 60, { tags: ['deal'] }],
    ['Kryo Frost Pods: Arctic Mint (2 pack)', 'kryo', 'Arctic Mint', 'Twin-mint menthol refill for Kryo Frost kits.', '#38bdf8', '#0f172a', '#bae6fd', 3.15, 0, 5.49, 4.3, 360, 1400, 2900, 190],
    ['Kryo Frost Pods: Cherry Cola (2 pack)', 'kryo', 'Cherry Cola', 'Cherry cola refill, just launched.', '#b91c1c', '#0f172a', '#f87171', 3.15, 0, 5.49, 4.2, 120, 1100, 640, 9, { tags: ['new'] }],
    ['Lumo Pods: Mango Ice (2 pack)', 'lumo', 'Mango Ice', 'Iced mango refill for Lumo Bar kits.', '#f59e0b', '#1f2937', '#fcd34d', 3.65, 0, 6.49, 4.5, 590, 22, 4700, 75],
  ],
  'pod-kits': [
    ['Vaporix Nova 2 Pod Kit: Lime Neon', 'vaporix', 'Lime Neon', 'Our best-selling refillable pod kit.', '#1f2937', '#a3e635', '#bef264', 14.95, 18.49, 29.99, 4.8, 1640, 640, 6200, 80, { tags: ['top-rated'] }],
    ['Vaporix Nova 2 Pod Kit: Cosmic Purple', 'vaporix', 'Cosmic Purple', 'Nova 2 in a deep metallic purple.', '#4c1d95', '#c084fc', '#d8b4fe', 14.95, 18.49, 29.99, 4.8, 1210, 520, 4800, 80],
    ['Vaporix Nova 2 Pod Kit: Ice Blue', 'vaporix', 'Ice Blue', 'Nova 2 in frosted ice blue.', '#0e7490', '#67e8f9', '#a5f3fc', 14.95, 18.49, 29.99, 4.7, 980, 14, 3900, 80],
    ['Vaporix Edge Mini Pod Kit: Graphite', 'vaporix', 'Graphite', 'The pocket-sized option at a starter price.', '#111827', '#f472b6', '#f9a8d4', 9.5, 0, 19.99, 4.4, 720, 900, 3100, 150],
    ['Cloudburst Drift Pro Pod Kit: Sunset', 'cloudburst', 'Sunset', 'A 25W kit with a colour display for customers who want more vapour.', '#ea580c', '#fde047', '#fdba74', 21.5, 0, 39.99, 4.6, 430, 260, 1400, 22, { tags: ['new'] }],
    ['Kryo Pulse Pod Kit: Frost White', 'kryo', 'Frost White', 'Clean white finish with a leather-feel back panel.', '#e5e7eb', '#38bdf8', '#7dd3fc', 12.75, 0, 24.99, 4.5, 510, 380, 2000, 60],
    ['Vaporix Edge Mini Pod Kit: Rose Gold', 'vaporix', 'Rose Gold', 'The Edge Mini in brushed rose gold.', '#b76e79', '#fde2e4', '#fecdd3', 9.5, 0, 19.99, 4.4, 650, 0, 2800, 150],
  ],
  'nic-salts': [
    ['Nimbus Salts: Asap Grape 10ml', 'nimbus', 'Asap Grape', 'Grape candy and blackcurrant with a sherbet finish.', '#7c3aed', '#a3e635', '#a855f7', 1.75, 2.15, 3.99, 4.7, 2010, 9800, 31200, 100, { tags: ['best-seller'] }],
    ['Nimbus Salts: Lemon Tart 10ml', 'nimbus', 'Lemon Tart', 'Zesty lemon curd in a buttery pastry case.', '#facc15', '#7c3aed', '#fde047', 1.75, 0, 3.99, 4.6, 1430, 7200, 21400, 130],
    ['Nimbus Salts: Blue Slush 10ml', 'nimbus', 'Blue Slush', 'Blue raspberry slushie with an icy finish.', '#2563eb', '#f472b6', '#60a5fa', 1.75, 0, 3.99, 4.5, 1180, 6100, 17300, 70],
    ['Haze & Co. Salts: Custard Crumble 10ml', 'haze', 'Custard Crumble', 'Vanilla custard poured over an apple crumble.', '#fbbf24', '#78350f', '#fde68a', 1.95, 0, 4.49, 4.6, 880, 4100, 9800, 160],
    ['Haze & Co. Salts: Tobacco Gold 10ml', 'haze', 'Tobacco Gold', 'Smooth Virginia tobacco with a hint of caramel.', '#92400e', '#fcd34d', '#d97706', 1.95, 0, 4.49, 4.4, 610, 3300, 7600, 220],
    ['Kryo Salts: Menthol Freeze 10ml', 'kryo', 'Menthol Freeze', 'Pure menthol at full chill.', '#0284c7', '#e0f2fe', '#7dd3fc', 1.45, 1.75, 3.49, 4.3, 520, 5200, 8800, 190, { tags: ['deal'] }],
    ['Nimbus Salts: Peach Ice 10ml', 'nimbus', 'Peach Ice', 'Soft white peach and a light menthol lift.', '#fb923c', '#a3e635', '#fdba74', 1.75, 0, 3.99, 4.5, 330, 4800, 2100, 6, { tags: ['new'] }],
    ['Nimbus Salts: Cola Bottles 10ml', 'nimbus', 'Cola Bottles', 'Fizzy cola-bottle sweets, sugar-dusted.', '#7f1d1d', '#fca5a5', '#b91c1c', 1.75, 0, 3.99, 4.4, 700, 20, 6400, 140],
  ],
  shortfills: [
    ['Drift Shortfill: Tropical Storm 100ml', 'drift', 'Tropical Storm', 'Pineapple, passion fruit and guava over crushed ice.', '#f97316', '#fde047', '#fdba74', 6.95, 8.95, 16.99, 4.7, 760, 1200, 4600, 60, { tags: ['top-rated'] }],
    ['Drift Shortfill: Berry Blast 100ml', 'drift', 'Berry Blast', 'Blackcurrant, blueberry and raspberry, sweet and sharp.', '#7e22ce', '#f0abfc', '#c084fc', 6.95, 0, 16.99, 4.6, 610, 980, 3700, 110],
    ['Haze & Co.: Strawberry Cheesecake 100ml', 'haze', 'Strawberry Cheesecake', 'Baked vanilla cheesecake with strawberry compote.', '#fda4af', '#7c2d12', '#fecdd3', 7.45, 0, 17.99, 4.7, 540, 640, 2900, 190],
    ['Kryo Shortfill: Glacier Mint 100ml', 'kryo', 'Glacier Mint', 'Spearmint and eucalyptus, very cold.', '#06b6d4', '#ecfeff', '#a5f3fc', 5.5, 0, 12.99, 4.3, 310, 750, 1700, 240],
    ['Drift Shortfill: Mango Lassi 100ml', 'drift', 'Mango Lassi', 'Mango and cardamom yoghurt drink, smooth and creamy.', '#f59e0b', '#fffbeb', '#fde68a', 6.95, 0, 16.99, 4.5, 140, 820, 520, 11, { tags: ['new'] }],
  ],
  coils: [
    ['Voltaic Nova Mesh Coils 0.8Ω (5 pack)', 'voltaic', '', 'Replacement coils for the Vaporix Nova 2, tuned for nic salts.', '#cbd5e1', '#7c3aed', '#f5deb3', 6.25, 0, 11.99, 4.6, 1320, 2600, 9100, 150, { tags: ['best-seller'] }],
    ['Voltaic Nova Mesh Coils 1.2Ω (5 pack)', 'voltaic', '', 'Tighter MTL draw for Nova 2 at 20mg.', '#cbd5e1', '#0ea5e9', '#f5deb3', 6.25, 0, 11.99, 4.5, 860, 2100, 6200, 150],
    ['Voltaic Sub-Ohm Mesh Coils 0.15Ω (5 pack)', 'voltaic', '', 'High-wattage mesh for 100ml shortfill users.', '#94a3b8', '#ef4444', '#f5deb3', 9.5, 0, 16.99, 4.4, 410, 900, 2200, 210],
    ['Voltaic Edge Coils 0.6Ω (5 pack)', 'voltaic', '', 'For the Vaporix Edge Mini; balanced flavour and vapour.', '#d1d5db', '#a3e635', '#f5deb3', 5.25, 6.25, 9.99, 4.3, 380, 1500, 2500, 90, { tags: ['deal'] }],
    ['Voltaic Pulse Coils 0.4Ω (5 pack)', 'voltaic', '', 'Restricted-DL mesh coils for the Kryo Pulse.', '#e5e7eb', '#38bdf8', '#f5deb3', 6.75, 0, 12.49, 4.4, 220, 12, 980, 45],
  ],
};

const NOW = new Date('2026-11-16T12:00:00Z').getTime();
const slugify = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
const p2 = (n: number) => Math.round(n * 100);

function ean13(seed: number): string {
  const base = `50${String(6012 + (seed % 900)).padStart(4, '0')}${String(seed).padStart(6, '0')}`.slice(0, 12);
  const sum = base.split('').reduce((s, d, i) => s + Number(d) * (i % 2 ? 3 : 1), 0);
  return base + ((10 - (sum % 10)) % 10);
}

let n = 0;
export const products: Product[] = categories.flatMap((cat) =>
  rows[cat.slug].map((r) => {
    n += 1;
    const t = T[cat.slug];
    const [name, brand, flavour, , body, accent, liquid, price, was, rrp, rating, reviews, stock, sold, age, extra] = r;
    const strength = cat.slug === 'nic-salts' && /Tobacco|Custard/.test(name) ? '10mg' : '20mg';
    const p: Product = {
      id: `v${String(n).padStart(3, '0')}`,
      slug: slugify(name),
      name,
      brandId: brand,
      categorySlug: cat.slug,
      flavour: flavour || undefined,
      flavourNotes: r[3],
      nicType: t.nicType,
      nicotine: cat.slug === 'nic-salts' ? `${strength} nic salt` : t.nicotine,
      meta: cat.slug === 'nic-salts' ? `10ml · ${strength}` : cat.slug === 'coils' ? `5 pack · ${name.match(/\d\.\d+Ω/)?.[0] ?? ''} mesh` : t.meta,
      packSize: t.packSize,
      description: t.describe(r),
      highlights: t.highlights(r),
      specs: { ...t.specs(r), ...(cat.slug === 'nic-salts' ? { Nicotine: `${strength}/ml nic salt` } : {}) },
      price: p2(price),
      wasPrice: was && was > price ? p2(was) : undefined,
      rrp: p2(rrp),
      rating,
      reviewCount: reviews,
      stock,
      sold,
      sku: `VW-${cat.slug.slice(0, 3).toUpperCase()}-${String(2000 + n * 13)}`,
      barcode: ean13(n * 7919),
      model: { kind: t.kind, body, accent, liquid },
      createdAt: new Date(NOW - age * 86_400_000).toISOString(),
      tags: [],
      ...extra,
    };
    p.tags = [...(extra?.tags ?? [])];
    return p;
  }),
);

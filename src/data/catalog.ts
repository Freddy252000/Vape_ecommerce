import type { ModelKind, NicType, Product } from '@/types';
import { brands, categories } from './taxonomy';

export { brands, categories, getBrand, getCategory } from './taxonomy';

/** Seed catalogue. Loaded into SQLite by the server on first run; the browser fetches products from the API. */

/* ------------------------------------------------------------------ */

type Row = [name: string, brand: string, flavour: string, notes: string, body: string, accent: string, liquid: string,
  cost: number, wasCost: number, retail: number, rating: number, reviews: number, stock: number, sold: number, age: number, extra?: Partial<Product>];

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
    highlights: () => ['Rechargeable USB-C battery, reusable device', 'Replaceable 2ml prefilled pod', 'Up to 600 puffs per pod', 'Sealed box with tamper-evident seal'],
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
    describe: (r) => `${r[3]} A refillable pod kit with adjustable airflow, a side-fill pod and fast USB-C charging. Works with nic salts and freebase liquids, a great next step if you're moving on from ready-to-vape kits.`,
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
    describe: (r) => `${r[3]} Organic cotton and stainless mesh for even heating and longer life. Sold in packs of five.`,
    highlights: () => ['5 coils per pack', 'Organic Japanese cotton', 'Kanthal or stainless mesh', 'Recyclable card packaging'],
    specs: (r) => ({ 'Pack size': '5 coils', Resistance: r[0].match(/\d\.\d+Ω/)?.[0] ?? '0.4Ω', Material: 'Stainless mesh', Wick: 'Organic cotton', Range: r[0].includes('0.15') ? '60–80W' : '25–40W' }),
  },
  /* ------------------------------ sweets & snacks ------------------------------ */
  drinks: {
    kind: 'can', nicType: 'none', nicotine: 'Food & drink', meta: '330ml can', packSize: 1,
    describe: (r) => `${r[3]} Best served ice cold. Sealed cans, shipped in protective packaging so they arrive without a dent.`,
    highlights: () => ['Sealed, ready to drink', 'Best served chilled', 'Recyclable aluminium can', 'Shipped in protective packaging'],
    specs: (r) => ({ Size: r[15]?.meta ?? '330ml can', Flavour: r[2], Storage: 'Store in a cool, dry place', Allergens: 'None', Origin: 'United Kingdom' }),
  },
  chocolates: {
    kind: 'bar', nicType: 'none', nicotine: 'Food & drink', meta: '45g bar', packSize: 1,
    describe: (r) => `${r[3]} Made with responsibly sourced cocoa. Packed with a cool pack in warm weather so it arrives in one piece.`,
    highlights: () => ['Responsibly sourced cocoa', 'Suitable for vegetarians', 'Cool-packed in warm weather', 'Recyclable wrapper'],
    specs: (r) => ({ Size: r[15]?.meta ?? '45g bar', Flavour: r[2], Allergens: 'Contains milk, soya. May contain nuts, wheat.', Storage: 'Store in a cool, dry place', Diet: 'Vegetarian' }),
  },
  sweets: {
    kind: 'pouch', nicType: 'none', nicotine: 'Food & drink', meta: '150g pouch', packSize: 1,
    describe: (r) => `${r[3]} A resealable sharing pouch, so the last one tastes as fresh as the first.`,
    highlights: () => ['Resealable sharing pouch', 'No artificial colours', 'Great for sharing', 'Recyclable packaging'],
    specs: (r) => ({ Size: r[15]?.meta ?? '150g pouch', Flavour: r[2], Allergens: 'Contains gelatine (pork). May contain milk.', Storage: 'Reseal after opening', Diet: 'Not suitable for vegetarians' }),
  },
  crisps: {
    kind: 'tube', nicType: 'none', nicotine: 'Food & drink', meta: '165g tube', packSize: 1,
    describe: (r) => `${r[3]} Stacked in a resealable tube so every crisp arrives whole.`,
    highlights: () => ['Every crisp arrives whole', 'Resealable lid', 'Suitable for vegetarians', 'Great for sharing'],
    specs: (r) => ({ Size: r[15]?.meta ?? '165g tube', Flavour: r[2], Allergens: 'Contains wheat, milk. May contain barley.', Storage: 'Reseal after opening', Diet: 'Vegetarian' }),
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
    ['Cloudburst Drift Pro Pod Kit: Sunset', 'cloudburst', 'Sunset', 'A 25W kit with a colour display, for when you want more vapour.', '#ea580c', '#fde047', '#fdba74', 21.5, 0, 39.99, 4.6, 430, 260, 1400, 22, { tags: ['new'] }],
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
  drinks: [
    ['Fizz Lab Blue Raspberry Soda 330ml', 'fizzlab', 'Blue Raspberry', 'Sweet blue raspberry soda with a sherbet fizz.', '#2563eb', '#f472b6', '#60a5fa', 0.45, 0, 1.29, 4.7, 410, 1800, 9400, 60, { tags: ['best-seller'] }],
    ['Fizz Lab Cherry Cola 330ml', 'fizzlab', 'Cherry Cola', 'Classic cola with a black cherry twist.', '#991b1b', '#fde047', '#f87171', 0.45, 0, 1.29, 4.6, 280, 1500, 6100, 90],
    ['Fizz Lab Mango Passion 330ml', 'fizzlab', 'Mango Passion', 'Ripe mango and tangy passion fruit, lightly sparkling.', '#f59e0b', '#be185d', '#fcd34d', 0.45, 0, 1.29, 4.5, 190, 1200, 3800, 40],
    ['Voltz Energy Original 500ml', 'voltz', 'Original', 'A tangy, fruity energy drink. High caffeine: not for children or pregnant women.', '#111827', '#a3e635', '#bef264', 0.7, 0, 1.79, 4.5, 350, 1400, 7200, 120, { meta: '500ml can', specs: { Size: '500ml can', Flavour: 'Original', Caffeine: '160mg per can (32mg/100ml)', Warning: 'High caffeine content. Not recommended for children or pregnant or breastfeeding women.', Allergens: 'None' } }],
    ['Voltz Zero Energy Tropical 500ml', 'voltz', 'Tropical Zero', 'Pineapple and guava energy with zero sugar. High caffeine: not for children or pregnant women.', '#0ea5e9', '#fde047', '#7dd3fc', 0.7, 0, 1.79, 4.4, 160, 1100, 2900, 8, { tags: ['new'], meta: '500ml can · zero sugar', specs: { Size: '500ml can', Flavour: 'Tropical', Sugar: '0g', Caffeine: '160mg per can (32mg/100ml)', Warning: 'High caffeine content. Not recommended for children or pregnant or breastfeeding women.', Allergens: 'None' } }],
    ['Fizz Lab Cream Soda 24 × 330ml', 'fizzlab', 'Cream Soda', 'Smooth vanilla cream soda. A full case for the fridge.', '#fef3c7', '#7c2d12', '#fde68a', 6.5, 8.0, 15.99, 4.8, 220, 160, 1400, 75, { tags: ['deal'], packSize: 24, meta: '24 × 330ml cans', specs: { Size: '24 × 330ml cans', Flavour: 'Cream Soda', Allergens: 'None', Storage: 'Store in a cool, dry place' } }],
    // Added after launch: a fixed id/sku/barcode keeps every other product's generated id unchanged.
    ['US Fanta Berry 355ml', 'fanta', 'Berry', 'Berry-flavoured American Fanta, imported from the USA. Caffeine free.', '#1d4ed8', '#7c3aed', '#93c5fd', 0.55, 0, 1.15, 0, 0, 240, 0, 0, {
      id: 's028', sku: 'SW-DRI-US-FANTA-BERRY', barcode: ean13(990028), tags: ['new'], meta: '355ml can · US import',
      model: { kind: 'can', body: '#1d4ed8', accent: '#7c3aed', image: '/products/us-fanta-berry.jpg' },
      specs: { Size: '355ml (12 fl oz) can', Flavour: 'Berry', Caffeine: 'Caffeine free', Origin: 'United States (import)', Allergens: 'None', Storage: 'Store in a cool, dry place' },
    }],
    ['Voltz Zero Energy 12 × 500ml', 'voltz', 'Tropical Zero', 'The zero-sugar tropical energy drink by the case.', '#0369a1', '#fde047', '#7dd3fc', 7.2, 0, 17.49, 4.5, 90, 120, 640, 20, { packSize: 12, meta: '12 × 500ml cans', specs: { Size: '12 × 500ml cans', Flavour: 'Tropical', Caffeine: '160mg per can', Warning: 'High caffeine content. Not recommended for children or pregnant or breastfeeding women.', Allergens: 'None' } }],
  ],
  chocolates: [
    ['Cocoa Bloom Milk Caramel Bar 45g', 'cocoabloom', 'Milk Caramel', 'Creamy milk chocolate with a soft, runny caramel centre.', '#5b2a86', '#fbbf24', '#d97706', 0.38, 0, 0.99, 4.8, 620, 2400, 12800, 150, { tags: ['best-seller'] }],
    ['Cocoa Bloom Hazelnut Crunch 45g', 'cocoabloom', 'Hazelnut Crunch', 'Milk chocolate packed with roasted hazelnut pieces.', '#7c2d12', '#facc15', '#a16207', 0.4, 0, 0.99, 4.6, 340, 1600, 6900, 110, { specs: { Size: '45g bar', Flavour: 'Hazelnut Crunch', Allergens: 'Contains hazelnuts, milk, soya. May contain other nuts, wheat.', Diet: 'Vegetarian' } }],
    ['Cocoa Bloom Cookies & Cream 100g', 'cocoabloom', 'Cookies & Cream', 'Smooth white chocolate loaded with crunchy cocoa cookie bits.', '#f8fafc', '#1f2937', '#e5e7eb', 0.7, 0, 1.79, 4.7, 410, 1100, 5200, 70, { meta: '100g bar' }],
    ['Cocoa Bloom Dark 70% Sea Salt 100g', 'cocoabloom', 'Dark Sea Salt', 'Intense 70% dark chocolate with flakes of sea salt.', '#1c1917', '#14b8a6', '#44403c', 0.9, 0, 2.29, 4.5, 180, 800, 2400, 200, { meta: '100g bar', specs: { Size: '100g bar', Flavour: 'Dark Sea Salt', Cocoa: '70% minimum', Allergens: 'May contain milk, soya, nuts.', Diet: 'Vegan' } }],
    ['Cocoa Bloom Peanut Nougat Bar 50g', 'cocoabloom', 'Peanut Nougat', 'Chewy nougat, caramel and peanuts in milk chocolate.', '#b45309', '#1e3a8a', '#f59e0b', 0.42, 0, 1.09, 4.6, 290, 1400, 5600, 130, { meta: '50g bar', specs: { Size: '50g bar', Flavour: 'Peanut Nougat', Allergens: 'Contains peanuts, milk, soya, egg. May contain other nuts.', Diet: 'Vegetarian' } }],
    ['Cocoa Bloom Milk Sharing Block 200g', 'cocoabloom', 'Classic Milk', 'Big chunks of smooth milk chocolate, made for passing round.', '#6d28d9', '#fde047', '#a78bfa', 1.3, 1.5, 3.49, 4.7, 260, 600, 2900, 95, { tags: ['deal'], meta: '200g sharing block' }],
    ['Cocoa Bloom Mint Crisp 45g', 'cocoabloom', 'Mint Crisp', 'Milk chocolate with crunchy peppermint pieces.', '#047857', '#f0fdf4', '#34d399', 0.4, 0, 0.99, 4.4, 70, 1200, 640, 6, { tags: ['new'] }],
  ],
  sweets: [
    ['Sour Squad Rainbow Sour Belts 150g', 'soursquad', 'Rainbow Sour', 'Long, chewy rainbow belts with a mouth-puckering sour coating.', '#e11d48', '#facc15', '#fb7185', 0.75, 0, 1.99, 4.8, 530, 1700, 9800, 80, { tags: ['best-seller'] }],
    ['Sour Squad Watermelon Slices 150g', 'soursquad', 'Watermelon', 'Juicy watermelon gummies dusted in sour sugar.', '#16a34a', '#f43f5e', '#86efac', 0.75, 0, 1.99, 4.6, 310, 1300, 5400, 100],
    ['Sour Squad Blue Razz Worms 150g', 'soursquad', 'Blue Razz', 'Two-tone blue raspberry worms with a sharp sour kick.', '#1d4ed8', '#84cc16', '#93c5fd', 0.75, 0, 1.99, 4.5, 90, 1100, 820, 10, { tags: ['new'] }],
    ['Sugar Pop Fizzy Cola Bottles 180g', 'sugarpop', 'Fizzy Cola', 'Classic cola bottles rolled in fizzy sugar.', '#7f1d1d', '#fde047', '#b91c1c', 0.7, 0, 1.79, 4.7, 450, 1500, 7600, 140, { meta: '180g pouch' }],
    ['Sugar Pop Jelly Bears 180g', 'sugarpop', 'Mixed Fruit', 'Soft fruity jelly bears in six flavours.', '#f97316', '#22c55e', '#fdba74', 0.7, 0, 1.79, 4.5, 260, 1200, 4300, 160, { meta: '180g pouch' }],
    ['Sugar Pop Pick & Mix 300g', 'sugarpop', 'Pick & Mix', 'A big mix of fizzy, chewy, foam and jelly favourites.', '#db2777', '#38bdf8', '#f9a8d4', 1.3, 0, 3.49, 4.8, 380, 700, 4100, 50, { tags: ['top-rated'], meta: '300g pouch' }],
    ['Sugar Pop Foam Bananas 160g', 'sugarpop', 'Foam Banana', 'Soft, squishy banana foams, a sweet-shop classic.', '#facc15', '#7c3aed', '#fde68a', 0.6, 0.75, 1.69, 4.3, 120, 900, 1900, 190, { tags: ['deal'], meta: '160g pouch' }],
  ],
  crisps: [
    ['Crunchtown Original Stacks 165g', 'crunchtown', 'Original', 'Lightly salted stackable crisps.', '#dc2626', '#fde047', '#fca5a5', 0.85, 0, 2.29, 4.7, 480, 1400, 8900, 120, { tags: ['best-seller'] }],
    ['Crunchtown Sour Cream & Onion 165g', 'crunchtown', 'Sour Cream & Onion', 'Tangy sour cream with a hit of onion.', '#0d9488', '#fde047', '#99f6e4', 0.85, 0, 2.29, 4.7, 420, 1300, 7400, 120],
    ['Crunchtown Salt & Vinegar 165g', 'crunchtown', 'Salt & Vinegar', 'Sharp, mouth-watering vinegar and sea salt.', '#2563eb', '#f8fafc', '#93c5fd', 0.85, 0, 2.29, 4.5, 260, 1100, 4700, 120],
    ['Crunchtown Flamin’ Hot 165g', 'crunchtown', 'Flamin’ Hot', 'Fiery chilli heat with a smoky finish.', '#ea580c', '#111827', '#fdba74', 0.85, 0, 2.29, 4.6, 110, 1000, 980, 7, { tags: ['new'] }],
    ['Crunchtown Smoky BBQ 165g', 'crunchtown', 'Smoky BBQ', 'Sweet and smoky barbecue.', '#7c2d12', '#f59e0b', '#fdba74', 0.75, 0.85, 1.99, 4.4, 170, 900, 2600, 160, { tags: ['deal'] }],
    ['Crunchtown Cheese & Chive 165g', 'crunchtown', 'Cheese & Chive', 'Mature cheddar and fresh chive.', '#ca8a04', '#15803d', '#fde047', 0.85, 0, 2.29, 4.5, 150, 800, 2200, 140],
  ],
};

const NOW = new Date('2026-11-16T12:00:00Z').getTime();
const slugify = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
const p2 = (n: number) => Math.round(n * 100);
/** Scale a retail price by the old trade discount and round to a .49/.99 price point. */
const wasRetail = (retail: number, cost: number, wasCost: number) => Math.round((retail * wasCost) / cost / 0.5) * 50 - 1;

function ean13(seed: number): string {
  const base = `50${String(6012 + (seed % 900)).padStart(4, '0')}${String(seed).padStart(6, '0')}`.slice(0, 12);
  const sum = base.split('').reduce((s, d, i) => s + Number(d) * (i % 2 ? 3 : 1), 0);
  return base + ((10 - (sum % 10)) % 10);
}

let n = 0;
const perDept = { vapes: 0, sweets: 0 };
/** Vapes are v001…, sweets s001…; admin-created products continue the v sequence, so the two never collide. */
export const products: Product[] = categories.flatMap((cat) =>
  rows[cat.slug].map((r) => {
    if (!r[15]?.id) { n += 1; perDept[cat.department] += 1; }
    const t = T[cat.slug];
    const [name, brand, flavour, , body, accent, liquid, cost, wasCost, retail, rating, reviews, stock, sold, age, extra] = r;
    const strength = cat.slug === 'nic-salts' && /Tobacco|Custard/.test(name) ? '10mg' : '20mg';
    const p: Product = {
      id: `${cat.department === 'sweets' ? 's' : 'v'}${String(perDept[cat.department]).padStart(3, '0')}`,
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
      price: p2(retail),
      wasPrice: wasCost && wasCost > cost ? wasRetail(retail, cost, wasCost) : undefined,
      cost: p2(cost),
      rating,
      reviewCount: reviews,
      stock,
      sold,
      sku: `${cat.department === 'sweets' ? 'SW' : 'VS'}-${cat.slug.slice(0, 3).toUpperCase()}-${String(2000 + n * 13)}`,
      barcode: ean13(n * 7919),
      model: { kind: t.kind, body, accent, liquid },
      createdAt: new Date(NOW - age * 86_400_000).toISOString(),
      tags: [],
      active: true,
      ...extra,
    };
    p.tags = [...(extra?.tags ?? [])];
    return p;
  }),
);

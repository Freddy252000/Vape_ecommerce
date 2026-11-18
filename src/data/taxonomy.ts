import type { Brand, Category } from '@/types';

/** Categories and brands: shared by the storefront, admin and server. */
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

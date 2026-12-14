import type { Brand, Category, Department } from '@/types';

/** Categories and brands: shared by the storefront, admin and server. */

export const departments: { slug: Department; name: string; tagline: string; description: string }[] = [
  { slug: 'vapes', name: 'Vapes', tagline: 'Kits, pods & e-liquids', description: 'Ready-to-vape kits, prefilled pods, pod kits, nic salts, shortfills and coils. Adults 18+ only.' },
  { slug: 'sweets', name: 'Sweets & Snacks', tagline: 'Pick a craving', description: 'Fizzy drinks, chocolate, pick-and-mix sweets and crisps, delivered with your order.' },
];
export const getDepartment = (slug: string) => departments.find((d) => d.slug === slug);

export const categories: Category[] = [
  { slug: 'ready-to-vape', department: 'vapes', name: 'Ready-to-Vape', short: 'Ready-to-Vape', tagline: '120+ flavours', description: 'Rechargeable, refillable prefilled kits: the legal replacement for single-use disposables.', model: { kind: 'stick', body: '#f472b6', accent: '#f9a8d4', liquid: '#f0abfc' } },
  { slug: 'prefilled-pods', department: 'vapes', name: 'Prefilled Pods', short: 'Prefilled Pods', tagline: 'Click & vape', description: 'Replacement 2ml pods for ready-to-vape kits. Keep the device, swap the flavour.', model: { kind: 'pods', body: '#38bdf8', accent: '#0f172a', liquid: '#7dd3fc' } },
  { slug: 'pod-kits', department: 'vapes', name: 'Pod Kits', short: 'Pod Kits', tagline: 'All systems', description: 'Refillable pod devices for nic salts and freebase liquids, from pocket MTL to sub-ohm.', model: { kind: 'podkit', body: '#1f2937', accent: '#22d3ee', liquid: '#67e8f9' } },
  { slug: 'nic-salts', department: 'vapes', name: 'Nic Salt E-Liquids', short: 'Nic Salts', tagline: 'Top brands', description: '10ml nicotine salt e-liquids in 10mg and 20mg, TPD compliant.', model: { kind: 'bottle', body: '#8b5cf6', accent: '#a3e635', liquid: '#a3e635' } },
  { slug: 'shortfills', department: 'vapes', name: 'Shortfills', short: 'Shortfills', tagline: '50ml & 100ml', description: 'Nicotine-free 100ml shortfills with space for nicotine shots.', model: { kind: 'chubby', body: '#f97316', accent: '#fde047', liquid: '#fdba74' } },
  { slug: 'coils', department: 'vapes', name: 'Coils', short: 'Coils', tagline: 'High performance', description: 'Mesh and regular coils in 5-packs for the most popular tanks and pod kits.', model: { kind: 'coil', body: '#cbd5e1', accent: '#7c3aed' } },
  { slug: 'drinks', department: 'sweets', name: 'Drinks', short: 'Drinks', tagline: 'Fizzy & sports', description: 'Fizzy cans, energy drinks and sports drinks, singles and multipacks.', tint: '#d9b98a', model: { kind: 'can', body: '#06b6d4', accent: '#fde047' } },
  { slug: 'chocolates', department: 'sweets', name: 'Chocolates', short: 'Chocolates', tagline: 'Bars & sharing', description: 'Milk, white and dark chocolate bars, from a quick treat to sharing size.', tint: '#7b4a2d', model: { kind: 'bar', body: '#5b2a86', accent: '#fbbf24' } },
  { slug: 'sweets', department: 'sweets', name: 'Sweets', short: 'Sweets', tagline: 'Sour & gummy', description: 'Sour belts, gummies, fizzy sweets and pick-and-mix pouches.', tint: '#f5c6dc', model: { kind: 'pouch', body: '#84cc16', accent: '#facc15' } },
  { slug: 'crisps', department: 'sweets', name: 'Crisps', short: 'Crisps', tagline: 'Tubes & bags', description: 'Stackable crisp tubes and grab bags in every flavour.', tint: '#bfe8cf', model: { kind: 'tube', body: '#0d9488', accent: '#fde047' } },
];

export const brands: Brand[] = [
  { id: 'cloudburst', department: 'vapes', name: 'Cloudburst', tagline: 'Big flavour, little device' },
  { id: 'vaporix', department: 'vapes', name: 'Vaporix', tagline: 'Pod hardware, engineered' },
  { id: 'nimbus', department: 'vapes', name: 'Nimbus Labs', tagline: 'Small-batch nic salts' },
  { id: 'haze', department: 'vapes', name: 'Haze & Co.', tagline: 'Dessert and bakery blends' },
  { id: 'kryo', department: 'vapes', name: 'Kryo', tagline: 'Ice-cold menthols' },
  { id: 'voltaic', department: 'vapes', name: 'Voltaic', tagline: 'Coils that last' },
  { id: 'drift', department: 'vapes', name: 'Drift', tagline: 'Fruit-forward shortfills' },
  { id: 'lumo', department: 'vapes', name: 'Lumo', tagline: 'Prefilled pods, done right' },
  { id: 'fizzlab', department: 'sweets', name: 'Fizz Lab', tagline: 'Sodas with attitude' },
  { id: 'voltz', department: 'sweets', name: 'Voltz', tagline: 'Energy & sports drinks' },
  { id: 'fanta', department: 'sweets', name: 'Fanta', tagline: 'American imports' },
  { id: 'cocoabloom', department: 'sweets', name: 'Cocoa Bloom', tagline: 'Proper chocolate' },
  { id: 'sugarpop', department: 'sweets', name: 'Sugar Pop', tagline: 'Gummies & pick-and-mix' },
  { id: 'soursquad', department: 'sweets', name: 'Sour Squad', tagline: 'Seriously sour' },
  { id: 'crunchtown', department: 'sweets', name: 'Crunchtown', tagline: 'Crisps, stacked' },
];

export const getCategory = (slug: string) => categories.find((c) => c.slug === slug);
export const getBrand = (id: string) => brands.find((b) => b.id === id);
export const categoriesIn = (d: Department) => categories.filter((c) => c.department === d);
export const departmentOf = (categorySlug: string): Department | undefined => getCategory(categorySlug)?.department;

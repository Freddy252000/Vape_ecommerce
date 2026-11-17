import type { NicType, Product } from '@/types';
import { PAGE_SIZE, type SortValue } from '@/constants/catalog';
import { products as base, categories, brands, getBrand, getCategory } from '@/data/catalog';
import { dealPercent, marginPercent } from '@/services/pricing';

export function withStock(purchased: Record<string, number>): Product[] {
  return base.map((p) => (purchased[p.id] ? { ...p, stock: Math.max(0, p.stock - purchased[p.id]), sold: p.sold + purchased[p.id] } : p));
}

export interface ProductQuery {
  q?: string; categories?: string[]; brands?: string[]; nic?: NicType[];
  min?: number; max?: number; inStock?: boolean; deals?: boolean; sort?: SortValue; page?: number;
}

const norm = (s: string) => s.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '');

export function matchesText(p: Product, q: string) {
  const terms = norm(q).split(/\s+/).filter(Boolean);
  const hay = norm([p.name, p.flavour, p.flavourNotes, getBrand(p.brandId)?.name, getCategory(p.categorySlug)?.name, p.meta, p.sku].join(' '));
  return terms.every((t) => hay.includes(t));
}

export function sortProducts(list: Product[], sort: SortValue = 'featured'): Product[] {
  const o = [...list];
  switch (sort) {
    case 'newest': return o.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    case 'price-asc': return o.sort((a, b) => a.price - b.price);
    case 'price-desc': return o.sort((a, b) => b.price - a.price);
    case 'best-selling': return o.sort((a, b) => b.sold - a.sold);
    case 'margin': return o.sort((a, b) => marginPercent(b) - marginPercent(a));
    case 'rating': return o.sort((a, b) => b.rating - a.rating || b.reviewCount - a.reviewCount);
    default: return o.sort((a, b) => Number(b.tags.length > 0) - Number(a.tags.length > 0) || b.sold * b.rating - a.sold * a.rating);
  }
}

export function queryProducts(all: Product[], q: ProductQuery) {
  const f = all.filter((p) => {
    if (q.q && !matchesText(p, q.q)) return false;
    if (q.categories?.length && !q.categories.includes(p.categorySlug)) return false;
    if (q.brands?.length && !q.brands.includes(p.brandId)) return false;
    if (q.nic?.length && !q.nic.includes(p.nicType)) return false;
    if (q.min != null && p.price < q.min * 100) return false;
    if (q.max != null && p.price > q.max * 100) return false;
    if (q.inStock && p.stock <= 0) return false;
    if (q.deals && dealPercent(p) === 0) return false;
    return true;
  });
  const sorted = sortProducts(f, q.sort);
  const pageCount = Math.max(1, Math.ceil(sorted.length / PAGE_SIZE));
  const page = Math.min(Math.max(1, q.page ?? 1), pageCount);
  return { total: sorted.length, page, pageCount, items: sorted.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE) };
}

export function relatedProducts(all: Product[], p: Product, limit = 4) {
  const same = all.filter((x) => x.id !== p.id && x.categorySlug === p.categorySlug);
  const pairs: Record<string, string> = { 'ready-to-vape': 'prefilled-pods', 'prefilled-pods': 'ready-to-vape', 'pod-kits': 'coils', coils: 'pod-kits', 'nic-salts': 'pod-kits', shortfills: 'coils' };
  const cross = all.filter((x) => x.categorySlug === pairs[p.categorySlug] && x.brandId === p.brandId);
  return [...cross.slice(0, 2), ...sortProducts(same, 'best-selling')].filter((x, i, a) => a.indexOf(x) === i).slice(0, limit);
}

export function searchSuggestions(all: Product[], q: string, limit = 6) {
  if (q.trim().length < 2) return { products: [] as Product[], categories: [] as typeof categories, brands: [] as typeof brands };
  const nq = norm(q);
  return {
    products: sortProducts(all.filter((p) => matchesText(p, q)), 'best-selling').slice(0, limit),
    categories: categories.filter((c) => norm(c.name).includes(nq)).slice(0, 3),
    brands: brands.filter((b) => norm(b.name).includes(nq)).slice(0, 3),
  };
}

export const categoryCounts = (all: Product[]) => Object.fromEntries(categories.map((c) => [c.slug, all.filter((p) => p.categorySlug === c.slug).length]));

export function badgeFor(p: Product): { label: string; tone: 'gold' | 'grape' | 'cyan' | 'lime' } | null {
  if (p.tags.includes('best-seller')) return { label: 'Best seller', tone: 'gold' };
  if (p.tags.includes('new')) return { label: 'New arrival', tone: 'grape' };
  if (p.tags.includes('top-rated')) return { label: 'Top rated', tone: 'cyan' };
  if (dealPercent(p)) return { label: `Deal −${dealPercent(p)}%`, tone: 'lime' };
  return null;
}

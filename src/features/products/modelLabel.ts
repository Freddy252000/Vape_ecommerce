import type { ModelLabel } from '@/three/models';
import type { Product } from '@/types';
import { getBrand } from '@/data/taxonomy';

export function modelLabel(p: Product): ModelLabel {
  const brand = getBrand(p.brandId)?.name ?? '';
  const short = p.name.replace(brand, '').replace(/\(.*\)/, '').split(':')[0].trim();
  return { brand, title: p.flavour && p.categorySlug !== 'pod-kits' ? p.flavour : short, line: p.meta.replace(/ · ~?\d+ puffs/, ''), warning: p.nicType !== 'none' };
}

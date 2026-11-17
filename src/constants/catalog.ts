export const PAGE_SIZE = 12;
export const SORT_OPTIONS = [
  { value: 'featured', label: 'Featured' },
  { value: 'best-selling', label: 'Best selling' },
  { value: 'newest', label: 'Newest' },
  { value: 'price-asc', label: 'Price: low to high' },
  { value: 'price-desc', label: 'Price: high to low' },
  { value: 'margin', label: 'Highest margin' },
  { value: 'rating', label: 'Top rated' },
] as const;
export type SortValue = (typeof SORT_OPTIONS)[number]['value'];
export const NIC_OPTIONS = [
  { value: 'salt', label: 'Nic salt' },
  { value: 'freebase', label: 'Freebase' },
  { value: 'none', label: 'Nicotine-free / hardware' },
] as const;

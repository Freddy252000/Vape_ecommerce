import type { Pence } from '@/types';
const gbp = new Intl.NumberFormat('en-GB', { style: 'currency', currency: 'GBP' });
export const formatMoney = (p: Pence): string => gbp.format(p / 100);

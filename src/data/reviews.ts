import type { Review } from '@/types';
import { products } from './catalog';

const authors: [string, string][] = [['Priya K.', 'Smoke & Vape, Bristol'], ['Dan M.', 'Cloud Corner, Leeds'], ['Aisha R.', 'Vapour Lounge, Manchester'], ['Tom H.', 'Corner Shop, Cardiff'], ['Lewis B.', 'Puff Stop, Glasgow'], ['Sophie W.', 'Vape Hub, Norwich'], ['Marek Z.', 'Off-licence, Birmingham']];
const tpl = [
  { r: 5, t: 'Flies off the shelf', b: 'Reordered three times this month. Customers ask for it by name and the margin at RRP is solid.' },
  { r: 5, t: 'Consistent quality', b: 'No leaks or duds across 200 units. Boxes arrive sealed and display well on the counter.' },
  { r: 4, t: 'Good seller, quick delivery', b: 'Arrived next day as promised. Would like a counter display unit with it, but the product itself is great.' },
  { r: 4, t: 'Solid margin', b: 'Tier pricing makes it worth ordering 50+. Steady repeat customers.' },
  { r: 5, t: 'Best in category', b: 'Outsells the alternatives we stock two to one.' },
  { r: 3, t: 'Decent, slower mover', b: 'Sells, but not as fast as the fruit flavours in our area. Will keep a smaller facing.' },
];
const hash = (s: string) => s.split('').reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);

export const seedReviews: Review[] = products.flatMap((p) => {
  const h = hash(p.id);
  return Array.from({ length: 3 + (h % 3) }, (_, i) => {
    const t = tpl[(h + i * 2) % tpl.length];
    const [author, business] = authors[(h + i * 3) % authors.length];
    return { id: `${p.id}-r${i}`, productId: p.id, author, business, rating: p.rating >= 4.6 && t.r === 3 ? 4 : t.r, title: t.t, body: t.b, date: new Date(Date.UTC(2026, 9 - ((h + i) % 8), 1 + ((h >> (i + 1)) % 27))).toISOString(), verified: (h + i) % 4 !== 0 };
  });
});

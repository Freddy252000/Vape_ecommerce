/** Card scheme detection from the first digits (IIN ranges), used for the checkout logo and CVC length. */

export type CardBrand = 'visa' | 'mastercard' | 'maestro' | 'amex' | 'discover' | 'diners' | 'unionpay' | 'jcb';

const RULES: [CardBrand, RegExp][] = [
  ['amex', /^3[47]/],
  ['diners', /^3(0[0-5]|[689])/],
  ['jcb', /^35/],
  ['visa', /^4/],
  ['mastercard', /^(5[1-5]|2(2[2-9]|[3-6]\d|7[01]|720))/],
  ['unionpay', /^62/],
  ['discover', /^(6011|65|64[4-9])/],
  ['maestro', /^(5018|5020|5038|5[6-9]|6304|6759|676[1-3]|67)/],
];

export function detectCardBrand(num: string): CardBrand | null {
  const d = num.replace(/\D/g, '');
  if (!d) return null;
  return RULES.find(([, re]) => re.test(d))?.[0] ?? null;
}

/** Groups digits as the card is printed: 4-6-5 for Amex and Diners, otherwise blocks of four. Max 19 digits. */
export function formatCardNumber(num: string): string {
  const brand = detectCardBrand(num);
  const d = num.replace(/\D/g, '').slice(0, brand === 'amex' ? 15 : brand === 'diners' ? 14 : 19);
  if (brand === 'amex' || brand === 'diners') return [d.slice(0, 4), d.slice(4, 10), d.slice(10)].filter(Boolean).join(' ');
  return d.replace(/(\d{4})(?=\d)/g, '$1 ');
}

/** Turns "1", "12", "122" or "1225" into "1", "12 / ", "12 / 2", "12 / 25". */
export function formatExpiry(v: string, prev = ''): string {
  let d = v.replace(/\D/g, '').slice(0, 4);
  if (d.length === 1 && Number(d) > 1) d = `0${d}`;
  // Let backspace remove the separator rather than getting stuck on it.
  if (prev.endsWith(' / ') && v.length < prev.length) return d.slice(0, 1);
  return d.length >= 2 ? `${d.slice(0, 2)} / ${d.slice(2)}` : d;
}

export const cvcLength = (brand: CardBrand | null) => (brand === 'amex' ? 4 : 3);

import { z } from 'zod';

const digits = (s: string) => s.replace(/\D/g, '');
export function luhn(num: string) {
  const d = digits(num); let sum = 0;
  for (let i = 0; i < d.length; i++) { let n = Number(d[d.length - 1 - i]); if (i % 2) { n *= 2; if (n > 9) n -= 9; } sum += n; }
  return d.length >= 13 && sum % 10 === 0;
}

export const COUNTRIES = ['United Kingdom', 'Ireland'] as const;
/** UK postcodes (e.g. LS1 4DY, SW1A 1AA) and Irish Eircodes (e.g. D02 X285). */
export const POSTCODE = /^([A-Z]{1,2}\d[A-Z\d]? ?\d[A-Z]{2}|[AC-FHKNPRTV-Y]\d{2}|D6W) ?([0-9AC-FHKNPRTV-Y]{4})?$/i;
const ukPostcode = /^[A-Z]{1,2}\d[A-Z\d]? ?\d[A-Z]{2}$/i;
const eircode = /^([AC-FHKNPRTV-Y]\d{2}|D6W) ?[0-9AC-FHKNPRTV-Y]{4}$/i;
export const validPostcode = (v: string) => ukPostcode.test(v.trim()) || eircode.test(v.trim());
const phone = z.string().trim().refine((v) => digits(v).length >= 10 && digits(v).length <= 13, 'Enter a phone number with 10–13 digits.');
const vat = z.string().trim().refine((v) => v === '' || /^(GB)?\d{9}(\d{3})?$|^IE\d{7}[A-W][A-I]?$/i.test(v.replace(/\s/g, '')), 'Enter a VAT number like GB123456789, or leave it blank.');

export const checkoutSchema = z.object({
  fullName: z.string().trim().min(2, 'Enter the contact name.'),
  company: z.string().trim().min(2, 'Enter your business name.'),
  email: z.string().trim().email('Enter a valid email address.'),
  phone,
  line1: z.string().trim().min(5, 'Enter the street address.'),
  city: z.string().trim().min(2, 'Enter the town or city.'),
  county: z.string().trim().optional(),
  postcode: z.string().trim().refine(validPostcode, 'Enter a UK postcode (LS1 4DY) or Eircode (D02 X285).'),
  country: z.enum(COUNTRIES),
  poNumber: z.string().trim().max(30, 'Keep the PO reference under 30 characters.').optional(),
  shippingMethod: z.enum(['standard', 'nextday']),
  paymentMethod: z.enum(['card', 'invoice', 'bank', 'paypal']),
  cardName: z.string().optional(), cardNumber: z.string().optional(), cardExpiry: z.string().optional(), cardCvc: z.string().optional(),
  ageConfirm: z.literal(true, { errorMap: () => ({ message: 'Confirm you are 18+ and buying for resale.' }) }),
  saveAddress: z.boolean().optional(),
}).superRefine((v, ctx) => {
  if (v.paymentMethod !== 'card') return;
  if (!v.cardName || v.cardName.trim().length < 2) ctx.addIssue({ path: ['cardName'], code: 'custom', message: 'Enter the name on the card.' });
  if (!v.cardNumber || !luhn(v.cardNumber)) ctx.addIssue({ path: ['cardNumber'], code: 'custom', message: 'Enter a valid test card number, such as 4242 4242 4242 4242.' });
  const m = /^(\d{2})\s*\/\s*(\d{2})$/.exec(v.cardExpiry ?? '');
  const now = new Date();
  if (!(m && +m[1] >= 1 && +m[1] <= 12 && new Date(2000 + +m[2], +m[1], 0) >= new Date(now.getFullYear(), now.getMonth(), 1))) ctx.addIssue({ path: ['cardExpiry'], code: 'custom', message: 'Enter a future expiry date as MM/YY.' });
  if (!/^\d{3,4}$/.test(v.cardCvc ?? '')) ctx.addIssue({ path: ['cardCvc'], code: 'custom', message: 'Enter the 3- or 4-digit security code.' });
});
export type CheckoutValues = z.infer<typeof checkoutSchema>;

const password = z.string().min(8, 'Use at least 8 characters.').regex(/[A-Za-z]/, 'Include a letter.').regex(/\d/, 'Include a number.');

export const loginSchema = z.object({ email: z.string().trim().email('Enter a valid email address.'), password: z.string().min(1, 'Enter your password.') });
export const registerSchema = z.object({
  name: z.string().trim().min(2, 'Enter your full name.'),
  company: z.string().trim().min(2, 'Enter your business name.'),
  vatNumber: vat,
  email: z.string().trim().email('Enter a valid email address.'),
  phone,
  password,
  confirm: z.string(),
  over18: z.literal(true, { errorMap: () => ({ message: 'You must be 18 or over to open a trade account.' }) }),
  terms: z.literal(true, { errorMap: () => ({ message: 'Accept the terms of trade to continue.' }) }),
}).refine((v) => v.password === v.confirm, { path: ['confirm'], message: 'Passwords don’t match.' });
export const profileSchema = z.object({ name: z.string().trim().min(2, 'Enter your full name.'), company: z.string().trim().min(2, 'Enter your business name.'), vatNumber: vat, email: z.string().trim().email('Enter a valid email address.'), phone });
export const passwordSchema = z.object({ current: z.string().min(1, 'Enter your current password.'), next: password, confirm: z.string() }).refine((v) => v.next === v.confirm, { path: ['confirm'], message: 'Passwords don’t match.' });
export const addressSchema = z.object({
  label: z.string().trim().min(1, 'Name this address, for example Shop.'),
  fullName: z.string().trim().min(2, 'Enter the recipient’s name.'),
  company: z.string().trim().optional(),
  phone,
  line1: z.string().trim().min(5, 'Enter the street address.'),
  city: z.string().trim().min(2, 'Enter the town or city.'),
  county: z.string().trim(),
  postcode: z.string().trim().refine(validPostcode, 'Enter a UK postcode or Eircode.'),
  country: z.enum(COUNTRIES),
  isDefault: z.boolean(),
});
export const newsletterSchema = z.object({ email: z.string().trim().email('Enter a valid email address.') });

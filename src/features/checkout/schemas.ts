import { z } from 'zod';
import { MAX_QTY_PER_LINE } from '@/constants/pricing';
import { cvcLength, detectCardBrand } from '@/utils/cards';

/** Shared by the browser forms and the Node API, so both validate the same way. */

const digits = (s: string) => s.replace(/\D/g, '');
export function luhn(num: string) {
  const d = digits(num); let sum = 0;
  for (let i = 0; i < d.length; i++) { let n = Number(d[d.length - 1 - i]); if (i % 2) { n *= 2; if (n > 9) n -= 9; } sum += n; }
  return d.length >= 13 && sum % 10 === 0;
}

export const COUNTRIES = ['United Kingdom', 'Ireland'] as const;
/** UK postcodes (e.g. LS1 4DY, SW1A 1AA) and Irish Eircodes (e.g. D02 X285). */
const ukPostcode = /^[A-Z]{1,2}\d[A-Z\d]? ?\d[A-Z]{2}$/i;
const eircode = /^([AC-FHKNPRTV-Y]\d{2}|D6W) ?[0-9AC-FHKNPRTV-Y]{4}$/i;
export const validPostcode = (v: string) => ukPostcode.test(v.trim()) || eircode.test(v.trim());
const phone = z.string().trim().refine((v) => digits(v).length >= 10 && digits(v).length <= 13, 'Enter a phone number with 10–13 digits.');
const email = z.string().trim().email('Enter a valid email address.').max(254);

/** Whole years between an ISO date (YYYY-MM-DD) and `now`. */
export function ageOn(dob: string, now = new Date()) {
  const d = new Date(`${dob}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) return -1;
  let age = now.getUTCFullYear() - d.getUTCFullYear();
  const m = now.getUTCMonth() - d.getUTCMonth();
  if (m < 0 || (m === 0 && now.getUTCDate() < d.getUTCDate())) age--;
  return age;
}
const dateOfBirth = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Enter your date of birth.')
  .refine((v) => ageOn(v) >= 18, 'You must be 18 or over to create an account.')
  .refine((v) => ageOn(v) < 120, 'Check your date of birth.');

const contactAndAddress = {
  fullName: z.string().trim().min(2, 'Enter your full name.').max(80),
  email,
  phone,
  line1: z.string().trim().min(5, 'Enter the street address.').max(120),
  city: z.string().trim().min(2, 'Enter the town or city.').max(60),
  county: z.string().trim().max(60).optional(),
  postcode: z.string().trim().refine(validPostcode, 'Enter a UK postcode (LS1 4DY) or Eircode (D02 X285).'),
  country: z.enum(COUNTRIES),
  shippingMethod: z.enum(['standard', 'nextday']),
  paymentMethod: z.enum(['card', 'paypal', 'applepay', 'googlepay']),
  saveAddress: z.boolean().optional(),
  ageConfirm: z.literal(true, { errorMap: () => ({ message: 'Confirm you are 18 or over.' }) }),
};

/** The checkout form in the browser (includes the simulated card fields). */
export const checkoutSchema = z.object({
  ...contactAndAddress,
  cardName: z.string().optional(), cardNumber: z.string().optional(), cardExpiry: z.string().optional(), cardCvc: z.string().optional(),
}).superRefine((v, ctx) => {
  if (v.paymentMethod !== 'card') return;
  if (!v.cardName || v.cardName.trim().length < 2) ctx.addIssue({ path: ['cardName'], code: 'custom', message: 'Enter the name on the card.' });
  if (!v.cardNumber || !luhn(v.cardNumber)) ctx.addIssue({ path: ['cardNumber'], code: 'custom', message: 'Enter a valid card number.' });
  const m = /^(\d{2})\s*\/\s*(\d{2})$/.exec(v.cardExpiry ?? '');
  const now = new Date();
  if (!(m && +m[1] >= 1 && +m[1] <= 12 && new Date(2000 + +m[2], +m[1], 0) >= new Date(now.getFullYear(), now.getMonth(), 1))) ctx.addIssue({ path: ['cardExpiry'], code: 'custom', message: 'Enter a future expiry date as MM/YY.' });
  const len = cvcLength(detectCardBrand(v.cardNumber ?? ''));
  if (!new RegExp(`^\\d{${len}}$`).test(v.cardCvc ?? '')) ctx.addIssue({ path: ['cardCvc'], code: 'custom', message: `Enter the ${len}-digit security code.` });
});
export type CheckoutValues = z.infer<typeof checkoutSchema>;

/** What the browser sends to POST /api/orders. Card numbers never leave the browser: only the last 4 digits. */
export const orderRequestSchema = z.object({
  ...contactAndAddress,
  items: z.array(z.object({ productId: z.string().min(1).max(40), quantity: z.number().int().min(1).max(MAX_QTY_PER_LINE) })).min(1, 'Your basket is empty.').max(50),
  couponCode: z.string().trim().max(30).optional().nullable(),
  cardLast4: z.string().regex(/^\d{4}$/).optional(),
  cardBrand: z.enum(['visa', 'mastercard', 'maestro', 'amex', 'discover', 'diners', 'unionpay', 'jcb']).optional(),
});
export type OrderRequest = z.infer<typeof orderRequestSchema>;

const password = z.string().min(8, 'Use at least 8 characters.').max(128).regex(/[A-Za-z]/, 'Include a letter.').regex(/\d/, 'Include a number.');

/** Field rules reused by the admin forms (add customer / staff). */
export { email as emailField, phone as phoneField, password as passwordField, dateOfBirth as dobField };

export const loginSchema = z.object({ email, password: z.string().min(1, 'Enter your password.').max(128) });
export const registerSchema = z.object({
  name: z.string().trim().min(2, 'Enter your full name.').max(80),
  dateOfBirth,
  email,
  phone,
  password,
  confirm: z.string(),
  marketing: z.boolean().optional(),
  terms: z.literal(true, { errorMap: () => ({ message: 'Accept the terms to continue.' }) }),
}).refine((v) => v.password === v.confirm, { path: ['confirm'], message: 'Passwords don’t match.' });
export const registerRequestSchema = z.object({ name: z.string().trim().min(2).max(80), dateOfBirth, email, phone, password, marketing: z.boolean().optional() });
export const profileSchema = z.object({ name: z.string().trim().min(2, 'Enter your full name.').max(80), email, phone, marketing: z.boolean() });
export const passwordSchema = z.object({ current: z.string().min(1, 'Enter your current password.'), next: password, confirm: z.string() }).refine((v) => v.next === v.confirm, { path: ['confirm'], message: 'Passwords don’t match.' });
export const addressSchema = z.object({
  label: z.string().trim().min(1, 'Name this address, for example Home.').max(30),
  fullName: z.string().trim().min(2, 'Enter the recipient’s name.').max(80),
  phone,
  line1: z.string().trim().min(5, 'Enter the street address.').max(120),
  city: z.string().trim().min(2, 'Enter the town or city.').max(60),
  county: z.string().trim().max(60),
  postcode: z.string().trim().refine(validPostcode, 'Enter a UK postcode or Eircode.'),
  country: z.enum(COUNTRIES),
  isDefault: z.boolean(),
});
export const newsletterSchema = z.object({ email });
export const reviewSchema = z.object({
  author: z.string().trim().min(2, 'Enter your name.').max(40),
  title: z.string().trim().min(3, 'Add a short headline.').max(80),
  body: z.string().trim().min(15, 'Write at least 15 characters.').max(2000),
  rating: z.number().int().min(1, 'Choose a star rating.').max(5),
});

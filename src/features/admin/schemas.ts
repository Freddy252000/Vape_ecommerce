import { z } from 'zod';
import { LOGO_DATA_URL, LOGO_MAX_CHARS } from '../../constants/store';
import { dobField, emailField, passwordField, phoneField } from '../checkout/schemas';

/** Admin request schemas, shared by the admin UI and the API. Money fields are integer pence. */

const pence = z.number().int().min(0).max(1_000_000);
const hex = z.string().regex(/^#[0-9a-f]{6}$/i, 'Use a hex colour like #7c3aed.');

export const productInputSchema = z.object({
  name: z.string().trim().min(3, 'Enter a product name.').max(120),
  brandId: z.string().min(1),
  categorySlug: z.string().min(1),
  flavour: z.string().trim().max(60).optional(),
  flavourNotes: z.string().trim().max(300).optional(),
  nicType: z.enum(['salt', 'freebase', 'none']),
  nicotine: z.string().trim().min(1).max(40),
  meta: z.string().trim().min(1).max(60),
  packSize: z.number().int().min(1).max(100),
  description: z.string().trim().min(20, 'Write at least 20 characters.').max(4000),
  highlights: z.array(z.string().trim().min(1).max(120)).max(8),
  specs: z.record(z.string().max(40), z.string().max(120)),
  price: pence.min(1, 'Set a price.'),
  wasPrice: pence.optional().nullable(),
  cost: pence,
  stock: z.number().int().min(0).max(1_000_000),
  sku: z.string().trim().min(3).max(30),
  barcode: z.string().regex(/^\d{13}$/, 'EAN-13 barcodes have 13 digits.'),
  model: z.object({ kind: z.enum(['stick', 'pods', 'podkit', 'bottle', 'chubby', 'coil', 'can', 'bar', 'pouch', 'tube']), body: hex, accent: hex, liquid: hex.optional(), image: z.string().trim().max(300).regex(/^\/[\w\-./]+\.(jpe?g|png|webp|gif)$/i, 'Use a path like /products/photo.jpg (put the file in public/products).').optional() }),
  tags: z.array(z.enum(['best-seller', 'new', 'top-rated', 'deal'])).max(4),
  active: z.boolean(),
}).refine((v) => !v.wasPrice || v.wasPrice > v.price, { path: ['wasPrice'], message: 'The “was” price must be higher than the price.' });
export type ProductInput = z.infer<typeof productInputSchema>;

export const stockAdjustSchema = z.object({
  delta: z.number().int().min(-100_000).max(100_000).refine((n) => n !== 0, 'Enter a non-zero amount.'),
  reason: z.enum(['delivery', 'count', 'damaged', 'returned', 'other']),
  note: z.string().trim().max(200).optional(),
});

export const orderUpdateSchema = z.object({
  status: z.enum(['processing', 'dispatched', 'out_for_delivery', 'delivered', 'cancelled']).optional(),
  paymentStatus: z.enum(['paid', 'awaiting', 'refunded']).optional(),
  note: z.string().trim().max(500).optional(),
}).refine((v) => v.status || v.paymentStatus || v.note, 'Nothing to update.');

export const couponInputSchema = z.object({
  code: z.string().trim().toUpperCase().regex(/^[A-Z0-9]{3,20}$/, 'Use 3–20 letters and numbers.'),
  type: z.enum(['percent', 'fixed', 'freeship']),
  value: z.number().int().min(0).max(100_000),
  minSubtotal: pence,
  description: z.string().trim().min(3).max(120),
  expiresAt: z.string().refine((v) => !Number.isNaN(Date.parse(v)), 'Enter a valid date.'),
  active: z.boolean(),
}).refine((v) => v.type !== 'percent' || (v.value >= 1 && v.value <= 90), { path: ['value'], message: 'Percent codes must be 1–90%.' })
  .refine((v) => v.type !== 'fixed' || v.value >= 1, { path: ['value'], message: 'Enter the amount off.' });
export type CouponInput = z.infer<typeof couponInputSchema>;

export const reviewModerationSchema = z.object({ status: z.enum(['published', 'hidden']) });
const role = z.enum(['customer', 'admin']);
const personName = z.string().trim().min(2, 'Enter their full name.').max(80);
const optPhone = z.string().trim().refine((v) => v === '' || phoneField.safeParse(v).success, 'Enter a phone number with 10–13 digits.');

/** Admin → Customers / Staff → Add. Staff are accounts with the admin role. */
export const userCreateSchema = z.object({
  role,
  name: personName,
  email: emailField,
  phone: optPhone,
  /** Optional; when given, must be 18+ like a self sign-up. */
  dateOfBirth: z.union([z.literal(''), dobField]).optional(),
  password: passwordField,
});
export type UserCreateInput = z.infer<typeof userCreateSchema>;

/** Admin edits another account. Send only what changes; a password here replaces theirs (an admin reset). */
export const customerUpdateSchema = z.object({
  role: role.optional(),
  name: personName.optional(),
  email: emailField.optional(),
  phone: optPhone.optional(),
  password: passwordField.optional(),
});

/** Admin → My account: their own name, sign-in email and phone. */
export const adminProfileSchema = z.object({ name: personName, email: emailField, phone: optPhone });

const text = (max: number) => z.string().trim().max(max, `Keep this under ${max} characters.`);
const optUrl = z.string().trim().max(300).refine((v) => v === '' || /^https:\/\/\S+$/i.test(v), 'Use a full link starting with https://');
export const settingsInputSchema = z.object({
  storeName: text(60).min(1, 'Enter the store name.'),
  tagline: text(120), aboutText: text(400), footerText: text(400),
  contactName: text(80),
  email: z.string().trim().max(120).refine((v) => v === '' || z.string().email().safeParse(v).success, 'Enter a valid email address.'),
  phone: text(30), whatsapp: text(30), openingHours: text(160),
  addressLine1: text(120), addressLine2: text(120), city: text(80), postcode: text(12), country: text(60),
  companyName: text(120), companyNumber: text(20), vatNumber: text(20), registeredOffice: text(200).default(''),
  instagram: optUrl, facebook: optUrl, tiktok: optUrl,
  /** Omit to keep the current logo, '' to remove it, or a data URL to replace it. */
  logo: z.string().max(LOGO_MAX_CHARS, 'That logo is too large. Use an image under 500 KB.').refine((v) => v === '' || LOGO_DATA_URL.test(v), 'Upload a PNG, JPG, WebP, GIF or SVG image.').optional(),
});
export type SettingsInput = z.infer<typeof settingsInputSchema>;

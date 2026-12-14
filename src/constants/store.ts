import type { StoreSettings } from '../types';

/** Used until the admin saves their own settings, and while the shop is still loading them. */
export const DEFAULT_SETTINGS: StoreSettings = {
  storeName: 'Cherry Retail',
  tagline: 'Big flavour. Fair prices. Fast delivery.',
  aboutText: 'Vapes, sweets, snacks and drinks delivered across the UK and Ireland. Get new-flavour drops and offers by email.',
  footerText: 'Not for sale to persons under 18. No real orders or payments are processed. Products shown are fictional.',
  /** Built-in logo (public/brand). An upload in Admin → Settings replaces it. */
  logoUrl: '/brand/cherry-retail.png',
  contactName: '', email: '', phone: '', whatsapp: '', openingHours: '',
  addressLine1: '', addressLine2: '', city: '', postcode: '', country: 'United Kingdom',
  companyName: '', companyNumber: '', vatNumber: '', registeredOffice: '',
  instagram: '', facebook: '', tiktok: '',
};

/** The business's legal details, filled into Settings once on every database (admins can change them afterwards). */
export const COMPANY_DETAILS = {
  companyName: 'VELU Limited',
  companyNumber: '14256930',
  vatNumber: '420870809',
  registeredOffice: 'Velu Limited Company, Chequers Lane, RM9 6PR',
} satisfies Partial<StoreSettings>;

/** Public contact details, filled into Settings once on every database (admins can change them afterwards). */
export const CONTACT_DETAILS = {
  email: 'sales@cherryretail.co.uk',
} satisfies Partial<StoreSettings>;

/** Logo uploads are stored as data URLs: PNG, JPEG, WebP, GIF or SVG, up to about 500 KB. */
export const LOGO_DATA_URL = /^data:image\/(png|jpeg|webp|gif|svg\+xml);base64,[A-Za-z0-9+/]+=*$/;
export const LOGO_MAX_CHARS = 700_000;

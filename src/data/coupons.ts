import type { Coupon } from '@/types';

/** Seed promo codes. The server loads these into SQLite on first run; admins manage them afterwards. */
export const coupons: Coupon[] = [
  { code: 'WELCOME10', type: 'percent', value: 10, minSubtotal: 0, description: '10% off your first order', expiresAt: '2027-12-31T23:59:59Z' },
  { code: 'SAVE5', type: 'fixed', value: 500, minSubtotal: 3000, description: '£5 off when you spend £30', expiresAt: '2027-06-30T23:59:59Z' },
  { code: 'FREEDEL', type: 'freeship', value: 0, minSubtotal: 0, description: 'Free standard tracked delivery', expiresAt: '2027-12-31T23:59:59Z' },
  { code: 'BUNDLE15', type: 'percent', value: 15, minSubtotal: 6000, description: '15% off orders of £60+', expiresAt: '2026-12-31T23:59:59Z' },
  { code: 'SUMMER20', type: 'percent', value: 20, minSubtotal: 0, description: '20% off (expired summer promo)', expiresAt: '2026-08-31T23:59:59Z' },
];

export const findCoupon = (code: string) => coupons.find((c) => c.code === code.trim().toUpperCase());

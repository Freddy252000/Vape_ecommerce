import type { Coupon } from '@/types';

export const coupons: Coupon[] = [
  { code: 'TRADE10', type: 'percent', value: 10, minSubtotal: 0, description: '10% off your first trade order', expiresAt: '2027-12-31T23:59:59Z' },
  { code: 'FIRST25', type: 'fixed', value: 2500, minSubtotal: 25000, description: '£25 off orders of £250+ ex VAT', expiresAt: '2027-06-30T23:59:59Z' },
  { code: 'FREEDEL', type: 'freeship', value: 0, minSubtotal: 0, description: 'Free standard tracked delivery', expiresAt: '2027-12-31T23:59:59Z' },
  { code: 'BULK15', type: 'percent', value: 15, minSubtotal: 100000, description: '15% off orders of £1,000+ ex VAT', expiresAt: '2026-12-31T23:59:59Z' },
  { code: 'SUMMER20', type: 'percent', value: 20, minSubtotal: 0, description: '20% off (expired summer promo)', expiresAt: '2026-08-31T23:59:59Z' },
];

export const findCoupon = (code: string) => coupons.find((c) => c.code === code.trim().toUpperCase());

import type { PaymentMethod, Pence, ShippingMethod } from '@/types';

/** Quantity breaks applied per order line. */
export const TIERS = [
  { min: 1, off: 0, name: 'Starter' },
  { min: 10, off: 5, name: 'Retailer' },
  { min: 50, off: 10, name: 'Stockist' },
  { min: 100, off: 15, name: 'Distributor' },
] as const;

export const VAT_RATE = 0.2;
export const MIN_ORDER: Pence = 5000; // £50 ex VAT
export const FREE_SHIPPING_THRESHOLD: Pence = 15000; // £150 ex VAT, standard delivery
export const SHIPPING_RATES: Record<ShippingMethod, Pence> = { standard: 695, nextday: 1295 };
export const SHIPPING_LABELS: Record<ShippingMethod, { name: string; eta: string; days: number }> = {
  standard: { name: 'Standard tracked', eta: '2–3 working days', days: 3 },
  nextday: { name: 'Next working day', eta: 'Order by 3 pm', days: 1 },
};
export const MAX_QTY_PER_LINE = 999;
export const LOW_STOCK_THRESHOLD = 25;

export const PAYMENT_LABELS: Record<PaymentMethod, string> = {
  card: 'Card (simulated)',
  invoice: '30-day trade invoice (demo)',
  bank: 'Bank transfer (demo)',
  paypal: 'PayPal (demo)',
};

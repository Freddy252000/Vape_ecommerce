import type { PaymentMethod, Pence, ShippingMethod } from '@/types';

/** Retail rules. All prices include VAT at 20%. */
export const VAT_RATE = 0.2;
export const FREE_SHIPPING_THRESHOLD: Pence = 2500; // £25, standard delivery
export const SHIPPING_RATES: Record<ShippingMethod, Pence> = { standard: 349, nextday: 599 };
export const SHIPPING_LABELS: Record<ShippingMethod, { name: string; eta: string; days: number }> = {
  standard: { name: 'Standard tracked', eta: '2–3 working days', days: 3 },
  nextday: { name: 'Next working day', eta: 'Order by 3 pm', days: 1 },
};
/** Per-product purchase limit for a single retail order (responsible retailing). */
export const MAX_QTY_PER_LINE = 10;
export const LOW_STOCK_THRESHOLD = 25;

export const PAYMENT_LABELS: Record<PaymentMethod, string> = {
  card: 'Card (simulated)',
  paypal: 'PayPal (demo)',
  applepay: 'Apple Pay (demo)',
  googlepay: 'Google Pay (demo)',
};

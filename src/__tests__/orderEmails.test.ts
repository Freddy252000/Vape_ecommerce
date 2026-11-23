import { describe, expect, it } from 'vitest';
import type { Order } from '@/types';

import { orderTemplateParams } from '@/services/email/orderEmails';

const order = {
  id: 'o1', number: 'VS-1001', customerId: null, email: 'a@b.test', customerName: 'Sam <b>', phone: '07700 900000',
  createdAt: '2026-11-23T10:30:00Z',
  lines: [{ productId: 'p', name: 'Cloudburst Reload 600', meta: 'Blue Razz Lemonade', brand: 'Cloudburst', model: {}, unitPrice: 899, basePrice: 899, quantity: 3 }],
  totals: { subtotal: 2697, couponDiscount: 0, shipping: 0, vat: 450, total: 2697 },
  shippingMethod: 'standard', paymentMethod: 'card', paymentLabel: 'Visa •••• 4242', paymentStatus: 'paid', status: 'processing',
  address: { fullName: 'Sam <b>', phone: '07700 900000', line1: '1 High St', city: 'Leeds', county: '', postcode: 'LS1 1AA', country: 'United Kingdom' },
  estimatedDelivery: '2026-11-26T00:00:00Z', accessKey: 'secret',
} as unknown as Order;

describe('order email params', () => {
  it('formats money, links and items', () => {
    const p = orderTemplateParams(order, undefined, 'https://shop.example');
    expect(p.total).toBe('£26.97');
    expect(p.item_count).toBe('3');
    expect(p.order_url).toBe('https://shop.example/order-confirmation/o1?key=secret');
    expect(p.admin_order_url).toBe('https://shop.example/admin/orders/o1');
    expect(p.items_html).toContain('Cloudburst Reload 600');
    expect(p.totals_html).toContain('Free');
    expect(p.totals_html).not.toContain('Discount');
  });

  it('escapes customer-entered text inside HTML blocks', () => {
    const p = orderTemplateParams(order, undefined, 'https://shop.example');
    expect(p.address_html).toContain('Sam &lt;b&gt;');
    expect(p.address_html).not.toContain('<b>');
  });
});

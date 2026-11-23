import type { Order, StoreSettings } from '@/types';
import { SHIPPING_LABELS } from '@/constants/pricing';
import { EMAILJS } from '@/config/emailjs';

/**
 * Order emails through EmailJS (https://www.emailjs.com/docs/rest-api/send/), sent from the browser
 * right after the server confirms the order. Settings live in src/config/emailjs.ts (public key only).
 */
export const emailEnabled = Boolean(EMAILJS.serviceId && EMAILJS.publicKey);

const gbp = new Intl.NumberFormat('en-GB', { style: 'currency', currency: 'GBP' });
const money = (pence: number) => gbp.format(pence / 100);
const esc = (s: unknown) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
const date = (iso: string, withTime = false) => {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString('en-GB', { timeZone: 'Europe/London', weekday: withTime ? undefined : 'long', day: 'numeric', month: 'long', year: 'numeric', ...(withTime ? { hour: '2-digit', minute: '2-digit' } : {}) });
};

/** Everything both templates can use. HTML values are pre-escaped; use {{{triple braces}}} for *_html in EmailJS. */
export function orderTemplateParams(o: Order, store?: StoreSettings, siteUrl = '') {
  const td = 'padding:10px 0;border-bottom:1px solid #eee;font-size:14px;';
  const items_html = `<table width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;">${o.lines.map((l) => `
<tr><td style="${td}"><strong>${esc(l.name)}</strong><br><span style="color:#777;font-size:12px;">${esc(l.brand)}${l.meta ? ' · ' + esc(l.meta) : ''}</span></td>
<td style="${td}text-align:center;white-space:nowrap;">× ${l.quantity}</td>
<td style="${td}text-align:right;white-space:nowrap;">${money(l.unitPrice * l.quantity)}</td></tr>`).join('')}</table>`;

  const t = o.totals;
  const ship = SHIPPING_LABELS[o.shippingMethod];
  const row = (label: string, value: string, bold = false) =>
    `<tr><td style="padding:4px 0;font-size:14px;${bold ? 'font-weight:bold;font-size:16px;' : 'color:#555;'}">${label}</td><td style="padding:4px 0;text-align:right;font-size:14px;${bold ? 'font-weight:bold;font-size:16px;' : ''}">${value}</td></tr>`;
  const totals_html = `<table width="100%" cellpadding="0" cellspacing="0">${[
    row('Subtotal', money(t.subtotal)),
    t.couponDiscount > 0 ? row(`Discount${o.couponCode ? ` (${esc(o.couponCode)})` : ''}`, '−' + money(t.couponDiscount)) : '',
    row(esc(ship?.name ?? o.shippingMethod), t.shipping > 0 ? money(t.shipping) : 'Free'),
    row('Total', money(t.total), true),
    `<tr><td colspan="2" style="padding-top:2px;font-size:12px;color:#777;">Includes ${money(t.vat)} VAT at 20%</td></tr>`,
  ].join('')}</table>`;

  const a = o.address;
  const address_html = [a.fullName, a.line1, a.city, a.county, a.postcode, a.country].filter(Boolean).map(esc).join('<br>');

  return {
    order_number: o.number,
    order_date: date(o.createdAt, true),
    customer_name: o.customerName,
    customer_email: o.email,
    customer_phone: o.phone,
    customer_type: o.customerId ? 'Registered customer' : 'Guest checkout',
    item_count: String(o.lines.reduce((n, l) => n + l.quantity, 0)),
    items_html,
    totals_html,
    address_html,
    total: money(t.total),
    shipping_method: `${ship?.name ?? o.shippingMethod} (${ship?.eta ?? ''})`,
    estimated_delivery: date(o.estimatedDelivery),
    payment_method: o.paymentLabel,
    payment_status: o.paymentStatus,
    order_url: siteUrl ? `${siteUrl}/order-confirmation/${o.id}${o.accessKey ? `?key=${o.accessKey}` : ''}` : '',
    admin_order_url: siteUrl ? `${siteUrl}/admin/orders/${o.id}` : '',
    site_url: siteUrl,
    ...storeParams(store, siteUrl),
  };
}

/** Store branding and contact details: {{store_name}}, {{{store_header_html}}}, {{{store_contact_html}}}. */
function storeParams(st: StoreSettings | undefined, siteUrl: string) {
  if (!st) return { store_name: '', store_email: '', store_phone: '', store_header_html: '', store_contact_html: '' };
  const logo = st.logoUrl && siteUrl ? `${siteUrl}${st.logoUrl}` : '';
  const store_header_html = logo
    ? `<img src="${esc(logo)}" alt="${esc(st.storeName)}" style="max-height:48px;max-width:220px;display:block;border:0;">`
    : `<div style="font-size:20px;font-weight:bold;color:#ffffff;">${esc(st.storeName)}</div>`;
  const join = (parts: (string | false)[], sep: string) => parts.filter(Boolean).join(sep);
  const store_contact_html = join([
    `<strong>${esc(st.storeName)}</strong>`,
    join([st.addressLine1, st.addressLine2, st.city, st.postcode, st.country].map((x) => x && esc(x)), ', '),
    join([st.phone && `Tel: ${esc(st.phone)}`, st.email && `<a href="mailto:${esc(st.email)}" style="color:#5b4dff;">${esc(st.email)}</a>`], ' · '),
    st.openingHours && esc(st.openingHours),
    join([st.companyName && esc(st.companyName), st.companyNumber && `Company no. ${esc(st.companyNumber)}`, st.vatNumber && `VAT no. ${esc(st.vatNumber)}`], ' · '),
  ], '<br>');
  return { store_name: st.storeName, store_email: st.email, store_phone: st.phone, store_header_html, store_contact_html };
}

async function send(templateId: string, params: Record<string, string>) {
  const res = await fetch('https://api.emailjs.com/api/v1.0/email/send', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ service_id: EMAILJS.serviceId, template_id: templateId, user_id: EMAILJS.publicKey, template_params: params }),
    keepalive: true, // finish sending even if the shopper closes the tab straight after ordering
  });
  if (!res.ok) throw new Error(`EmailJS ${res.status}: ${await res.text().catch(() => '')}`);
}

/** Fire-and-forget: never throws, so an email problem can't spoil a placed order. */
export async function sendOrderEmails(order: Order, store?: StoreSettings): Promise<void> {
  if (!emailEnabled) return;
  const p = orderTemplateParams(order, store, window.location.origin);
  const adminTo = EMAILJS.adminEmail || store?.email || '';
  const jobs: Promise<void>[] = [];
  if (EMAILJS.customerTemplateId) jobs.push(send(EMAILJS.customerTemplateId, { ...p, to_email: order.email, to_name: order.customerName, reply_to: store?.email ?? '' }));
  if (EMAILJS.adminTemplateId && adminTo) jobs.push(send(EMAILJS.adminTemplateId, { ...p, to_email: adminTo, to_name: store?.contactName || 'Store admin', reply_to: order.email }));
  const results = await Promise.allSettled(jobs);
  for (const r of results) if (r.status === 'rejected') console.error(`[email] order ${order.number}:`, r.reason instanceof Error ? r.reason.message : r.reason);
}

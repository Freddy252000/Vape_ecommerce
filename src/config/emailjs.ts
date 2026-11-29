/**
 * EmailJS settings for order emails, sent from the browser after checkout.
 * Copy these from your EmailJS dashboard (https://dashboard.emailjs.com).
 *
 * Only the PUBLIC key goes here. Never put the Private Key in frontend code.
 * Leave serviceId empty to switch order emails off.
 */
export const EMAILJS = {
  /** Email Services → your service → Service ID */
  serviceId: 'service_mhtyt1z',
  /** Account → General → Public Key */
  publicKey: 'zG_48fJq7TEspLWeQ',
  /** Email Templates → "Order confirmation" (customer) → Template ID */
  customerTemplateId: 'template_8ccqkqe',
  /** Email Templates → "New order" (admin) → Template ID */
  adminTemplateId: 'template_fuznwcc',
  /** Inbox that receives new-order alerts. Empty = the contact email from Admin → Settings. */
  adminEmail: 'sales@cherryretail.co.uk',
};

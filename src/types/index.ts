/** All money values are integer pence. Retail prices include VAT; `cost` is ex VAT. */
export type Pence = number;

export type ModelKind = 'stick' | 'pods' | 'podkit' | 'bottle' | 'chubby' | 'coil' | 'can' | 'bar' | 'pouch' | 'tube';

export interface ModelSpec {
  kind: ModelKind;
  body: string;   // main colour
  accent: string; // secondary colour
  liquid?: string;
  /** Optional product photo (e.g. /products/x.jpg). When set it is shown instead of the 3D model. */
  image?: string;
}

export type NicType = 'salt' | 'freebase' | 'none';

/** Top-level store sections: vapes and sweets are browsed separately. */
export type Department = 'vapes' | 'sweets';

export interface Category {
  slug: string; name: string; short: string; tagline: string; description: string; department: Department; model: ModelSpec;
  /** Background colour of the round "Pick a craving" tile on the home page. */
  tint?: string;
}
export interface Brand { id: string; name: string; tagline: string; department: Department }

export interface Product {
  id: string;
  slug: string;
  name: string;
  brandId: string;
  categorySlug: string;
  flavour?: string;
  flavourNotes?: string;
  nicType: NicType;
  nicotine: string;          // e.g. "20mg nic salt"
  meta: string;              // short line under the name, e.g. "10ml · 20mg"
  packSize: number;          // units per pack sold
  description: string;
  highlights: string[];
  specs: Record<string, string>;
  price: Pence;              // retail price per pack, inc VAT
  wasPrice?: Pence;          // previous retail price when on offer
  cost?: Pence;              // unit cost ex VAT — admin API only, never sent to shoppers
  rating: number;
  reviewCount: number;
  stock: number;
  sold: number;
  sku: string;
  barcode: string;
  model: ModelSpec;
  createdAt: string;
  tags: string[];
  active?: boolean;          // false hides the product from the shop (admin only)
}

export type ReviewStatus = 'published' | 'hidden';
export interface Review { id: string; productId: string; author: string; rating: number; title: string; body: string; date: string; verified: boolean; status?: ReviewStatus; productName?: string }

export type CouponType = 'percent' | 'fixed' | 'freeship';
export interface Coupon { code: string; type: CouponType; value: number; minSubtotal: Pence; description: string; expiresAt: string; active?: boolean; uses?: number }

export interface CartItem { productId: string; quantity: number }

export type ShippingMethod = 'standard' | 'nextday';
export type PaymentMethod = 'card' | 'paypal' | 'applepay' | 'googlepay';

export interface Address {
  id: string; label: string; fullName: string; phone: string;
  line1: string; city: string; county: string; postcode: string; country: string; isDefault: boolean;
}

export type Role = 'customer' | 'admin';

export interface Customer {
  id: string; role: Role; name: string; email: string; phone: string; dateOfBirth?: string; marketing: boolean;
  createdAt: string; addresses: Address[];
}
export type PublicCustomer = Customer;

export type OrderStatus = 'processing' | 'dispatched' | 'out_for_delivery' | 'delivered' | 'cancelled';
export type PaymentStatus = 'paid' | 'awaiting' | 'refunded';

export interface OrderLine { productId: string; name: string; meta: string; brand: string; model: ModelSpec; unitPrice: Pence; basePrice: Pence; quantity: number; unitCost?: Pence }

export interface Totals {
  subtotal: Pence;       // goods, inc VAT
  couponDiscount: Pence;
  shipping: Pence;       // inc VAT
  vat: Pence;            // VAT included in the total
  total: Pence;          // amount paid, inc VAT
}

export interface OrderEvent { status: OrderStatus | 'note' | 'payment'; at: string; note?: string; by?: string }

export interface Order {
  id: string; number: string; customerId: string | null; email: string; customerName: string; phone: string;
  createdAt: string; lines: OrderLine[]; totals: Totals; couponCode?: string;
  shippingMethod: ShippingMethod; paymentMethod: PaymentMethod; paymentLabel: string; paymentStatus: PaymentStatus;
  status: OrderStatus; address: Omit<Address, 'id' | 'label' | 'isDefault'>; estimatedDelivery: string;
  events?: OrderEvent[];
  accessKey?: string;    // lets a guest view their confirmation page; returned once at checkout
}

/** Store details the admin edits under Settings. Empty strings mean "not set". */
export interface StoreSettings {
  storeName: string; tagline: string; aboutText: string; footerText: string;
  /** Public URL of the uploaded logo ('' = text wordmark built from the store name). */
  logoUrl: string;
  contactName: string; email: string; phone: string; whatsapp: string; openingHours: string;
  addressLine1: string; addressLine2: string; city: string; postcode: string; country: string;
  companyName: string; companyNumber: string; vatNumber: string;
  /** Registered office address, printed in the footer with the company details. */
  registeredOffice: string;
  instagram: string; facebook: string; tiktok: string;
  updatedAt?: string;
}

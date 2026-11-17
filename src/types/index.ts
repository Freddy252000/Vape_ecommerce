/** All money values are integer pence, ex VAT unless named otherwise. */
export type Pence = number;

export type ModelKind = 'stick' | 'pods' | 'podkit' | 'bottle' | 'chubby' | 'coil';

export interface ModelSpec {
  kind: ModelKind;
  body: string;   // main colour
  accent: string; // secondary colour
  liquid?: string;
}

export type NicType = 'salt' | 'freebase' | 'none';

export interface Category { slug: string; name: string; short: string; tagline: string; description: string; model: ModelSpec }
export interface Brand { id: string; name: string; tagline: string }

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
  price: Pence;              // trade price per pack, ex VAT
  wasPrice?: Pence;          // previous trade price when on deal
  rrp: Pence;                // recommended retail price per pack, inc VAT
  rating: number;
  reviewCount: number;
  stock: number;
  sold: number;
  sku: string;
  barcode: string;
  model: ModelSpec;
  createdAt: string;
  tags: string[];
}

export interface Review { id: string; productId: string; author: string; business?: string; rating: number; title: string; body: string; date: string; verified: boolean }

export type CouponType = 'percent' | 'fixed' | 'freeship';
export interface Coupon { code: string; type: CouponType; value: number; minSubtotal: Pence; description: string; expiresAt: string }

export interface CartItem { productId: string; quantity: number }

export type ShippingMethod = 'standard' | 'nextday';
export type PaymentMethod = 'card' | 'invoice' | 'bank' | 'paypal';

export interface Address {
  id: string; label: string; fullName: string; company?: string; phone: string;
  line1: string; city: string; county: string; postcode: string; country: string; isDefault: boolean;
}

export interface Customer {
  id: string; name: string; email: string; phone: string; company: string; vatNumber?: string;
  passwordHash: string; createdAt: string; addresses: Address[];
}
export type PublicCustomer = Omit<Customer, 'passwordHash'>;

export type OrderStatus = 'processing' | 'dispatched' | 'out_for_delivery' | 'delivered' | 'cancelled';
export type PaymentStatus = 'paid' | 'awaiting' | 'refunded';

export interface OrderLine { productId: string; name: string; meta: string; brand: string; model: ModelSpec; unitPrice: Pence; basePrice: Pence; quantity: number }

export interface Totals {
  subtotal: Pence;       // after tier discounts, ex VAT
  tierSavings: Pence;
  couponDiscount: Pence;
  shipping: Pence;       // ex VAT
  vat: Pence;
  total: Pence;          // inc VAT
}

export interface Order {
  id: string; number: string; customerId: string | null; email: string; customerName: string; company?: string; phone: string;
  createdAt: string; lines: OrderLine[]; totals: Totals; couponCode?: string;
  shippingMethod: ShippingMethod; paymentMethod: PaymentMethod; paymentLabel: string; paymentStatus: PaymentStatus;
  status: OrderStatus; address: Omit<Address, 'id' | 'label' | 'isDefault'>; estimatedDelivery: string; poNumber?: string;
}

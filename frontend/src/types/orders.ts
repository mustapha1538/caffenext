import type { CartQuote, CartLine } from "./cart";
export interface CheckoutQuote extends CartQuote {
  shippingFeeCentimes: number;
  totalCentimes: number;
  country: "MA";
  paymentMethod: "cod";
  expiresAt: number;
  quoteToken: string;
}
export interface ShippingAddress {
  name: string;
  phone: string;
  addressLine1: string;
  addressLine2: string;
  city: string;
  postalCode: string;
  country: "MA";
}
export type OrderStatus =
  | "pending"
  | "confirmed"
  | "processing"
  | "shipped"
  | "postponed"
  | "delivered"
  | "cancelled";
export interface OrderSummary {
  id: string;
  orderNumber: string;
  status: OrderStatus;
  paymentStatus: "unpaid" | "paid";
  paymentMethod: "cod";
  currency: "MAD";
  totalCentimes: number;
  itemCount: number;
  createdAt: string;
  customerName: string;
  city: string;
}
export interface OrderDetails extends OrderSummary {
  items: (CartLine & {
    name: string;
    sku: string;
    slug: string;
    variantName: string | null;
    image: { url: string; alt: string } | null;
    unitPriceCentimes: number;
    lineTotalCentimes: number;
  })[];
  shippingAddress: ShippingAddress;
  contactEmail: string;
  notes: string;
  subtotalCentimes: number;
  shippingFeeCentimes: number;
  version: number;
  history: {
    status: OrderStatus;
    paymentStatus: "unpaid" | "paid";
    at: string;
    note: string;
  }[];
}
export interface OrderList {
  orders: OrderSummary[];
  page: number;
  total: number;
  limit: number;
}

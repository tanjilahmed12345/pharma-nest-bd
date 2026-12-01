import { PaymentMethod } from './common';
import { Address } from './address';
import { OrderItem } from './order';
import type { DeliveryQuote } from '@/lib/delivery';

export interface CheckoutPayload {
  userId: string;
  items: OrderItem[];
  shippingAddress: Address;
  paymentMethod: PaymentMethod;
  prescriptionId?: string;
  couponCode?: string;
  note?: string;
  senderNumber?: string;
  transactionId?: string;
}

export interface OrderPreview {
  items: OrderItem[];
  itemCount: number;
  /** Sum of effective (already product-discounted) line totals. */
  subtotal: number;
  /** Coupon discount only (same meaning as Order.discount). */
  discount: number;
  /** Informational "You save": list price minus sale price. Never subtracted from the total. */
  productSavings: number;
  deliveryCharge: number;
  /** Delivery ETA/zone for the district used, or null when no recognised district. */
  delivery: DeliveryQuote | null;
  /** The coupon the customer entered with its evaluation, or null. */
  coupon: (CouponResult & { code: string }) | null;
  total: number;
  hasPrescriptionItems: boolean;
  warnings: string[];
}

export interface CouponResult {
  valid: boolean;
  discountAmount: number;
  message: string;
}

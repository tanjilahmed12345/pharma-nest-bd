/**
 * Build the "Order on WhatsApp" link. Pure, no I/O.
 * The message is plain text in English (the store team reads it); the whole text is
 * URL-encoded once, here, so callers never double-encode.
 */
import { CURRENCY } from '@/lib/constants';

export interface WhatsAppLine {
  name: string;
  strength?: string;
  quantity: number;
  /** Effective unit price in BDT. */
  unitPrice: number;
}

export interface WhatsAppCartInput {
  lines: WhatsAppLine[];
  /** Grand total in BDT (after coupon and delivery). */
  total: number;
  /** Delivery district; omitted from the message when empty. */
  district?: string | null;
  deliveryCharge?: number;
  couponCode?: string | null;
  hasPrescriptionItems?: boolean;
}

/** wa.me caps the prefilled text; long carts are summarised after this many lines. */
export const MAX_WHATSAPP_LINES = 15;

function taka(amount: number): string {
  return `${CURRENCY}${amount.toFixed(2)}`;
}

export function buildCartWhatsAppMessage(input: WhatsAppCartInput): string {
  const out: string[] = ['Hello PharmaNest BD, I would like to order:', ''];
  const shown = input.lines.slice(0, MAX_WHATSAPP_LINES);
  shown.forEach((line, i) => {
    // Seed names already carry the strength ("Napa 500mg"); do not repeat it.
    const showStrength =
      !!line.strength && line.strength !== 'N/A' && !line.name.toLowerCase().includes(line.strength.toLowerCase());
    const label = showStrength ? `${line.name} ${line.strength}` : line.name;
    out.push(`${i + 1}. ${label} x ${line.quantity} = ${taka(line.unitPrice * line.quantity)}`);
  });
  const hidden = input.lines.length - shown.length;
  if (hidden > 0) out.push(`...and ${hidden} more item${hidden === 1 ? '' : 's'}`);
  out.push('');
  if (input.couponCode) out.push(`Coupon: ${input.couponCode}`);
  if (typeof input.deliveryCharge === 'number') {
    out.push(`Delivery: ${input.deliveryCharge === 0 ? 'Free' : taka(input.deliveryCharge)}`);
  }
  out.push(`Total: ${taka(input.total)}`);
  const district = input.district?.trim();
  if (district) out.push(`Deliver to: ${district}`);
  if (input.hasPrescriptionItems) out.push('Note: some items need a prescription. I will send it here.');
  return out.join('\n');
}

export function buildWhatsAppUrl(phoneNumber: string, message: string): string {
  const digits = phoneNumber.replace(/\D/g, '');
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}

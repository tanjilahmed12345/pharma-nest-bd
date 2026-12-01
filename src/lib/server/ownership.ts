interface Owned {
  userId: string;
}

/**
 * Defence in depth for customer order views. New orders can only reference the
 * buyer's own address and prescription, but rows written before that check
 * existed could point at someone else's. Never return those relations.
 */
export function scrubForeignRelations<
  T extends { shippingAddress?: Owned | null; prescription?: Owned | null },
>(order: T, userId: string): T {
  const copy = { ...order };
  if (copy.shippingAddress && copy.shippingAddress.userId !== userId) {
    copy.shippingAddress = null;
  }
  if (copy.prescription && copy.prescription.userId !== userId) {
    copy.prescription = null;
  }
  return copy;
}

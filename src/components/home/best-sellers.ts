import { OrderStatus, type Order, type Product } from '@/types';

/**
 * Rank products by units ordered (cancelled and rejected orders do not count),
 * with review count as a tie-breaker and as the only signal when nothing has been
 * ordered yet. Only active, in-stock products with some signal are returned.
 */
export function rankBestSellers(
  products: Product[],
  orders: Order[],
  reviewCountFor: (productId: string) => number,
  limit = 8,
): Product[] {
  const sold = new Map<string, number>();
  for (const order of orders) {
    if (order.orderStatus === OrderStatus.CANCELLED || order.orderStatus === OrderStatus.REJECTED) continue;
    for (const item of order.items) {
      sold.set(item.productId, (sold.get(item.productId) ?? 0) + item.quantity);
    }
  }

  return products
    .filter((p) => p.isActive && p.stockQty > 0)
    .map((product) => ({
      product,
      units: sold.get(product.id) ?? 0,
      reviews: reviewCountFor(product.id),
    }))
    .filter((row) => row.units > 0 || row.reviews > 0)
    .sort(
      (a, b) =>
        b.units - a.units || b.reviews - a.reviews || a.product.name.localeCompare(b.product.name),
    )
    .slice(0, limit)
    .map((row) => row.product);
}

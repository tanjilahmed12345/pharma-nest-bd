import { describe, expect, it } from 'vitest';
import { OrderStatus, type Order, type Product } from '@/types';
import { rankBestSellers } from './best-sellers';

const product = (id: string, overrides: Partial<Product> = {}) =>
  ({ id, name: id, isActive: true, stockQty: 5, ...overrides }) as Product;

const order = (status: OrderStatus, items: [string, number][]) =>
  ({
    orderStatus: status,
    items: items.map(([productId, quantity]) => ({ productId, quantity })),
  }) as Order;

describe('rankBestSellers', () => {
  const products = [product('a'), product('b'), product('c'), product('d')];

  it('ranks by units ordered and ignores cancelled and rejected orders', () => {
    const orders = [
      order(OrderStatus.DELIVERED, [['a', 1], ['b', 3]]),
      order(OrderStatus.CANCELLED, [['c', 50]]),
      order(OrderStatus.REJECTED, [['d', 50]]),
    ];
    expect(rankBestSellers(products, orders, () => 0).map((p) => p.id)).toEqual(['b', 'a']);
  });

  it('uses review count as a tie-breaker and as the only signal without orders', () => {
    const reviews: Record<string, number> = { a: 1, b: 4, c: 2 };
    expect(rankBestSellers(products, [], (id) => reviews[id] ?? 0).map((p) => p.id)).toEqual(['b', 'c', 'a']);
  });

  it('drops inactive and out-of-stock products and respects the limit', () => {
    const list = [product('a', { isActive: false }), product('b', { stockQty: 0 }), product('c'), product('d')];
    const orders = [order(OrderStatus.DELIVERED, [['a', 9], ['b', 9], ['c', 2], ['d', 1]])];
    expect(rankBestSellers(list, orders, () => 0, 1).map((p) => p.id)).toEqual(['c']);
  });
});

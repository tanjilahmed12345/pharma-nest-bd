import { create } from 'zustand';
import { Cart, CartItem, Product } from '@/types';
import { MAX_CART_LINE_QUANTITY } from '@/lib/constants';
import { storage } from '@/lib/storage/local-storage';
import { STORAGE_KEYS } from '@/lib/storage/storage-keys';
import { nowISO } from '@/lib/utils';

interface CartState {
  cart: Cart;
  loadCart: () => void;
  /** Returns how many units were actually added (clamped to stock and the line cap). */
  addItem: (productId: string, quantity?: number) => number;
  removeItem: (productId: string) => void;
  updateQuantity: (productId: string, quantity: number) => void;
  clearCart: () => void;
  setCoupon: (code: string | undefined) => void;
  getItemCount: () => number;
}

const emptyCart: Cart = { items: [], updatedAt: nowISO() };

/**
 * Most units of a product one cart line may hold: min(stockQty, 100). Stock is read from
 * the same localStorage catalogue the repositories use. An unknown product is held to the
 * line cap only (the server re-checks stock when the order is placed).
 */
export function getLineLimit(productId: string): number {
  const products = storage.get<Product[]>(STORAGE_KEYS.PRODUCTS);
  const product = products?.find((p) => p.id === productId);
  if (!product) return MAX_CART_LINE_QUANTITY;
  const stock = Number.isFinite(product.stockQty) ? Math.floor(product.stockQty) : 0;
  return Math.max(0, Math.min(stock, MAX_CART_LINE_QUANTITY));
}

function persistCart(cart: Cart) {
  storage.set(STORAGE_KEYS.CART, cart);
}

export const useCartStore = create<CartState>((set, get) => ({
  cart: emptyCart,

  loadCart: () => {
    const cart = storage.get<Cart>(STORAGE_KEYS.CART) || emptyCart;
    set({ cart });
  },

  addItem: (productId, quantity = 1) => {
    const { cart } = get();
    const existing = cart.items.find((i) => i.productId === productId);
    const current = existing?.quantity ?? 0;
    const limit = getLineLimit(productId);
    const next = Math.min(current + Math.max(0, Math.floor(quantity)), limit);

    if (next <= 0 || next === current) return 0;

    const newItems: CartItem[] = existing
      ? cart.items.map((i) => (i.productId === productId ? { ...i, quantity: next } : i))
      : [...cart.items, { productId, quantity: next, addedAt: nowISO() }];

    const newCart: Cart = { ...cart, items: newItems, updatedAt: nowISO() };
    persistCart(newCart);
    set({ cart: newCart });
    return next - current;
  },

  removeItem: (productId) => {
    const { cart } = get();
    const newCart: Cart = {
      ...cart,
      items: cart.items.filter((i) => i.productId !== productId),
      updatedAt: nowISO(),
    };
    persistCart(newCart);
    set({ cart: newCart });
  },

  updateQuantity: (productId, quantity) => {
    if (quantity <= 0) {
      get().removeItem(productId);
      return;
    }
    const limit = getLineLimit(productId);
    if (limit <= 0) {
      get().removeItem(productId);
      return;
    }
    const clamped = Math.min(Math.floor(quantity), limit);
    const { cart } = get();
    const newCart: Cart = {
      ...cart,
      items: cart.items.map((i) =>
        i.productId === productId ? { ...i, quantity: clamped } : i
      ),
      updatedAt: nowISO(),
    };
    persistCart(newCart);
    set({ cart: newCart });
  },

  clearCart: () => {
    const newCart = { ...emptyCart, updatedAt: nowISO() };
    persistCart(newCart);
    set({ cart: newCart });
  },

  setCoupon: (code) => {
    const { cart } = get();
    const newCart: Cart = { ...cart, couponCode: code, updatedAt: nowISO() };
    persistCart(newCart);
    set({ cart: newCart });
  },

  getItemCount: () => {
    return get().cart.items.reduce((sum, i) => sum + i.quantity, 0);
  },
}));

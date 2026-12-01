import type { Product } from '@/types';
import { LOW_STOCK_THRESHOLD } from '@/lib/constants/admin';

export type StockFilter = 'all' | 'in_stock' | 'low' | 'out';
export type ProductSort = 'newest' | 'name_asc' | 'name_desc' | 'price_asc' | 'price_desc' | 'stock_asc' | 'stock_desc';
export type StockLevel = 'out' | 'low' | 'ok';

export interface ProductListQuery {
  search: string;
  categoryId: string; // '' = every category
  stock: StockFilter;
  sort: ProductSort;
}

export const DEFAULT_PRODUCT_QUERY: ProductListQuery = { search: '', categoryId: '', stock: 'all', sort: 'newest' };

export const STOCK_FILTER_OPTIONS: { value: StockFilter; label: string }[] = [
  { value: 'all', label: 'All stock levels' },
  { value: 'in_stock', label: 'In stock' },
  { value: 'low', label: `Low stock (${LOW_STOCK_THRESHOLD} or fewer)` },
  { value: 'out', label: 'Out of stock' },
];

export const PRODUCT_SORT_OPTIONS: { value: ProductSort; label: string }[] = [
  { value: 'newest', label: 'Newest first' },
  { value: 'name_asc', label: 'Name A to Z' },
  { value: 'name_desc', label: 'Name Z to A' },
  { value: 'price_asc', label: 'Price low to high' },
  { value: 'price_desc', label: 'Price high to low' },
  { value: 'stock_asc', label: 'Stock low to high' },
  { value: 'stock_desc', label: 'Stock high to low' },
];

export function getStockLevel(product: Pick<Product, 'stockQty'>): StockLevel {
  if (product.stockQty <= 0) return 'out';
  return product.stockQty <= LOW_STOCK_THRESHOLD ? 'low' : 'ok';
}

/** The price a customer pays: the discount price when there is one. */
export function effectivePrice(product: Pick<Product, 'price' | 'discountPrice'>): number {
  return product.discountPrice || product.price;
}

function matchesStock(product: Product, stock: StockFilter): boolean {
  if (stock === 'all') return true;
  const level = getStockLevel(product);
  if (stock === 'in_stock') return level !== 'out';
  return level === stock;
}

function compare(sort: ProductSort): (a: Product, b: Product) => number {
  switch (sort) {
    case 'name_asc':
      return (a, b) => a.name.localeCompare(b.name);
    case 'name_desc':
      return (a, b) => b.name.localeCompare(a.name);
    case 'price_asc':
      return (a, b) => effectivePrice(a) - effectivePrice(b) || a.name.localeCompare(b.name);
    case 'price_desc':
      return (a, b) => effectivePrice(b) - effectivePrice(a) || a.name.localeCompare(b.name);
    case 'stock_asc':
      return (a, b) => a.stockQty - b.stockQty || a.name.localeCompare(b.name);
    case 'stock_desc':
      return (a, b) => b.stockQty - a.stockQty || a.name.localeCompare(b.name);
    case 'newest':
    default:
      return (a, b) => (a.createdAt < b.createdAt ? 1 : a.createdAt > b.createdAt ? -1 : a.name.localeCompare(b.name));
  }
}

/** Search (name, generic, brand), category and stock filters, then sort. Never mutates the input. */
export function filterAndSortProducts(products: readonly Product[], query: ProductListQuery): Product[] {
  const q = query.search.trim().toLowerCase();
  return products
    .filter((p) => {
      if (query.categoryId && p.categoryId !== query.categoryId) return false;
      if (!matchesStock(p, query.stock)) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.genericName.toLowerCase().includes(q) ||
        p.brand.toLowerCase().includes(q)
      );
    })
    .sort(compare(query.sort));
}

export interface Page<T> {
  items: T[];
  page: number;
  totalPages: number;
  total: number;
  /** 1-based index of the first and last item shown (0 when empty). */
  from: number;
  to: number;
}

/** Slices one page. An out-of-range `page` is clamped, so deleting the last row of the last page lands on the previous page. */
export function paginate<T>(items: readonly T[], page: number, pageSize: number): Page<T> {
  const total = items.length;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const current = Math.min(Math.max(1, page), totalPages);
  const start = (current - 1) * pageSize;
  const slice = items.slice(start, start + pageSize);
  return {
    items: slice,
    page: current,
    totalPages,
    total,
    from: total === 0 ? 0 : start + 1,
    to: start + slice.length,
  };
}

import { catalogService } from '@/services/catalog';
import type { Category, Product } from '@/types';

export const MIN_QUERY_LENGTH = 2;
export const MAX_PRODUCT_SUGGESTIONS = 6;
export const MAX_CATEGORY_SUGGESTIONS = 2;
export const SUGGEST_DEBOUNCE_MS = 120;

export const RECENT_SEARCHES_KEY = 'pharma_recent_searches';
export const MAX_RECENT_SEARCHES = 6;

/** Why a product was suggested. "generic" means only the generic name matched. */
export type MatchedBy = 'brand' | 'generic';

export interface ProductSuggestion {
  product: Product;
  matchedBy: MatchedBy;
}

export interface SuggestionResult {
  products: ProductSuggestion[];
  categories: Category[];
}

/** The slice of the catalog service the suggester needs. Injected in tests. */
export interface SuggestCatalog {
  searchProducts(query: string): Promise<Product[]>;
  getActiveCategories(): Promise<Category[]>;
  getProductsByCategory(categoryId: string): Promise<{ data: Product[] }>;
}

export function normalizeQuery(query: string): string {
  return query.trim().toLowerCase().replace(/\s+/g, ' ');
}

function rank(product: Product, q: string, inMatchedCategory: boolean): { score: number; matchedBy: MatchedBy } {
  const name = product.name.toLowerCase();
  const brand = product.brand.toLowerCase();
  const generic = product.genericName.toLowerCase();

  const brandHit = name.includes(q) || brand.includes(q);
  const genericHit = generic.includes(q);

  let score = 0;
  if (name.startsWith(q) || brand.startsWith(q)) score += 5;
  else if (brandHit) score += 3;
  if (generic.startsWith(q)) score += 4;
  else if (genericHit) score += 2;
  if (inMatchedCategory) score += 1;
  if (product.tags.some((tag) => tag.toLowerCase().includes(q))) score += 0.5;
  if (product.stockQty > 0) score += 0.25;

  return { score, matchedBy: genericHit && !brandHit ? 'generic' : 'brand' };
}

/**
 * Suggestions for the header search box: products matching brand name, generic
 * name, manufacturer or tag, plus products that belong to a category whose name
 * matches. Best matches first; at most a handful so the list stays scannable.
 */
export async function getSuggestions(query: string, catalog: SuggestCatalog = catalogService): Promise<SuggestionResult> {
  const q = normalizeQuery(query);
  if (q.length < MIN_QUERY_LENGTH) return { products: [], categories: [] };

  const [found, allCategories] = await Promise.all([catalog.searchProducts(q), catalog.getActiveCategories()]);

  const categories = allCategories.filter((c) => c.name.toLowerCase().includes(q)).slice(0, MAX_CATEGORY_SUGGESTIONS);

  const byId = new Map<string, Product>();
  const categoryIds = new Set(categories.map((c) => c.id));
  found.forEach((p) => byId.set(p.id, p));
  if (categories.length > 0) {
    const inCategories = await Promise.all(categories.map((c) => catalog.getProductsByCategory(c.id)));
    inCategories.forEach((res) => res.data.forEach((p) => byId.set(p.id, p)));
  }

  const products = [...byId.values()]
    .filter((p) => p.isActive)
    .map((product) => {
      const { score, matchedBy } = rank(product, q, categoryIds.has(product.categoryId));
      return { product, matchedBy, score };
    })
    .sort((a, b) => b.score - a.score || a.product.name.localeCompare(b.product.name))
    .slice(0, MAX_PRODUCT_SUGGESTIONS)
    .map(({ product, matchedBy }) => ({ product, matchedBy }));

  return { products, categories };
}

export interface TextSegment {
  text: string;
  match: boolean;
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/** Split `text` into segments so the parts matching the query can be highlighted. */
export function splitByMatch(text: string, query: string): TextSegment[] {
  const words = [...new Set(normalizeQuery(query).split(' ').filter(Boolean))].sort((a, b) => b.length - a.length);
  if (words.length === 0 || text === '') return [{ text, match: false }];

  const pattern = new RegExp(`(${words.map(escapeRegExp).join('|')})`, 'gi');
  const segments: TextSegment[] = [];
  let lastIndex = 0;
  for (const m of text.matchAll(pattern)) {
    const index = m.index ?? 0;
    if (index > lastIndex) segments.push({ text: text.slice(lastIndex, index), match: false });
    segments.push({ text: m[0], match: true });
    lastIndex = index + m[0].length;
  }
  if (lastIndex < text.length) segments.push({ text: text.slice(lastIndex), match: false });
  return segments.length > 0 ? segments : [{ text, match: false }];
}

/* ------------------------------ recent searches ------------------------------ */

export function loadRecentSearches(): string[] {
  try {
    const raw = localStorage.getItem(RECENT_SEARCHES_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((item): item is string => typeof item === 'string' && item.trim() !== '')
      .slice(0, MAX_RECENT_SEARCHES);
  } catch {
    return [];
  }
}

/** Most recent first, case-insensitive de-duplication, capped. Returns the saved list. */
export function saveRecentSearch(term: string): string[] {
  const clean = term.trim().replace(/\s+/g, ' ');
  if (clean.length < MIN_QUERY_LENGTH) return loadRecentSearches();
  const next = [clean, ...loadRecentSearches().filter((t) => t.toLowerCase() !== clean.toLowerCase())].slice(
    0,
    MAX_RECENT_SEARCHES,
  );
  try {
    localStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(next));
  } catch {
    // Storage full or blocked (private mode): history is a nicety, not a requirement.
  }
  return next;
}

export function clearRecentSearches(): void {
  try {
    localStorage.removeItem(RECENT_SEARCHES_KEY);
  } catch {
    // ignore
  }
}

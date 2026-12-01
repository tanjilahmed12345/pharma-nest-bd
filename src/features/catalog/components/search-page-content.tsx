'use client';

import { useEffect, useState, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { Product } from '@/types';
import { catalogService } from '@/services/catalog';
import { useCartStore } from '@/store/cart.store';
import { useToastStore } from '@/store/toast.store';
import { useTranslation } from '@/lib/i18n/use-translation';

import { Breadcrumb } from '@/components/ui/breadcrumb';
import { ProductGrid } from '@/components/product/product-grid';
import { ProductSearchBar } from '@/components/product/product-search-bar';
import { EmptyState } from '@/components/ui/empty-state';
import { ProductGridSkeleton } from '@/components/ui/loading-skeleton';
import { Search } from 'lucide-react';

function SearchContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const addItem = useCartStore((s) => s.addItem);
  const addToast = useToastStore((s) => s.addToast);
  const { t, tf } = useTranslation();
  const query = searchParams.get('q') || '';
  const [searchInput, setSearchInput] = useState(query);
  // Results are tagged with the query they belong to, so loading and the visible
  // results can be derived from the current URL instead of being set in an effect.
  const [searched, setSearched] = useState<{ query: string; results: Product[] }>({ query: '', results: [] });

  // Keep the input in sync when the URL query changes (back/forward, header search).
  const [syncedQuery, setSyncedQuery] = useState(query);
  if (syncedQuery !== query) {
    setSyncedQuery(query);
    setSearchInput(query);
  }

  useEffect(() => {
    if (!query) return;

    let cancelled = false;
    catalogService
      .searchProducts(query)
      .then((found) => {
        if (!cancelled) setSearched({ query, results: found });
      })
      .catch(() => {
        if (!cancelled) setSearched({ query, results: [] });
      });

    return () => {
      cancelled = true;
    };
  }, [query]);

  const isLoading = query !== '' && searched.query !== query;
  const results = query !== '' && searched.query === query ? searched.results : [];

  const handleSubmit = () => {
    if (searchInput.trim()) {
      router.push(`/search?q=${encodeURIComponent(searchInput.trim())}`);
    }
  };

  return (
    <div className="container-custom py-6">
      <Breadcrumb items={[{ label: t('nav.home'), href: '/' }, { label: t('header.search') }]} className="mb-4" />

      <h1 className="text-2xl md:text-3xl font-bold mb-2">{t('search.resultsTitle')}</h1>
      {query && (
        <p className="text-sm text-muted-foreground mb-4">
          {isLoading ? t('search.searching') : tf(results.length === 1 ? 'search.resultsOne' : 'search.resultsMany', { count: results.length, query })}
        </p>
      )}

      <ProductSearchBar
        value={searchInput}
        onChange={setSearchInput}
        onSubmit={handleSubmit}
        placeholder={t('search.pagePlaceholder')}
        className="mb-6 max-w-xl"
      />

      {!query && (
        <EmptyState
          icon={<Search className="h-12 w-12" />}
          title={t('search.emptyTitle')}
          description={t('search.emptyDesc')}
        />
      )}

      {isLoading && <ProductGridSkeleton />}

      {!isLoading && query && results.length === 0 && (
        <EmptyState
          icon={<Search className="h-12 w-12" />}
          title={tf('search.noResultsFor', { query })}
          description={t('search.noResultsDesc')}
        />
      )}

      {!isLoading && results.length > 0 && (
        <ProductGrid products={results} onAddToCart={(id) => { addItem(id); addToast(t('toast.addedToCart')); }} />
      )}
    </div>
  );
}

export function SearchPageContent() {
  return (
    <Suspense fallback={<div className="container-custom py-6"><ProductGridSkeleton /></div>}>
      <SearchContent />
    </Suspense>
  );
}

'use client';

import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Clock, FolderOpen, Search, TrendingUp, X } from 'lucide-react';
import { MedicineImage } from '@/components/product/medicine-image';
import { Badge } from '@/components/ui/badge';
import { Money } from '@/components/ui/price';
import { POPULAR_SEARCHES } from '@/lib/constants/storefront';
import { interpolate } from '@/lib/i18n/format';
import { useTranslation } from '@/lib/i18n/use-translation';
import { cn } from '@/lib/utils';
import type { Category } from '@/types';
import {
  MIN_QUERY_LENGTH,
  SUGGEST_DEBOUNCE_MS,
  clearRecentSearches,
  getSuggestions,
  loadRecentSearches,
  normalizeQuery,
  saveRecentSearch,
  splitByMatch,
  type ProductSuggestion,
  type SuggestionResult,
} from './search-suggestions';

export interface SearchComboboxProps {
  /** header: compact field with a popup; hero: large field with a popup; sheet: results fill the space below */
  variant?: 'header' | 'hero' | 'sheet';
  autoFocus?: boolean;
  /** Called after the user navigated somewhere (the mobile sheet closes itself here). */
  onDone?: () => void;
  /** Called when Escape is pressed and there is nothing left to close (the mobile sheet closes here). */
  onEscape?: () => void;
  /** Accessible name of the search landmark; make it unique when two search forms share a page. */
  label?: string;
  /** Rendered beside the field (the sheet puts its Cancel button here). */
  trailing?: React.ReactNode;
  className?: string;
}

type Option =
  | { id: string; kind: 'product'; suggestion: ProductSuggestion }
  | { id: string; kind: 'category'; category: Category }
  | { id: string; kind: 'query'; query: string }
  | { id: string; kind: 'term'; term: string; source: 'recent' | 'popular' };

type OptionDraft = Option extends infer O ? (O extends Option ? Omit<O, 'id'> : never) : never;

const POPUP_BASE = 'rounded-xl border border-border bg-card text-card-foreground shadow-xl';

function Highlight({ text, query }: { text: string; query: string }) {
  return (
    <>
      {splitByMatch(text, query).map((segment, i) =>
        segment.match ? (
          <mark key={i} className="rounded-sm bg-primary/15 px-px font-semibold text-inherit">
            {segment.text}
          </mark>
        ) : (
          <span key={i}>{segment.text}</span>
        ),
      )}
    </>
  );
}

export function SearchCombobox({ variant = 'header', autoFocus = false, onDone, onEscape, trailing, label, className }: SearchComboboxProps) {
  const router = useRouter();
  const { t } = useTranslation();
  const baseId = useId();
  const listboxId = `${baseId}-listbox`;
  const hintId = `${baseId}-hint`;
  const isSheet = variant === 'sheet';

  const inputRef = useRef<HTMLInputElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const keyboardNavRef = useRef(false);

  const [query, setQuery] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [result, setResult] = useState<(SuggestionResult & { query: string }) | null>(null);
  const [recent, setRecent] = useState<string[]>([]);

  const normalized = normalizeQuery(query);
  const hasQuery = normalized.length >= MIN_QUERY_LENGTH;
  const open = isSheet || isOpen;

  useEffect(() => {
    if (autoFocus) inputRef.current?.focus();
  }, [autoFocus]);

  // Debounced, race-safe suggestions. The catalog is local so this feels instant.
  useEffect(() => {
    if (normalized.length < MIN_QUERY_LENGTH) return;
    let cancelled = false;
    const timer = setTimeout(async () => {
      let next: SuggestionResult;
      try {
        next = await getSuggestions(normalized);
      } catch {
        next = { products: [], categories: [] };
      }
      if (cancelled) return;
      setResult({ ...next, query: normalized });
      setActiveIndex(-1);
    }, SUGGEST_DEBOUNCE_MS);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [normalized]);

  const options = useMemo<Option[]>(() => {
    const drafts: OptionDraft[] = [];
    if (hasQuery) {
      // Never offer options from an earlier query: until the new result lands, only the free-text row.
      if (result && result.query === normalized) {
        result.products.forEach((suggestion) => drafts.push({ kind: 'product', suggestion }));
        result.categories.forEach((category) => drafts.push({ kind: 'category', category }));
      }
      drafts.push({ kind: 'query', query: query.trim() });
    } else {
      recent.forEach((term) => drafts.push({ kind: 'term', term, source: 'recent' }));
      const seen = new Set(recent.map((term) => term.toLowerCase()));
      POPULAR_SEARCHES.filter((term) => !seen.has(term.toLowerCase())).forEach((term) =>
        drafts.push({ kind: 'term', term, source: 'popular' }),
      );
    }
    return drafts.map((draft, i) => ({ ...draft, id: `${baseId}-opt-${i}` }) as Option);
  }, [hasQuery, result, normalized, query, recent, baseId]);

  const isLoading = hasQuery && result?.query !== normalized;
  const noMatches = hasQuery && !isLoading && result !== null && result.products.length === 0 && result.categories.length === 0;
  const suggestionCount = hasQuery && !isLoading && result ? result.products.length + result.categories.length : 0;
  const announcement = !hasQuery || isLoading
    ? ''
    : noMatches
      ? interpolate(t('search.noMatches'), { query: query.trim() })
      : interpolate(t('search.count'), { count: suggestionCount });

  const activeOption = open && activeIndex >= 0 ? options[activeIndex] : undefined;

  // Keep the keyboard-selected option in view (only for keyboard moves, not hover).
  useEffect(() => {
    if (!activeOption || !keyboardNavRef.current) return;
    keyboardNavRef.current = false;
    document.getElementById(activeOption.id)?.scrollIntoView?.({ block: 'nearest' });
  }, [activeOption]);

  const close = useCallback(() => {
    setIsOpen(false);
    setActiveIndex(-1);
  }, []);

  const finish = useCallback(() => {
    close();
    inputRef.current?.blur();
    onDone?.();
  }, [close, onDone]);

  const submitText = useCallback(
    (text: string) => {
      const clean = text.trim();
      if (!clean) return;
      setRecent(saveRecentSearch(clean));
      router.push(`/search?q=${encodeURIComponent(clean)}`);
      finish();
    },
    [router, finish],
  );

  const activate = useCallback(
    (option: Option) => {
      switch (option.kind) {
        case 'product':
          setRecent(saveRecentSearch(option.suggestion.product.name));
          setQuery('');
          router.push(`/product/${option.suggestion.product.slug}`);
          finish();
          break;
        case 'category':
          setQuery('');
          router.push(`/shop?category=${encodeURIComponent(option.category.id)}`);
          finish();
          break;
        case 'query':
          submitText(option.query);
          break;
        case 'term':
          setQuery(option.term);
          submitText(option.term);
          break;
      }
    },
    [router, finish, submitText],
  );

  const openPopup = () => {
    setRecent(loadRecentSearches());
    setIsOpen(true);
  };

  const move = (direction: 1 | -1) => {
    if (options.length === 0) return;
    keyboardNavRef.current = true;
    setActiveIndex((current) => {
      if (current < 0) return direction === 1 ? 0 : options.length - 1;
      return (current + direction + options.length) % options.length;
    });
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    // Enter (and the arrows) belong to the IME while a composition is open, e.g. Bangla or Japanese input.
    if (event.nativeEvent.isComposing || event.keyCode === 229) return;
    switch (event.key) {
      case 'ArrowDown':
        event.preventDefault();
        if (!open) {
          openPopup();
          return;
        }
        move(1);
        break;
      case 'ArrowUp':
        event.preventDefault();
        if (!open) {
          openPopup();
          return;
        }
        move(-1);
        break;
      case 'Enter':
        event.preventDefault();
        if (activeOption) activate(activeOption);
        else submitText(query);
        break;
      case 'Escape':
        if (isSheet) {
          event.stopPropagation();
          onEscape?.();
        } else if (isOpen) {
          event.preventDefault();
          event.stopPropagation();
          close();
        } else if (query) {
          event.preventDefault();
          setQuery('');
        }
        break;
    }
  };

  const handleBlur = (event: React.FocusEvent<HTMLDivElement>) => {
    if (isSheet) return;
    if (!rootRef.current?.contains(event.relatedTarget as Node | null)) close();
  };

  const compact = variant === 'header';
  const showPopup = open && (options.length > 0 || noMatches);

  const renderTermGroup = (source: 'recent' | 'popular') => {
    const items = options.filter((o): o is Extract<Option, { kind: 'term' }> => o.kind === 'term' && o.source === source);
    if (items.length === 0) return null;
    const labelId = `${baseId}-${source}-label`;
    return (
      <li role="presentation" key={source}>
        <ul role="group" aria-labelledby={labelId}>
          <li role="presentation" id={labelId} className="px-3 pt-3 pb-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            {source === 'recent' ? t('search.recent') : t('search.popular')}
          </li>
          {items.map((option) => (
            <OptionRow key={option.id} option={option} active={option.id === activeOption?.id} onPick={activate} onHover={setActiveIndex} options={options}>
              {source === 'recent' ? (
                <Clock className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
              ) : (
                <TrendingUp className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
              )}
              <span className="truncate">{option.term}</span>
            </OptionRow>
          ))}
        </ul>
      </li>
    );
  };

  return (
    <div
      ref={rootRef}
      onBlur={handleBlur}
      className={cn('relative', isSheet && 'flex min-h-0 flex-1 flex-col', className)}
    >
      <div className={cn(trailing && 'flex items-center gap-2')}>
      <form
        role="search"
        aria-label={label ?? t('header.search')}
        onSubmit={(event) => {
          event.preventDefault();
          if (activeOption) activate(activeOption);
          else submitText(query);
        }}
        className={cn(
          'flex min-w-0 flex-1 items-center rounded-xl border bg-card text-foreground transition-shadow',
          'focus-within:ring-2 focus-within:ring-primary focus-within:border-primary',
          compact ? 'h-10 border-border bg-muted' : 'h-12 border-border shadow-sm',
          variant === 'hero' && 'h-12 border-transparent shadow-lg dark:border-border-strong md:h-14',
          isSheet && 'h-12 shrink-0',
        )}
      >
        <Search className="ml-3 h-5 w-5 shrink-0 text-muted-foreground" aria-hidden="true" />
        <input
          ref={inputRef}
          type="text"
          role="combobox"
          aria-label={t('search.searchMedicines')}
          aria-autocomplete="list"
          aria-describedby={hintId}
          aria-haspopup="listbox"
          aria-expanded={showPopup}
          aria-controls={showPopup ? listboxId : undefined}
          aria-activedescendant={showPopup ? activeOption?.id : undefined}
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
          inputMode="search"
          enterKeyHint="search"
          placeholder={t('search.searchMedicines')}
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            setActiveIndex(-1);
            if (!isOpen) openPopup();
          }}
          onFocus={openPopup}
          onClick={() => {
            if (!isOpen) openPopup();
          }}
          onKeyDown={handleKeyDown}
          className={cn(
            'focus-ring-none min-w-0 flex-1 bg-transparent px-2.5 text-base text-foreground outline-none placeholder:text-muted-foreground md:text-sm',
            variant === 'hero' && 'md:text-base',
            'h-full',
          )}
        />
        {query && (
          <button
            type="button"
            aria-label={t('search.clear')}
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => {
              setQuery('');
              setActiveIndex(-1);
              inputRef.current?.focus();
            }}
            className="mr-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        )}
        <button
          type="submit"
          aria-label={t('search.submit')}
          className={cn(
            'mr-1 flex shrink-0 items-center justify-center gap-1.5 rounded-lg bg-primary text-sm font-medium text-primary-foreground hover:bg-primary-dark',
            compact ? 'h-8 w-8' : 'h-10 px-3 md:px-5',
            variant === 'hero' && 'md:h-11',
          )}
        >
          <Search className={cn('h-4 w-4', !compact && 'md:hidden')} aria-hidden="true" />
          {!compact && <span className="hidden md:inline">{t('search.submit')}</span>}
        </button>
      </form>
      {trailing}
      </div>

      <span id={hintId} className="sr-only">
        {t('search.hintKeys')}
      </span>

      <div role="status" aria-live="polite" className="sr-only">
        {announcement}
      </div>

      {showPopup && (
        <div
          // Keep focus in the input while the pointer works the list.
          onMouseDown={(event) => event.preventDefault()}
          className={cn(
            isSheet
              ? 'mt-2 min-h-0 flex-1 overflow-y-auto'
              : cn('absolute left-0 right-0 top-full z-50 mt-1.5 max-h-[min(70vh,30rem)] overflow-y-auto', POPUP_BASE),
          )}
        >
          {noMatches && (
            <div className="px-4 pt-4 pb-2 text-sm">
              <p className="font-medium text-foreground">{interpolate(t('search.noMatches'), { query: query.trim() })}</p>
              <p className="mt-0.5 text-muted-foreground">{t('search.noMatchesHint')}</p>
            </div>
          )}
          <ul
            id={listboxId}
            role="listbox"
            aria-label={t('search.suggestions')}
            aria-busy={isLoading || undefined}
            className="py-1.5"
          >
            {hasQuery ? (
              options.map((option) => {
                const active = option.id === activeOption?.id;
                if (option.kind === 'product') {
                  const { product, matchedBy } = option.suggestion;
                  const showStrength = product.strength && !product.name.toLowerCase().includes(product.strength.toLowerCase());
                  const hasDiscount = product.discountPrice !== undefined && product.discountPrice < product.price;
                  return (
                    <OptionRow key={option.id} option={option} active={active} onPick={activate} onHover={setActiveIndex} options={options} className="items-center">
                      <MedicineImage
                        name={product.name}
                        dosageForm={product.dosageForm}
                        strength={product.strength}
                        manufacturer={product.manufacturer}
                        genericName={product.genericName}
                        image={product.image}
                        isPrescriptionRequired={product.isPrescriptionRequired}
                        size="xs"
                        decorative
                        className="h-12 w-12"
                      />
                      <span className="min-w-0 flex-1">
                        <span className="flex items-baseline gap-1.5">
                          <span className="truncate text-sm font-medium text-foreground">
                            <Highlight text={product.name} query={normalized} />
                          </span>
                          {showStrength && <span className="shrink-0 text-xs text-muted-foreground">{product.strength}</span>}
                        </span>
                        <span className="block truncate text-xs text-muted-foreground">
                          <Highlight text={product.genericName} query={normalized} />
                          {product.manufacturer ? ` · ${product.manufacturer}` : ''}
                        </span>
                        <span className="mt-1 flex items-center gap-1.5">
                          <Badge variant={matchedBy === 'generic' ? 'success' : 'outline'} className="px-1.5 py-0 text-[11px]">
                            {matchedBy === 'generic' ? t('search.genericBadge') : t('search.brandBadge')}
                          </Badge>
                          {product.isPrescriptionRequired && (
                            <span
                              className="inline-flex items-center rounded-full bg-secondary/10 px-1.5 text-[11px] font-semibold text-secondary"
                              title={t('product.rxRequired')}
                            >
                              {t('search.rxTag')}
                              <span className="sr-only"> {t('product.rxRequired')}</span>
                            </span>
                          )}
                        </span>
                      </span>
                      <span className="shrink-0 text-right tabular-nums">
                        <Money
                          amount={hasDiscount ? product.discountPrice! : product.price}
                          className="block text-sm font-semibold text-primary"
                        />
                        {hasDiscount && (
                          <del className="block text-xs text-muted-foreground">
                            <Money amount={product.price} />
                          </del>
                        )}
                      </span>
                    </OptionRow>
                  );
                }
                if (option.kind === 'category') {
                  return (
                    <OptionRow key={option.id} option={option} active={active} onPick={activate} onHover={setActiveIndex} options={options}>
                      <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                        <FolderOpen className="h-5 w-5" aria-hidden="true" />
                      </span>
                      <span className="min-w-0">
                        <span className="block truncate text-sm font-medium">
                          <Highlight text={option.category.name} query={normalized} />
                        </span>
                        <span className="block text-xs text-muted-foreground">{t('search.browseCategory')}</span>
                      </span>
                    </OptionRow>
                  );
                }
                if (option.kind === 'query') {
                  return (
                    <OptionRow key={option.id} option={option} active={active} onPick={activate} onHover={setActiveIndex} options={options} className="border-t border-border">
                      <Search className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                      <span className="truncate font-medium text-primary">
                        {interpolate(t('search.forQuery'), { query: option.query })}
                      </span>
                    </OptionRow>
                  );
                }
                return null;
              })
            ) : (
              <>
                {renderTermGroup('recent')}
                {renderTermGroup('popular')}
              </>
            )}
          </ul>
          {!hasQuery && recent.length > 0 && (
            <div className="border-t border-border px-3 py-2">
              <button
                type="button"
                onClick={() => {
                  clearRecentSearches();
                  setRecent([]);
                  setActiveIndex(-1);
                }}
                className="text-xs font-medium text-primary hover:underline"
              >
                {t('search.clearRecent')}
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function OptionRow({
  option,
  options,
  active,
  onPick,
  onHover,
  className,
  children,
}: {
  option: Option;
  options: Option[];
  active: boolean;
  onPick: (option: Option) => void;
  onHover: (index: number) => void;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <li
      id={option.id}
      role="option"
      aria-selected={active}
      onClick={() => onPick(option)}
      onMouseMove={() => {
        if (!active) onHover(options.findIndex((o) => o.id === option.id));
      }}
      className={cn(
        'flex cursor-pointer items-center gap-3 px-3 py-2 text-sm text-foreground',
        active ? 'bg-primary/10' : 'hover:bg-muted',
        className,
      )}
    >
      {children}
    </li>
  );
}

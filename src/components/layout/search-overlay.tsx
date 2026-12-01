'use client';

import { useCallback, useEffect, useRef } from 'react';
import { useUIStore } from '@/store/ui.store';
import { useTranslation } from '@/lib/i18n/use-translation';
import { SearchCombobox } from './search-combobox';

const FOCUSABLE = 'button:not([disabled]), input:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])';

/**
 * Full-screen search sheet for small screens (the header search icon opens it).
 * A modal dialog: focus moves into it, Tab stays inside, Esc closes it and focus
 * returns to the control that opened it.
 */
export function SearchOverlay() {
  const isOpen = useUIStore((s) => s.isSearchOpen);
  const setOpen = useUIStore((s) => s.setSearch);
  const { t } = useTranslation();
  const dialogRef = useRef<HTMLDivElement>(null);

  const close = useCallback(() => setOpen(false), [setOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previousOverflow;
      opener?.focus?.();
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Escape') {
      event.stopPropagation();
      close();
      return;
    }
    if (event.key !== 'Tab' || !dialogRef.current) return;
    const items = Array.from(dialogRef.current.querySelectorAll<HTMLElement>(FOCUSABLE));
    if (items.length === 0) return;
    const first = items[0];
    const last = items[items.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/50" onClick={close}>
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-label={t('header.search')}
        onKeyDown={handleKeyDown}
        onClick={(event) => event.stopPropagation()}
        className="mx-auto flex h-full w-full max-w-2xl flex-col bg-card p-3 shadow-2xl md:mt-20 md:h-auto md:max-h-[80vh] md:rounded-xl"
      >
        <SearchCombobox
          variant="sheet"
          autoFocus
          onDone={close}
          onEscape={close}
          trailing={
            <button
              type="button"
              onClick={close}
              className="h-12 shrink-0 rounded-lg px-3 text-sm font-medium text-primary hover:bg-muted"
            >
              {t('common.cancel')}
            </button>
          }
        />
      </div>
    </div>
  );
}

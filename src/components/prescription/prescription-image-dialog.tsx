'use client';

import { useCallback, useEffect, useId, useRef } from 'react';
import { createPortal } from 'react-dom';
import { ChevronLeft, ChevronRight, Download, FileText, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useTranslation } from '@/lib/i18n/use-translation';
import type { PrescriptionPage } from '@/types';
import { interpolate } from './prescription-files';

export interface PrescriptionImageDialogProps {
  pages: PrescriptionPage[];
  /** Index of the page being viewed, or null when closed. */
  index: number | null;
  onIndexChange: (index: number) => void;
  onClose: () => void;
}

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), textarea:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';

/**
 * Full-size viewer for prescription pages. role="dialog" + aria-modal, focus moves to
 * the close button on open, Tab/Shift+Tab are trapped inside, Esc closes, and focus
 * returns to whatever opened it. Arrow keys switch pages.
 */
export function PrescriptionImageDialog({ pages, index, onIndexChange, onClose }: PrescriptionImageDialogProps) {
  const { t } = useTranslation();
  const titleId = useId();
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const isOpen = index !== null && index >= 0 && index < pages.length;

  useEffect(() => {
    if (!isOpen) return;
    const opener = document.activeElement as HTMLElement | null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeRef.current?.focus();
    return () => {
      document.body.style.overflow = previousOverflow;
      opener?.focus?.();
    };
  }, [isOpen]);

  // Paging to either end disables the focused Previous/Next button, which drops focus to <body>
  // in browsers. Put it back inside the dialog so keyboard users (and Esc) keep working.
  useEffect(() => {
    if (!isOpen) return;
    const active = document.activeElement as (HTMLElement & { disabled?: boolean }) | null;
    if (!dialogRef.current?.contains(active) || active?.disabled) closeRef.current?.focus();
  }, [isOpen, index]);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
        return;
      }
      if (index === null) return;
      if (e.key === 'ArrowRight' && index < pages.length - 1) onIndexChange(index + 1);
      else if (e.key === 'ArrowLeft' && index > 0) onIndexChange(index - 1);
      else if (e.key === 'Tab') {
        const nodes = dialogRef.current?.querySelectorAll<HTMLElement>(FOCUSABLE);
        if (!nodes || nodes.length === 0) return;
        const first = nodes[0];
        const last = nodes[nodes.length - 1];
        const active = document.activeElement;
        if (e.shiftKey && (active === first || !dialogRef.current?.contains(active))) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && (active === last || !dialogRef.current?.contains(active))) {
          e.preventDefault();
          first.focus();
        }
      }
    },
    [index, pages.length, onClose, onIndexChange]
  );

  if (!isOpen || index === null) return null;
  const page = pages[index];
  const isPdf = page.mimeType === 'application/pdf';
  const title = interpolate(t('rx.dialog.title'), { n: index + 1, total: pages.length });

  return createPortal(
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-black/70 p-3 sm:p-6"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        onKeyDown={handleKeyDown}
        className="flex max-h-full w-full max-w-3xl flex-col overflow-hidden rounded-xl bg-card text-card-foreground shadow-overlay"
      >
        <div className="flex items-center justify-between gap-3 border-b border-border px-4 py-2">
          <h2 id={titleId} className="min-w-0 truncate text-base font-semibold">
            {title}
            <span className="sr-only">: {page.fileName}</span>
          </h2>
          <Button
            ref={closeRef}
            type="button"
            variant="ghost"
            size="icon"
            onClick={onClose}
            aria-label={t('rx.dialog.close')}
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </Button>
        </div>

        <div className="flex min-h-0 flex-1 items-center justify-center overflow-auto bg-muted p-2">
          {isPdf ? (
            <div className="flex flex-col items-center gap-3 p-8 text-center">
              <FileText className="h-16 w-16 text-secondary" aria-hidden="true" />
              <p className="text-sm font-medium">{page.fileName}</p>
              <p className="text-sm text-muted-foreground">{t('rx.dialog.pdfNote')}</p>
              <a
                href={page.dataUrl}
                download={/\.pdf$/i.test(page.fileName) ? page.fileName : `${page.fileName.replace(/\.[^.]+$/, '')}.pdf`}
                className="inline-flex h-11 items-center gap-2 rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary-dark"
              >
                <Download className="h-4 w-4" aria-hidden="true" />
                {t('rx.dialog.download')}
              </a>
            </div>
          ) : (
            // Stored data URL (demo storage); CSP allows data: images.
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={page.dataUrl}
              alt={`${title}: ${page.fileName}`}
              className="max-h-[75vh] w-auto max-w-full object-contain"
            />
          )}
        </div>

        {pages.length > 1 && (
          <div className="flex items-center justify-between gap-2 border-t border-border px-4 py-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={index === 0}
              onClick={() => onIndexChange(index - 1)}
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              {t('rx.dialog.prev')}
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={index === pages.length - 1}
              onClick={() => onIndexChange(index + 1)}
            >
              {t('rx.dialog.next')}
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </Button>
          </div>
        )}
      </div>
    </div>,
    document.body
  );
}

'use client';

import { useCallback, useEffect, useRef, type KeyboardEvent as ReactKeyboardEvent, type RefObject } from 'react';

const FOCUSABLE_SELECTOR = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled]):not([type="hidden"])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(',');

export function getFocusable(container: HTMLElement): HTMLElement[] {
  return Array.from(container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)).filter(
    (el) => !el.hasAttribute('hidden') && el.getAttribute('aria-hidden') !== 'true',
  );
}

export interface UseDialogFocusOptions {
  /** Called on Escape. Omit to ignore the key (for example while a request is running). */
  onEscape?: () => void;
  /** Element to focus first. Defaults to the first focusable element, then the container. */
  initialFocusRef?: RefObject<HTMLElement | null>;
  /** Used when the element that opened the dialog is gone by the time it closes (for example a deleted row). */
  fallbackFocusSelector?: string;
}

/**
 * Focus management for a modal surface: focus moves in when it opens, Tab and
 * Shift+Tab wrap inside it, Escape is handled (and kept from reaching other
 * Escape listeners underneath, such as a Modal), and focus returns to the
 * opener when it closes.
 *
 * Spread the returned `onKeyDown` on the container element.
 */
export function useDialogFocus(
  active: boolean,
  containerRef: RefObject<HTMLElement | null>,
  { onEscape, initialFocusRef, fallbackFocusSelector }: UseDialogFocusOptions = {},
) {
  const onEscapeRef = useRef(onEscape);
  useEffect(() => {
    onEscapeRef.current = onEscape;
  });

  useEffect(() => {
    if (!active) return;
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const container = containerRef.current;

    const initial = initialFocusRef?.current ?? (container ? getFocusable(container)[0] : null) ?? container;
    initial?.focus();

    // Capture phase on document: runs before Modal/Drawer listeners (bubble phase)
    // and stops the event there, so one Escape closes only the topmost surface.
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      e.stopPropagation();
      onEscapeRef.current?.();
    };
    document.addEventListener('keydown', handleEscape, true);

    return () => {
      document.removeEventListener('keydown', handleEscape, true);
      if (opener && opener.isConnected) {
        opener.focus();
      } else if (fallbackFocusSelector) {
        document.querySelector<HTMLElement>(fallbackFocusSelector)?.focus();
      }
    };
    // initialFocusRef / containerRef are stable refs; re-running would steal focus.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active]);

  const onKeyDown = useCallback(
    (e: ReactKeyboardEvent<HTMLElement>) => {
      if (e.key !== 'Tab') return;
      const container = containerRef.current;
      if (!container) return;
      const focusable = getFocusable(container);
      if (focusable.length === 0) {
        e.preventDefault();
        container.focus();
        return;
      }
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      const current = document.activeElement;
      const outside = !current || !container.contains(current) || current === container;
      if (e.shiftKey) {
        if (outside || current === first) {
          e.preventDefault();
          last.focus();
        }
      } else if (outside || current === last) {
        e.preventDefault();
        first.focus();
      }
    },
    [containerRef],
  );

  return { onKeyDown };
}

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
  /**
   * Picks the first element to focus when `initialFocusRef` is not given or empty.
   * Return null/undefined to fall back to the first focusable element, then the container.
   */
  getInitialFocus?: (container: HTMLElement) => HTMLElement | null | undefined;
  /** Used when the element that opened the dialog is gone by the time it closes (for example a deleted row). */
  fallbackFocusSelector?: string;
}

// Open dialog surfaces, oldest first. Only the last one (the topmost) reacts to Escape.
const layers: symbol[] = [];

/**
 * Focus management for a modal surface (ConfirmDialog, Modal, Drawer, the admin
 * mobile nav): focus moves in when it opens, Tab and Shift+Tab wrap inside it,
 * Escape is handled by the topmost open surface only (and kept from reaching
 * other Escape listeners underneath), and focus returns to the opener when it
 * closes.
 *
 * Do not put `autoFocus` on an element inside the surface: React focuses it
 * before this hook runs, so the opener could no longer be identified. Use
 * `initialFocusRef` / `getInitialFocus` instead.
 *
 * Spread the returned `onKeyDown` on the container element.
 */
export function useDialogFocus(
  active: boolean,
  containerRef: RefObject<HTMLElement | null>,
  { onEscape, initialFocusRef, getInitialFocus, fallbackFocusSelector }: UseDialogFocusOptions = {},
) {
  const onEscapeRef = useRef(onEscape);
  const getInitialFocusRef = useRef(getInitialFocus);
  useEffect(() => {
    onEscapeRef.current = onEscape;
    getInitialFocusRef.current = getInitialFocus;
  });

  useEffect(() => {
    if (!active) return;
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const container = containerRef.current;

    const initial =
      initialFocusRef?.current ??
      (container ? getInitialFocusRef.current?.(container) : null) ??
      (container ? getFocusable(container)[0] : null) ??
      container;
    initial?.focus();

    const layer = Symbol('dialog-layer');
    layers.push(layer);

    // Capture phase on document: runs before Modal/Drawer listeners (bubble phase)
    // and stops the event there, so one Escape closes only the topmost surface.
    // Every open surface listens; only the topmost acts, so a Modal opened over a
    // Drawer (or a ConfirmDialog over a Modal) closes first and the one below stays.
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (layers[layers.length - 1] !== layer) return;
      e.stopPropagation();
      onEscapeRef.current?.();
    };
    document.addEventListener('keydown', handleEscape, true);

    return () => {
      document.removeEventListener('keydown', handleEscape, true);
      const at = layers.indexOf(layer);
      if (at !== -1) layers.splice(at, 1);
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
      // A surface nested inside this one already handled this Tab. A portaled child (such
      // as a ConfirmDialog opened from a Modal) bubbles React events up here even though
      // its DOM is elsewhere, so only act on keys that originate inside this container.
      if (e.defaultPrevented || !container.contains(e.target as Node)) return;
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

'use client';

import { useEffect, useRef } from 'react';
import { X } from 'lucide-react';
import { Logo } from '@/components/common/logo';
import { useDialogFocus } from '@/components/ui/use-dialog-focus';
import { AdminSidebarContent } from './admin-sidebar';

export interface AdminMobileNavProps {
  isOpen: boolean;
  onClose: () => void;
}

/**
 * The admin sidebar as a left drawer below lg. A real dialog: focus moves in,
 * Tab stays inside, Escape or the backdrop closes it, and focus returns to the
 * menu button.
 */
export function AdminMobileNav({ isOpen, onClose }: AdminMobileNavProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  });
  const { onKeyDown } = useDialogFocus(isOpen, panelRef, { onEscape: onClose, initialFocusRef: closeRef });

  useEffect(() => {
    if (!isOpen) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previous;
    };
  }, [isOpen]);

  // The drawer is lg:hidden. If the viewport grows to lg while it is open (rotating a
  // tablet, resizing a window), close it so the body scroll lock and focus trap go away.
  useEffect(() => {
    if (!isOpen || typeof window.matchMedia !== 'function') return;
    const query = window.matchMedia('(min-width: 64rem)');
    if (query.matches) {
      onCloseRef.current();
      return;
    }
    const handleChange = (e: MediaQueryListEvent) => {
      if (e.matches) onCloseRef.current();
    };
    query.addEventListener('change', handleChange);
    return () => query.removeEventListener('change', handleChange);
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/50 lg:hidden"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={panelRef}
        id="admin-mobile-nav"
        role="dialog"
        aria-modal="true"
        aria-label="Admin menu"
        tabIndex={-1}
        onKeyDown={onKeyDown}
        className="flex h-full w-72 max-w-[85vw] flex-col bg-footer-bg text-white shadow-overlay focus:outline-none"
      >
        <div className="flex h-16 shrink-0 items-center justify-between border-b border-white/10 pl-5 pr-2">
          <Logo size="sm" variant="light" />
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            aria-label="Close menu"
            className="inline-flex h-11 w-11 items-center justify-center rounded-lg text-footer-text hover:bg-white/10 hover:text-white"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>
        <AdminSidebarContent onNavigate={onClose} />
      </div>
    </div>
  );
}

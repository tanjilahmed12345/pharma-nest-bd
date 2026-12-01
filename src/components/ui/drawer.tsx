'use client';

import { useRef } from 'react';
import { cn } from '@/lib/utils';
import { X } from 'lucide-react';
import { useDialogFocus } from './use-dialog-focus';
import { useBodyScrollLock } from './use-body-scroll-lock';

export interface DrawerProps {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  children: React.ReactNode;
  side?: 'left' | 'right';
  className?: string;
}

/**
 * Side drawer. Focus moves to the Close button when it opens, Tab stays inside,
 * Escape closes it when it is the topmost layer, and focus returns to the control
 * that opened it. Do not use `autoFocus` on content inside.
 */
export function Drawer({ isOpen, onClose, title, children, side = 'right', className }: DrawerProps) {
  const overlayRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);

  useBodyScrollLock(isOpen);

  const { onKeyDown } = useDialogFocus(isOpen, panelRef, { onEscape: onClose, initialFocusRef: closeRef });

  if (!isOpen) return null;

  return (
    <div
      ref={overlayRef}
      className="fixed inset-0 z-50 bg-black/50"
      onClick={(e) => {
        if (e.target === overlayRef.current) onClose();
      }}
    >
      <div
        ref={panelRef}
        className={cn(
          'fixed top-0 h-full w-full max-w-sm bg-card shadow-overlay flex flex-col transition-transform focus:outline-none',
          side === 'right' ? 'right-0' : 'left-0',
          className
        )}
        role="dialog"
        aria-modal="true"
        aria-label={title || undefined}
        tabIndex={-1}
        onKeyDown={onKeyDown}
      >
        <div className="flex items-center justify-between px-4 py-3 border-b border-border">
          <h2 className="text-lg font-semibold">{title || ''}</h2>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg hover:bg-muted transition-colors"
            aria-label="Close"
          >
            <X className="h-5 w-5 text-muted-foreground" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto">{children}</div>
      </div>
    </div>
  );
}

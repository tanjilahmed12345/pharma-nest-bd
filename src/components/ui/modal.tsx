'use client';

import { useRef } from 'react';
import { cn } from '@/lib/utils';
import { X } from 'lucide-react';
import { getFocusable, useDialogFocus } from './use-dialog-focus';
import { useBodyScrollLock } from './use-body-scroll-lock';

export interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  children: React.ReactNode;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

const sizeStyles: Record<string, string> = {
  sm: 'max-w-sm',
  md: 'max-w-md',
  lg: 'max-w-lg',
  xl: 'max-w-xl',
};

const TEXT_ENTRY_SELECTOR = 'input:not([type="checkbox"]):not([type="radio"]):not([type="button"]):not([type="submit"]), textarea, select';

/**
 * Modal dialog. Focus moves in when it opens (to the first text field in the body,
 * else the Close button), Tab stays inside, Escape closes it when it is the topmost
 * layer, and focus returns to the control that opened it. Do not use `autoFocus`
 * on content inside; the first field is focused for you.
 */
export function Modal({ isOpen, onClose, title, children, size = 'md', className }: ModalProps) {
  const overlayRef = useRef<HTMLDivElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);

  useBodyScrollLock(isOpen);

  const { onKeyDown } = useDialogFocus(isOpen, dialogRef, {
    onEscape: onClose,
    getInitialFocus: (container) => {
      const body = container.querySelector<HTMLElement>('[data-dialog-body]');
      const field = body ? getFocusable(body).find((el) => el.matches(TEXT_ENTRY_SELECTOR)) : undefined;
      // Otherwise the header's Close button (first focusable), the safe choice.
      return field ?? null;
    },
  });

  if (!isOpen) return null;

  return (
    <div
      ref={overlayRef}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50"
      onClick={(e) => {
        if (e.target === overlayRef.current) onClose();
      }}
    >
      <div
        ref={dialogRef}
        className={cn(
          'w-full bg-card rounded-xl shadow-overlay animate-in fade-in zoom-in-95 focus:outline-none',
          sizeStyles[size],
          className
        )}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        tabIndex={-1}
        onKeyDown={onKeyDown}
      >
        {title && (
          <div className="flex items-center justify-between px-5 py-4 border-b border-border">
            <h2 className="text-lg font-semibold">{title}</h2>
            <button
              type="button"
              onClick={onClose}
              className="p-1 rounded-lg hover:bg-muted transition-colors"
              aria-label="Close"
            >
              <X className="h-5 w-5 text-muted-foreground" />
            </button>
          </div>
        )}
        <div data-dialog-body className="p-5">{children}</div>
      </div>
    </div>
  );
}

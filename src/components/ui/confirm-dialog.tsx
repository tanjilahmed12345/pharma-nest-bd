'use client';

import { useEffect, useId, useRef } from 'react';
import { createPortal } from 'react-dom';
import { AlertTriangle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { useDialogFocus } from './use-dialog-focus';

export interface ConfirmDialogProps {
  isOpen: boolean;
  title: string;
  description: React.ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  /** `danger` for destructive or irreversible actions. */
  variant?: 'danger' | 'primary';
  /** The confirmed action is running: both buttons lock, Escape and the backdrop are ignored. */
  isLoading?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
  /** Where focus lands if the opener was removed (for example the deleted row's button). */
  fallbackFocusSelector?: string;
  className?: string;
}

/**
 * Accessible confirmation for destructive or irreversible actions.
 * role="alertdialog", labelled by the title and described by the body; focus
 * starts on Cancel (the safe choice), Tab is trapped, Escape cancels, and focus
 * returns to the control that opened it.
 */
export function ConfirmDialog({
  isOpen,
  title,
  description,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  variant = 'danger',
  isLoading = false,
  onConfirm,
  onCancel,
  fallbackFocusSelector,
  className,
}: ConfirmDialogProps) {
  const dialogRef = useRef<HTMLDivElement>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);
  const titleId = useId();
  const descId = useId();

  const { onKeyDown } = useDialogFocus(isOpen, dialogRef, {
    onEscape: isLoading ? undefined : onCancel,
    initialFocusRef: cancelRef,
    fallbackFocusSelector,
  });

  useEffect(() => {
    if (!isOpen) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previous;
    };
  }, [isOpen]);

  // Disabled buttons drop focus; keep it inside the dialog while the action runs.
  useEffect(() => {
    if (isOpen && isLoading) dialogRef.current?.focus();
  }, [isOpen, isLoading]);

  if (!isOpen || typeof document === 'undefined') return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[60] flex items-end justify-center bg-black/50 p-4 sm:items-center"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !isLoading) onCancel();
      }}
    >
      <div
        ref={dialogRef}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={descId}
        tabIndex={-1}
        onKeyDown={onKeyDown}
        className={cn(
          'w-full max-w-md rounded-xl border border-border bg-card p-5 text-card-foreground shadow-overlay focus:outline-none',
          className,
        )}
      >
        <div className="flex gap-3">
          <div
            className={cn(
              'flex h-10 w-10 shrink-0 items-center justify-center rounded-full',
              variant === 'danger' ? 'bg-danger/10 text-danger' : 'bg-primary/10 text-primary',
            )}
            aria-hidden="true"
          >
            <AlertTriangle className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <h2 id={titleId} className="text-lg font-semibold text-foreground">
              {title}
            </h2>
            <div id={descId} className="mt-1 text-sm text-muted-foreground break-words">
              {description}
            </div>
          </div>
        </div>
        <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button ref={cancelRef} variant="outline" onClick={onCancel} disabled={isLoading}>
            {cancelLabel}
          </Button>
          <Button variant={variant === 'danger' ? 'danger' : 'primary'} onClick={onConfirm} isLoading={isLoading}>
            {confirmLabel}
          </Button>
        </div>
      </div>
    </div>,
    document.body,
  );
}

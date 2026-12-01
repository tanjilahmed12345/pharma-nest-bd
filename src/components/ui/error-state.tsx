'use client';

import { AlertTriangle } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';

export interface ErrorStateProps {
  title?: string;
  description?: string;
  /** Renders a retry button when provided. */
  onRetry?: () => void;
  retryLabel?: string;
  /** Extra action (for example a link home) shown next to retry. */
  action?: React.ReactNode;
  className?: string;
}

/**
 * Something failed (network, server, unexpected). Announced to assistive tech
 * via role="alert"; never put raw error messages or stack traces in `description`.
 */
export function ErrorState({
  title = 'Something went wrong',
  description = 'We could not load this. Please check your connection and try again.',
  onRetry,
  retryLabel = 'Try again',
  action,
  className,
}: ErrorStateProps) {
  return (
    <div role="alert" className={cn('flex flex-col items-center justify-center py-12 px-4 text-center', className)}>
      <div className="mb-4 flex h-20 w-20 items-center justify-center rounded-full bg-danger/10 text-danger" aria-hidden="true">
        <AlertTriangle className="h-10 w-10" />
      </div>
      <h3 className="text-lg font-semibold text-foreground mb-1">{title}</h3>
      <p className="text-sm text-muted-foreground max-w-sm mb-4">{description}</p>
      {(onRetry || action) && (
        <div className="flex flex-wrap items-center justify-center gap-3">
          {onRetry && <Button onClick={onRetry}>{retryLabel}</Button>}
          {action}
        </div>
      )}
    </div>
  );
}

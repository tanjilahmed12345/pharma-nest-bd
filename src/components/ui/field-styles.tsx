import { cn } from '@/lib/utils';

/**
 * Shared look for Input / Select / Textarea.
 * - `text-base md:text-sm`: 16px below md so iOS Safari does not zoom on focus.
 * - `border-border-strong`: >= 3:1 against the card, so the field edge is visible.
 * - Focus: global :focus-visible outline plus a border colour change.
 */
export const fieldBase =
  'w-full rounded-lg border bg-input-bg px-3 text-base md:text-sm text-foreground transition-colors placeholder:text-muted-foreground focus:border-primary disabled:cursor-not-allowed disabled:opacity-60 disabled:bg-muted';

export function fieldBorder(error?: string) {
  return error ? 'border-danger focus:border-danger' : 'border-border-strong';
}

export function FieldLabel({
  htmlFor,
  required,
  children,
}: {
  htmlFor?: string;
  required?: boolean;
  children: React.ReactNode;
}) {
  return (
    <label htmlFor={htmlFor} className="mb-1.5 block text-sm font-medium text-foreground">
      {children}
      {required && (
        <span className="ml-0.5 text-danger" aria-hidden="true">
          *
        </span>
      )}
    </label>
  );
}

export function FieldMessage({ id, error, hint }: { id: string; error?: string; hint?: string }) {
  if (error) {
    return (
      <p id={id} role="alert" className="mt-1.5 text-sm text-danger">
        {error}
      </p>
    );
  }
  if (hint) {
    return (
      <p id={id} className={cn('mt-1.5 text-sm text-muted-foreground')}>
        {hint}
      </p>
    );
  }
  return null;
}

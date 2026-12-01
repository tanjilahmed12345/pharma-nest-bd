'use client';

import { forwardRef, useId, InputHTMLAttributes } from 'react';
import { cn } from '@/lib/utils';

export interface CheckboxProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> {
  label?: string;
}

export const Checkbox = forwardRef<HTMLInputElement, CheckboxProps>(
  ({ className, label, id, ...props }, ref) => {
    const autoId = useId();
    const inputId = id || autoId;
    return (
      // min-h-11: the whole label row is the 44px touch target.
      <label htmlFor={inputId} className="inline-flex min-h-11 items-center gap-2.5 cursor-pointer select-none">
        <input
          ref={ref}
          type="checkbox"
          id={inputId}
          className={cn(
            'h-5 w-5 shrink-0 rounded border-border-strong bg-input-bg text-primary accent-primary cursor-pointer',
            className
          )}
          {...props}
        />
        {label && <span className="text-sm text-foreground">{label}</span>}
      </label>
    );
  }
);

Checkbox.displayName = 'Checkbox';

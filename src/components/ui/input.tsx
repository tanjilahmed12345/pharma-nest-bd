'use client';

import { forwardRef, useId, InputHTMLAttributes } from 'react';
import { cn } from '@/lib/utils';
import { fieldBase, fieldBorder, FieldLabel, FieldMessage } from './field-styles';

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  hint?: string;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ className, label, error, hint, id, required, ...props }, ref) => {
    const autoId = useId();
    const inputId = id || autoId;
    const messageId = `${inputId}-message`;
    const hasMessage = Boolean(error || hint);
    return (
      <div className="w-full">
        {label && (
          <FieldLabel htmlFor={inputId} required={required}>
            {label}
          </FieldLabel>
        )}
        <input
          ref={ref}
          id={inputId}
          required={required}
          aria-invalid={error ? true : undefined}
          aria-describedby={hasMessage ? messageId : undefined}
          className={cn(fieldBase, 'h-11', fieldBorder(error), className)}
          {...props}
        />
        <FieldMessage id={messageId} error={error} hint={hint} />
      </div>
    );
  }
);

Input.displayName = 'Input';

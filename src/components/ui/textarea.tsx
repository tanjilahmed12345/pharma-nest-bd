'use client';

import { forwardRef, useId, TextareaHTMLAttributes } from 'react';
import { cn } from '@/lib/utils';
import { fieldBase, fieldBorder, FieldLabel, FieldMessage } from './field-styles';

export interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  error?: string;
  hint?: string;
}

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ className, label, error, hint, id, required, ...props }, ref) => {
    const autoId = useId();
    const inputId = id || autoId;
    const messageId = `${inputId}-message`;
    return (
      <div className="w-full">
        {label && (
          <FieldLabel htmlFor={inputId} required={required}>
            {label}
          </FieldLabel>
        )}
        <textarea
          ref={ref}
          id={inputId}
          required={required}
          aria-invalid={error ? true : undefined}
          aria-describedby={error || hint ? messageId : undefined}
          className={cn(fieldBase, 'min-h-24 py-2.5 resize-y', fieldBorder(error), className)}
          {...props}
        />
        <FieldMessage id={messageId} error={error} hint={hint} />
      </div>
    );
  }
);

Textarea.displayName = 'Textarea';

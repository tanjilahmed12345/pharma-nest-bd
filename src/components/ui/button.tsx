'use client';

import { forwardRef, ButtonHTMLAttributes } from 'react';
import { cn } from '@/lib/utils';
import { Loader2 } from 'lucide-react';

export type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger' | 'success';
export type ButtonSize = 'sm' | 'md' | 'lg' | 'icon';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  isLoading?: boolean;
  fullWidth?: boolean;
}

/*
 * Colours come from the design tokens (globals.css). Filled variants pair
 * `bg-x` with `text-x-foreground`, which is white in light mode and a dark ink in
 * dark mode, so contrast holds in both. Hover darkens (light) or brightens (dark)
 * through the *-dark / *-light tokens; active adds a brightness step.
 */
export const buttonVariantStyles: Record<ButtonVariant, string> = {
  primary:
    'bg-primary text-primary-foreground hover:bg-primary-dark active:brightness-95 shadow-card',
  secondary:
    'bg-secondary text-secondary-foreground hover:bg-secondary-light active:brightness-95 shadow-card',
  outline:
    'border border-border-strong bg-card text-foreground hover:bg-muted active:bg-border',
  ghost: 'bg-transparent text-foreground hover:bg-muted active:bg-border',
  danger:
    'bg-danger text-danger-foreground hover:brightness-90 active:brightness-80 shadow-card',
  success:
    'bg-success text-success-foreground hover:brightness-90 active:brightness-80 shadow-card',
};

/* 44px (h-11) minimum touch target; `sm` stays compact only on fine pointers (mouse). */
export const buttonSizeStyles: Record<ButtonSize, string> = {
  sm: 'h-9 pointer-coarse:h-11 min-w-9 px-3 text-sm gap-1.5',
  md: 'h-11 min-w-11 px-4 text-sm gap-2',
  lg: 'h-12 min-w-12 px-6 text-base gap-2',
  icon: 'h-11 w-11 p-0',
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  (
    { className, variant = 'primary', size = 'md', isLoading, fullWidth, disabled, children, ...props },
    ref
  ) => {
    return (
      <button
        ref={ref}
        disabled={disabled || isLoading}
        aria-busy={isLoading || undefined}
        data-variant={variant}
        data-size={size}
        className={cn(
          'inline-flex items-center justify-center font-medium rounded-lg whitespace-nowrap select-none transition-[color,background-color,border-color,box-shadow,filter] duration-150 cursor-pointer disabled:cursor-not-allowed disabled:opacity-50 disabled:shadow-none disabled:pointer-events-none',
          buttonVariantStyles[variant],
          buttonSizeStyles[size],
          fullWidth && 'w-full',
          className
        )}
        {...props}
      >
        {isLoading && <Loader2 className="h-4 w-4 shrink-0 animate-spin" aria-hidden="true" />}
        {children}
      </button>
    );
  }
);

Button.displayName = 'Button';

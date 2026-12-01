import Link from 'next/link';
import { cn } from '@/lib/utils';

export interface LogoProps {
  size?: 'sm' | 'md' | 'lg';
  /** `light` renders the wordmark in white for dark surfaces (footer, admin sidebar). */
  variant?: 'default' | 'light';
  /** Render only the mark (no wordmark). */
  markOnly?: boolean;
  className?: string;
}

const sizes = {
  sm: { mark: 'h-7 w-7', text: 'text-lg', bd: 'text-[10px]' },
  // md is the header size: compact below sm so the mobile action row still fits at 360-390px.
  md: { mark: 'h-8 w-8 sm:h-9 sm:w-9', text: 'text-lg sm:text-xl', bd: 'hidden sm:inline text-[11px]' },
  lg: { mark: 'h-11 w-11', text: 'text-2xl', bd: 'text-xs' },
};

/**
 * Brand mark: a teal tile with a medical cross and a leaf. Colours are fixed
 * (not theme tokens) so the mark looks identical in light and dark mode and
 * matches app/icon.svg.
 */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 40 40"
      className={cn('shrink-0', className)}
      aria-hidden="true"
      focusable="false"
    >
      <rect width="40" height="40" rx="10" fill="#0d6b64" />
      <rect x="17" y="10" width="6" height="22" rx="2" fill="#ffffff" />
      <rect x="9" y="18" width="22" height="6" rx="2" fill="#ffffff" />
      <path d="M26 4c6 0 10 3.4 10 9.2-6.2 0-10-3.4-10-9.2Z" fill="#5eead4" />
    </svg>
  );
}

export function Logo({ size = 'md', variant = 'default', markOnly, className }: LogoProps) {
  const s = sizes[size];
  return (
    <Link
      href="/"
      className={cn('inline-flex shrink-0 items-center gap-2 sm:gap-2.5 font-bold tracking-tight', className)}
      aria-label={markOnly ? 'PharmaNest BD home' : undefined}
    >
      <LogoMark className={s.mark} />
      {!markOnly && (
        <span className={cn('inline-flex items-baseline gap-1 leading-none', s.text)}>
          <span className={variant === 'light' ? 'text-white' : 'text-foreground'}>
            Pharma<span className={variant === 'light' ? 'text-primary-light' : 'text-primary'}>Nest</span>
          </span>
          <span
            className={cn(
              'font-semibold tracking-wider',
              s.bd,
              variant === 'light' ? 'text-footer-text' : 'text-muted-foreground'
            )}
          >
            BD
          </span>
        </span>
      )}
    </Link>
  );
}

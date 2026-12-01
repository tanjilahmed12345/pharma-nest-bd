import Link from 'next/link';
import { cn } from '@/lib/utils';
import { buttonVariantStyles, buttonSizeStyles, type ButtonSize, type ButtonVariant } from '@/components/ui/button';

export interface AdminLinkButtonProps {
  href: string;
  children: React.ReactNode;
  variant?: ButtonVariant;
  size?: ButtonSize;
  'aria-label'?: string;
  className?: string;
}

/**
 * A link that looks like a Button. Use it instead of nesting a <button> inside an
 * <a> (invalid HTML, two tab stops, and the button swallows the link's semantics).
 */
export function AdminLinkButton({ href, children, variant = 'primary', size = 'md', className, ...rest }: AdminLinkButtonProps) {
  return (
    <Link
      href={href}
      aria-label={rest['aria-label']}
      className={cn(
        'inline-flex items-center justify-center font-medium rounded-lg whitespace-nowrap select-none transition-[color,background-color,border-color,box-shadow,filter] duration-150',
        buttonVariantStyles[variant],
        buttonSizeStyles[size],
        className,
      )}
    >
      {children}
    </Link>
  );
}

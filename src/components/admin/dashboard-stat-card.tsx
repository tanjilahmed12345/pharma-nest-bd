import Link from 'next/link';
import { cn } from '@/lib/utils';

export interface DashboardStatCardProps {
  title: string;
  /** Pass a <Money amount={...} /> for currency so figures share the same numerals and format. */
  value: React.ReactNode;
  icon: React.ReactNode;
  /** Small supporting line under the value. */
  hint?: React.ReactNode;
  trend?: string;
  trendUp?: boolean;
  /** `attention` tints the card when the number is something the admin should act on. */
  tone?: 'default' | 'attention';
  /** Makes the whole card a link to the screen where the number can be acted on. */
  href?: string;
  className?: string;
}

export function DashboardStatCard({ title, value, icon, hint, trend, trendUp, tone = 'default', href, className }: DashboardStatCardProps) {
  const body = (
    <div
      className={cn(
        'h-full rounded-xl border bg-card p-4 shadow-card md:p-5',
        tone === 'attention' ? 'border-warning/50' : 'border-border',
        href && 'transition-shadow hover:shadow-raised',
        className,
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-sm text-muted-foreground">{title}</p>
          <p className="mt-1 text-2xl font-bold tabular-nums text-foreground break-words">{value}</p>
          {hint && <p className="mt-1 text-xs text-muted-foreground">{hint}</p>}
          {trend && (
            <p className={cn('mt-1 text-xs font-medium', trendUp ? 'text-success' : 'text-danger')}>{trend}</p>
          )}
        </div>
        <div
          className={cn(
            'flex h-10 w-10 shrink-0 items-center justify-center rounded-lg',
            tone === 'attention' ? 'bg-warning/10 text-warning' : 'bg-primary/10 text-primary',
          )}
          aria-hidden="true"
        >
          {icon}
        </div>
      </div>
    </div>
  );

  if (!href) return body;
  return (
    <Link href={href} className="block h-full rounded-xl">
      {body}
    </Link>
  );
}

import { cn } from '@/lib/utils';

export interface StatusPillProps {
  status: string;
  label: string;
  className?: string;
}

const statusColors: Record<string, string> = {
  // Order
  pending: 'bg-warning/10 text-warning',
  prescription_review_pending: 'bg-secondary/10 text-secondary',
  approved: 'bg-primary/10 text-primary',
  processing: 'bg-primary/10 text-primary',
  packed: 'bg-accent/10 text-accent',
  shipped: 'bg-accent/10 text-accent',
  out_for_delivery: 'bg-accent/10 text-accent',
  delivered: 'bg-success/10 text-success',
  cancelled: 'bg-muted text-muted-foreground',
  rejected: 'bg-danger/10 text-danger',
  // Payment
  cod_pending: 'bg-warning/10 text-warning',
  submitted: 'bg-primary/10 text-primary',
  verified: 'bg-success/10 text-success',
  // Prescription
  needs_clarification: 'bg-warning/10 text-warning',
};

export function StatusPill({ status, label, className }: StatusPillProps) {
  const color = statusColors[status] || 'bg-muted text-muted-foreground';
  return (
    <span className={cn('inline-flex items-center px-2.5 py-0.5 text-xs font-medium rounded-full', color, className)}>
      {label}
    </span>
  );
}

import { cn } from '@/lib/utils';
import { AlertTriangle, CheckCircle2, Info, XCircle } from 'lucide-react';

export interface AlertProps {
  variant?: 'info' | 'success' | 'warning' | 'danger';
  title?: string;
  children: React.ReactNode;
  className?: string;
}

// Token-based so both themes keep >= 4.5:1: the tint is a low-alpha wash of the
// status colour and the text is the status colour itself (checked in globals.css).
const config: Record<string, { box: string; icon: React.ElementType }> = {
  info: { box: 'bg-accent/10 border-accent/30 text-accent', icon: Info },
  success: { box: 'bg-success/10 border-success/30 text-success', icon: CheckCircle2 },
  warning: { box: 'bg-warning/10 border-warning/30 text-warning', icon: AlertTriangle },
  danger: { box: 'bg-danger/10 border-danger/30 text-danger', icon: XCircle },
};

export function Alert({ variant = 'info', title, children, className }: AlertProps) {
  const { box, icon: Icon } = config[variant];
  return (
    <div className={cn('flex gap-3 p-4 rounded-lg border', box, className)} role="alert">
      <Icon className="h-5 w-5 shrink-0 mt-0.5" aria-hidden="true" />
      <div className="text-sm">
        {title && <p className="font-semibold mb-0.5">{title}</p>}
        <div>{children}</div>
      </div>
    </div>
  );
}

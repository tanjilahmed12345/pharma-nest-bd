import { cn } from '@/lib/utils';
import { Skeleton, SkeletonGroup } from '@/components/ui/loading-skeleton';
import { ErrorState } from '@/components/ui/error-state';

/** Loading placeholder for list screens: header, optional toolbar, then table rows (cards on phones). */
export function AdminListSkeleton({ rows = 5, toolbar = true, label = 'Loading' }: { rows?: number; toolbar?: boolean; label?: string }) {
  return (
    <SkeletonGroup label={label} className="space-y-4">
      <div className="space-y-2">
        <Skeleton className="h-7 w-40" />
        <Skeleton className="h-4 w-56 max-w-full" />
      </div>
      {toolbar && <Skeleton className="h-11 w-full sm:w-72" />}
      <div className="space-y-3">
        {Array.from({ length: rows }).map((_, i) => (
          <Skeleton key={i} className="h-16 w-full rounded-xl md:h-12" />
        ))}
      </div>
    </SkeletonGroup>
  );
}

/** Loading placeholder for detail / form screens. */
export function AdminDetailSkeleton({ label = 'Loading' }: { label?: string }) {
  return (
    <SkeletonGroup label={label} className="space-y-4">
      <div className="space-y-2">
        <Skeleton className="h-7 w-48" />
        <Skeleton className="h-4 w-36" />
      </div>
      <Skeleton className="h-24 w-full rounded-xl" />
      <Skeleton className="h-48 w-full rounded-xl" />
      <Skeleton className="h-32 w-full rounded-xl" />
    </SkeletonGroup>
  );
}

/** Loading placeholder for the dashboard. */
export function AdminDashboardSkeleton() {
  return (
    <SkeletonGroup label="Loading dashboard" className="space-y-6">
      <div className="space-y-2">
        <Skeleton className="h-7 w-40" />
        <Skeleton className="h-4 w-64 max-w-full" />
      </div>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        {Array.from({ length: 5 }).map((_, i) => (
          <Skeleton key={i} className={cn('h-28 rounded-xl', i === 4 && 'col-span-2 lg:col-span-1')} />
        ))}
      </div>
      <div className="grid gap-4 lg:grid-cols-3">
        <Skeleton className="h-64 rounded-xl lg:col-span-2" />
        <Skeleton className="h-64 rounded-xl" />
      </div>
    </SkeletonGroup>
  );
}

/** Failed load with a retry. `what` reads as "We could not load {what}". */
export function AdminLoadError({ what, onRetry }: { what: string; onRetry: () => void }) {
  return (
    <ErrorState
      title={`Could not load ${what}`}
      description="Something went wrong while loading this page. Check your connection and try again."
      onRetry={onRetry}
    />
  );
}

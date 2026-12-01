'use client';

import { useId } from 'react';
import { Search } from 'lucide-react';
import { cn } from '@/lib/utils';
import { fieldBase, fieldBorder } from '@/components/ui/field-styles';

export interface AdminTableToolbarProps {
  searchValue?: string;
  onSearchChange?: (value: string) => void;
  searchPlaceholder?: string;
  /** Accessible name for the search field (the placeholder is not a label). Defaults to the placeholder. */
  searchLabel?: string;
  /** Extra controls (selects) shown beside the search field. */
  filters?: React.ReactNode;
  actions?: React.ReactNode;
  className?: string;
}

export function AdminTableToolbar({
  searchValue,
  onSearchChange,
  searchPlaceholder = 'Search...',
  searchLabel,
  filters,
  actions,
  className,
}: AdminTableToolbarProps) {
  const id = useId();
  return (
    <div className={cn('mb-4 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center', className)}>
      {onSearchChange && (
        <div className="relative w-full sm:w-72">
          <label htmlFor={id} className="sr-only">
            {searchLabel ?? searchPlaceholder}
          </label>
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
          <input
            id={id}
            type="search"
            value={searchValue || ''}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder={searchPlaceholder}
            className={cn(fieldBase, fieldBorder(), 'h-11 pl-9')}
          />
        </div>
      )}
      {filters && <div className="grid w-full grid-cols-1 gap-3 min-[480px]:grid-cols-2 sm:flex sm:w-auto sm:items-center">{filters}</div>}
      {actions && <div className="flex items-center gap-2 sm:ml-auto">{actions}</div>}
    </div>
  );
}

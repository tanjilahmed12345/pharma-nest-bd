import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/table';

export interface AdminColumn<T> {
  id: string;
  header: string;
  /**
   * Renders the cell content. Both layouts (table and stacked cards) are in the
   * DOM at once and one is hidden with CSS, so `cell` runs twice per row: it must
   * not set `id` attributes (they would be duplicated), and any `htmlFor`/`aria-*`
   * reference to another element must not rely on ids either. Use `aria-label`
   * on the control itself.
   */
  cell: (row: T) => ReactNode;
  /**
   * How the column appears in the stacked card below md.
   * `title` is the card heading, `actions` the footer, `field` (default) a labelled value,
   * `hidden` is left out of the card.
   */
  card?: 'title' | 'field' | 'actions' | 'hidden';
  /** Table only: hide this column below lg to keep the table from crowding. */
  hideBelowLg?: boolean;
  className?: string;
}

export interface AdminDataTableProps<T> {
  columns: AdminColumn<T>[];
  rows: readonly T[];
  rowKey: (row: T) => string;
  /** Accessible name for the table / card list. */
  label: string;
  className?: string;
}

/**
 * One data set, two layouts: a table from md up and stacked cards below it, so
 * the page never scrolls sideways at phone widths. Only one layout is visible
 * (the other is display:none, so it is also absent from the accessibility tree).
 */
export function AdminDataTable<T>({ columns, rows, rowKey, label, className }: AdminDataTableProps<T>) {
  const titleCols = columns.filter((c) => c.card === 'title');
  const fieldCols = columns.filter((c) => (c.card ?? 'field') === 'field');
  const actionCols = columns.filter((c) => c.card === 'actions');

  return (
    <div className={cn('min-w-0', className)}>
      {/* md and up: table */}
      <div className="hidden md:block rounded-xl border border-border bg-card shadow-card overflow-hidden">
        <Table className="[&_th]:whitespace-nowrap">
          <caption className="sr-only">{label}</caption>
          <TableHeader>
            <TableRow>
              {columns.map((c) => (
                <TableHead key={c.id} className={cn(c.hideBelowLg && 'max-lg:hidden', c.className)}>
                  {c.header}
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((row) => (
              <TableRow key={rowKey(row)}>
                {columns.map((c) => (
                  <TableCell key={c.id} className={cn('align-middle', c.hideBelowLg && 'max-lg:hidden', c.className)}>
                    {c.cell(row)}
                  </TableCell>
                ))}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      {/* below md: stacked cards */}
      <ul aria-label={label} className="md:hidden space-y-3">
        {rows.map((row) => (
          <li key={rowKey(row)} className="rounded-xl border border-border bg-card p-4 shadow-card">
            {titleCols.length > 0 && (
              <div className="min-w-0 space-y-1">
                {titleCols.map((c) => (
                  <div key={c.id} className="min-w-0 break-words">
                    {c.cell(row)}
                  </div>
                ))}
              </div>
            )}
            {fieldCols.length > 0 && (
              <dl className={cn('grid grid-cols-2 gap-x-4 gap-y-3 text-sm', titleCols.length > 0 && 'mt-3')}>
                {fieldCols.map((c) => (
                  <div key={c.id} className="min-w-0">
                    <dt className="text-xs font-medium text-muted-foreground">{c.header}</dt>
                    <dd className="mt-0.5 break-words text-foreground">{c.cell(row)}</dd>
                  </div>
                ))}
              </dl>
            )}
            {actionCols.length > 0 && (
              <div className="mt-3 flex flex-wrap items-center gap-1 border-t border-border pt-3">
                {actionCols.map((c) => (
                  <div key={c.id} className="flex flex-wrap items-center gap-1">
                    {c.cell(row)}
                  </div>
                ))}
              </div>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}

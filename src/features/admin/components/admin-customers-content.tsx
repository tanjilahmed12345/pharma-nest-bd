'use client';

import { useMemo, useState } from 'react';
import { PublicUser } from '@/types';
import { userService } from '@/services/user';
import { orderService } from '@/services/orders';
import { formatDate } from '@/lib/utils';
import { AdminPageHeader } from './admin-page-header';
import { AdminTableToolbar } from '@/components/admin/admin-table-toolbar';
import { AdminDataTable, type AdminColumn } from '@/components/admin/admin-data-table';
import { AdminListSkeleton, AdminLoadError } from '@/components/admin/admin-states';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { EmptyState } from '@/components/ui/empty-state';
import { Money } from '@/components/ui/price';
import { useAdminData } from '../hooks/use-admin-data';
import { useAdminAction } from '../hooks/use-admin-action';
import { Users, SearchX, UserX, UserCheck } from 'lucide-react';
import Link from 'next/link';

interface CustomerRow {
  user: PublicUser;
  orderCount: number;
  totalSpent: number;
}

async function loadCustomers(): Promise<CustomerRow[]> {
  const [users, orders] = await Promise.all([userService.getCustomers(), orderService.getOrders()]);
  return users.map((user) => {
    const userOrders = orders.filter((o) => o.userId === user.id);
    return {
      user,
      orderCount: userOrders.length,
      totalSpent: userOrders.reduce((sum, o) => sum + o.total, 0),
    };
  });
}

export function AdminCustomersContent() {
  const { data, status, refresh, retry } = useAdminData(loadCustomers);
  const { run, isPendingKey } = useAdminAction();
  const [search, setSearch] = useState('');
  const [deactivateTarget, setDeactivateTarget] = useState<PublicUser | null>(null);

  const customers = useMemo(() => data ?? [], [data]);
  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return customers;
    return customers.filter(
      (c) => c.user.name.toLowerCase().includes(q) || c.user.email.toLowerCase().includes(q) || c.user.phone.includes(q),
    );
  }, [customers, search]);

  const setActive = async (user: PublicUser, isActive: boolean) => {
    const ok = await run(`${isActive ? 'activate' : 'deactivate'}:${user.id}`, () => userService.updateUser(user.id, { isActive }), {
      success: isActive ? `${user.name} was reactivated` : `${user.name} was deactivated`,
      failure: `Could not update ${user.name}. Please try again.`,
    });
    if (ok) {
      setDeactivateTarget(null);
      refresh();
    }
  };

  if (status === 'loading') return <AdminListSkeleton rows={5} label="Loading customers" />;
  if (status === 'error') return <AdminLoadError what="customers" onRetry={retry} />;

  const columns: AdminColumn<CustomerRow>[] = [
    {
      id: 'customer',
      header: 'Customer',
      card: 'title',
      cell: (c) => (
        <div className="min-w-0">
          <p className="text-sm font-medium break-words">{c.user.name}</p>
          <p className="text-xs text-muted-foreground break-all">{c.user.email}</p>
        </div>
      ),
    },
    { id: 'phone', header: 'Phone', cell: (c) => <span className="text-sm">{c.user.phone || '-'}</span> },
    { id: 'orders', header: 'Orders', cell: (c) => <span className="text-sm font-medium tabular-nums">{c.orderCount}</span> },
    { id: 'spent', header: 'Spent', cell: (c) => <Money locale="en" amount={c.totalSpent} className="text-sm" /> },
    { id: 'joined', header: 'Joined', hideBelowLg: true, cell: (c) => <span className="text-sm text-muted-foreground">{formatDate(c.user.createdAt)}</span> },
    {
      id: 'status',
      header: 'Status',
      cell: (c) => <Badge variant={c.user.isActive ? 'success' : 'default'}>{c.user.isActive ? 'Active' : 'Inactive'}</Badge>,
    },
    {
      id: 'actions',
      header: 'Actions',
      card: 'actions',
      cell: (c) =>
        c.user.isActive ? (
          <Button variant="outline" size="sm" onClick={() => setDeactivateTarget(c.user)} aria-label={`Deactivate ${c.user.name}`}>
            <UserX className="h-4 w-4" aria-hidden="true" /> Deactivate
          </Button>
        ) : (
          <Button
            variant="outline"
            size="sm"
            onClick={() => setActive(c.user, true)}
            isLoading={isPendingKey(`activate:${c.user.id}`)}
            aria-label={`Reactivate ${c.user.name}`}
          >
            {isPendingKey(`activate:${c.user.id}`) ? null : <UserCheck className="h-4 w-4" aria-hidden="true" />} Reactivate
          </Button>
        ),
    },
  ];

  return (
    <div>
      <AdminPageHeader title="Customers" description={`${customers.length} registered customer${customers.length === 1 ? '' : 's'}`} />

      {customers.length === 0 ? (
        <EmptyState
          icon={<Users className="h-10 w-10" />}
          title="No customers yet"
          description="Customers appear here once they create an account."
          action={
            <Link href="/">
              <Button variant="outline">View storefront</Button>
            </Link>
          }
        />
      ) : (
        <>
          <AdminTableToolbar
            searchValue={search}
            onSearchChange={setSearch}
            searchPlaceholder="Search name, email, phone..."
            searchLabel="Search customers"
          />
          {filtered.length === 0 ? (
            <EmptyState
              icon={<SearchX className="h-10 w-10" />}
              title="No customers found"
              description="No customer matches that search."
              action={
                <Button variant="outline" onClick={() => setSearch('')}>
                  Clear search
                </Button>
              }
            />
          ) : (
            <AdminDataTable label="Customers" columns={columns} rows={filtered} rowKey={(c) => c.user.id} />
          )}
        </>
      )}

      <ConfirmDialog
        isOpen={deactivateTarget !== null}
        title="Deactivate this customer?"
        description={
          <>
            <strong className="font-semibold text-foreground">{deactivateTarget?.name}</strong> will be marked inactive. Their order history is kept and you
            can reactivate them at any time.
          </>
        }
        confirmLabel="Deactivate"
        isLoading={deactivateTarget !== null && isPendingKey(`deactivate:${deactivateTarget.id}`)}
        onConfirm={() => deactivateTarget && setActive(deactivateTarget, false)}
        onCancel={() => setDeactivateTarget(null)}
        fallbackFocusSelector="#admin-main"
      />
    </div>
  );
}

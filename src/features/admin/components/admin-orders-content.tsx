'use client';

import { useMemo, useState } from 'react';
import { Order } from '@/types';
import { adminOrderService } from '@/services/admin';
import { formatDate } from '@/lib/utils';
import { PAYMENT_STATUS_LABELS } from '@/lib/constants';
import { AdminPageHeader } from './admin-page-header';
import { AdminTableToolbar } from '@/components/admin/admin-table-toolbar';
import { AdminDataTable, type AdminColumn } from '@/components/admin/admin-data-table';
import { AdminLinkButton } from '@/components/admin/admin-link-button';
import { AdminListSkeleton, AdminLoadError } from '@/components/admin/admin-states';
import { Tabs, Tab } from '@/components/ui/tabs';
import { OrderStatusBadge } from '@/components/order/order-status-badge';
import { StatusPill } from '@/components/common/status-pill';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { Money } from '@/components/ui/price';
import { useAdminData } from '../hooks/use-admin-data';
import { Eye, ShoppingCart, SearchX } from 'lucide-react';

const TAB_DEFS = [
  { id: 'all', label: 'All' },
  { id: 'pending', label: 'Pending' },
  { id: 'prescription_review_pending', label: 'Rx Review' },
  { id: 'processing', label: 'Processing' },
  { id: 'shipped', label: 'Shipped' },
  { id: 'delivered', label: 'Delivered' },
];

const loadOrders = () => adminOrderService.getAllOrders();

export function AdminOrdersContent() {
  const { data, status, retry } = useAdminData(loadOrders);
  const [activeTab, setActiveTab] = useState('all');
  const [search, setSearch] = useState('');

  const orders = useMemo(() => data ?? [], [data]);

  const tabs: Tab[] = useMemo(
    () =>
      TAB_DEFS.map((t) => ({
        ...t,
        count: t.id === 'all' ? orders.length : orders.filter((o) => o.orderStatus === t.id).length,
      })),
    [orders],
  );

  const filtered = useMemo(() => {
    let list = activeTab === 'all' ? orders : orders.filter((o) => o.orderStatus === activeTab);
    const q = search.trim().toLowerCase();
    if (q) list = list.filter((o) => o.orderNumber.toLowerCase().includes(q));
    return list;
  }, [orders, activeTab, search]);

  if (status === 'loading') return <AdminListSkeleton rows={6} label="Loading orders" />;
  if (status === 'error') return <AdminLoadError what="orders" onRetry={retry} />;

  const columns: AdminColumn<Order>[] = [
    {
      id: 'order',
      header: 'Order',
      card: 'title',
      cell: (o) => {
        const count = o.items.reduce((s, i) => s + i.quantity, 0);
        return (
          <div className="min-w-0">
            <p className="font-mono text-sm font-medium break-all">{o.orderNumber}</p>
            <p className="text-xs text-muted-foreground">
              {count} item{count === 1 ? '' : 's'}
            </p>
          </div>
        );
      },
    },
    { id: 'date', header: 'Date', cell: (o) => <span className="text-sm text-muted-foreground">{formatDate(o.createdAt)}</span> },
    { id: 'total', header: 'Total', cell: (o) => <Money locale="en" amount={o.total} className="text-sm font-medium" /> },
    { id: 'status', header: 'Status', cell: (o) => <OrderStatusBadge status={o.orderStatus} /> },
    {
      id: 'payment',
      header: 'Payment',
      hideBelowLg: true,
      cell: (o) => <StatusPill status={o.paymentStatus} label={PAYMENT_STATUS_LABELS[o.paymentStatus] || o.paymentStatus} />,
    },
    {
      id: 'action',
      header: 'Action',
      card: 'actions',
      cell: (o) => (
        <AdminLinkButton href={`/admin/orders/${o.id}`} variant="outline" size="sm" aria-label={`View order ${o.orderNumber}`}>
          <Eye className="mr-1.5 h-4 w-4" aria-hidden="true" /> View
        </AdminLinkButton>
      ),
    },
  ];

  return (
    <div>
      <AdminPageHeader title="Orders" description={`${orders.length} total order${orders.length === 1 ? '' : 's'}`} />

      {orders.length === 0 ? (
        <EmptyState
          icon={<ShoppingCart className="h-10 w-10" />}
          title="No orders yet"
          description="New orders will show up here as customers check out."
          action={<AdminLinkButton href="/admin/dashboard" variant="outline">Back to dashboard</AdminLinkButton>}
        />
      ) : (
        <>
          <Tabs tabs={tabs} activeTab={activeTab} onChange={setActiveTab} className="mb-4" />
          <AdminTableToolbar
            searchValue={search}
            onSearchChange={setSearch}
            searchPlaceholder="Search by order number..."
            searchLabel="Search orders by number"
          />

          {filtered.length === 0 ? (
            <EmptyState
              icon={<SearchX className="h-10 w-10" />}
              title="No orders found"
              description="No order matches this tab and search."
              action={
                <Button
                  variant="outline"
                  onClick={() => {
                    setActiveTab('all');
                    setSearch('');
                  }}
                >
                  Show all orders
                </Button>
              }
            />
          ) : (
            <AdminDataTable label="Orders" columns={columns} rows={filtered} rowKey={(o) => o.id} />
          )}
        </>
      )}
    </div>
  );
}

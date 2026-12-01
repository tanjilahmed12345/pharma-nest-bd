'use client';

import Link from 'next/link';
import { adminDashboardService } from '@/services/admin';
import { DashboardStatCard } from '@/components/admin/dashboard-stat-card';
import { AdminLinkButton } from '@/components/admin/admin-link-button';
import { AdminDashboardSkeleton, AdminLoadError } from '@/components/admin/admin-states';
import { OrderCard } from '@/components/order/order-card';
import { MedicineImage } from '@/components/product/medicine-image';
import { AdminPageHeader } from './admin-page-header';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { Money } from '@/components/ui/price';
import { useAdminData } from '../hooks/use-admin-data';
import { LOW_STOCK_THRESHOLD } from '@/lib/constants/admin';
import {
  ShoppingCart, DollarSign, FileText, Wallet, AlertTriangle, Plus, ClipboardCheck, CreditCard, PackageCheck, ShoppingBag,
} from 'lucide-react';

const loadStats = () => adminDashboardService.getDashboardStats();

export function AdminDashboardContent() {
  const { data: stats, status, retry } = useAdminData(loadStats);

  if (status === 'loading') return <AdminDashboardSkeleton />;
  if (status === 'error' || !stats) return <AdminLoadError what="the dashboard" onRetry={retry} />;

  const recent = stats.recentOrders.slice(0, 5);
  const lowStock = stats.lowStockProducts.slice(0, 6);

  return (
    <div className="space-y-6">
      <AdminPageHeader title="Dashboard" description="Overview of your pharmacy operations" />

      <section aria-label="Key figures" className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        <DashboardStatCard
          title="Orders today"
          value={stats.ordersToday}
          hint={`${stats.totalOrders} in total`}
          icon={<ShoppingCart className="h-5 w-5" />}
          href="/admin/orders"
        />
        <DashboardStatCard
          title="Revenue"
          value={<Money locale="en" amount={stats.totalRevenue} />}
          hint={
            <>
              <Money locale="en" amount={stats.salesThisMonth} /> this month · delivered orders
            </>
          }
          icon={<DollarSign className="h-5 w-5" />}
          href="/admin/orders"
        />
        <DashboardStatCard
          title="Pending Rx"
          value={stats.pendingPrescriptions}
          hint="Prescriptions to review"
          icon={<FileText className="h-5 w-5" />}
          tone={stats.pendingPrescriptions > 0 ? 'attention' : 'default'}
          href="/admin/prescriptions"
        />
        <DashboardStatCard
          title="Pending payments"
          value={stats.pendingPayments}
          hint="Awaiting verification"
          icon={<Wallet className="h-5 w-5" />}
          tone={stats.pendingPayments > 0 ? 'attention' : 'default'}
          href="/admin/payments"
        />
        <DashboardStatCard
          className="col-span-2 lg:col-span-1"
          title="Low stock"
          value={stats.lowStockProducts.length}
          hint={`${LOW_STOCK_THRESHOLD} units or fewer`}
          icon={<AlertTriangle className="h-5 w-5" />}
          tone={stats.lowStockProducts.length > 0 ? 'attention' : 'default'}
          href="/admin/products"
        />
      </section>

      <div className="flex flex-wrap gap-2">
        <AdminLinkButton href="/admin/products/new" size="sm">
          <Plus className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" /> Add Product
        </AdminLinkButton>
        <AdminLinkButton href="/admin/prescriptions" size="sm" variant="outline">
          <ClipboardCheck className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" /> Review Prescriptions
        </AdminLinkButton>
        <AdminLinkButton href="/admin/payments" size="sm" variant="outline">
          <CreditCard className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" /> Verify Payments
        </AdminLinkButton>
        <AdminLinkButton href="/admin/orders" size="sm" variant="outline">
          <ShoppingCart className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" /> Manage Orders
        </AdminLinkButton>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <section aria-labelledby="recent-orders-heading" className="min-w-0 lg:col-span-2">
          <div className="mb-3 flex items-center justify-between">
            <h2 id="recent-orders-heading" className="text-lg font-semibold">
              Recent Orders
            </h2>
            <Link href="/admin/orders" className="inline-flex min-h-11 items-center text-sm text-primary hover:underline">
              View all
            </Link>
          </div>
          {recent.length === 0 ? (
            <Card>
              <EmptyState
                icon={<ShoppingBag className="h-10 w-10" />}
                title="No orders yet"
                description="New orders will appear here as customers check out."
                action={
                  <AdminLinkButton href="/admin/products" variant="outline">
                    Review the catalog
                  </AdminLinkButton>
                }
              />
            </Card>
          ) : (
            <ul className="space-y-2">
              {recent.map((order) => (
                <li key={order.id}>
                  <OrderCard order={order} href={`/admin/orders/${order.id}`} />
                </li>
              ))}
            </ul>
          )}
        </section>

        <section aria-labelledby="low-stock-heading" className="min-w-0">
          <div className="mb-3 flex items-center justify-between">
            <h2 id="low-stock-heading" className="flex items-center gap-1.5 text-lg font-semibold">
              <AlertTriangle className="h-4 w-4 text-warning" aria-hidden="true" /> Low Stock
            </h2>
            <Link href="/admin/products" className="inline-flex min-h-11 items-center text-sm text-primary hover:underline">
              Manage
            </Link>
          </div>
          <Card padding="sm">
            {lowStock.length === 0 ? (
              <EmptyState
                className="py-8"
                icon={<PackageCheck className="h-8 w-8" />}
                title="Stock looks healthy"
                description={`No active product is at ${LOW_STOCK_THRESHOLD} units or fewer.`}
              />
            ) : (
              <ul className="divide-y divide-border">
                {lowStock.map((p) => (
                  <li key={p.id}>
                    <Link
                      href={`/admin/products/${p.id}/edit`}
                      className="flex items-center gap-3 rounded-lg px-1 py-2 hover:bg-muted/50"
                    >
                      <MedicineImage
                        name={p.name}
                        dosageForm={p.dosageForm}
                        strength={p.strength}
                        manufacturer={p.manufacturer}
                        genericName={p.genericName}
                        isPrescriptionRequired={p.isPrescriptionRequired}
                        image={p.image}
                        size="xs"
                        decorative
                      />
                      <span className="min-w-0 flex-1">
                        <span className="block text-sm font-medium break-words">{p.name}</span>
                        <span className="block text-xs text-muted-foreground break-words">{p.strength}</span>
                      </span>
                      {p.stockQty <= 0 ? (
                        <Badge variant="danger">Out of stock</Badge>
                      ) : (
                        <Badge variant="warning">{p.stockQty} left</Badge>
                      )}
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </section>
      </div>
    </div>
  );
}

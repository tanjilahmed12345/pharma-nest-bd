'use client';

import { useCallback, useMemo, useState } from 'react';
import { Product } from '@/types';
import { adminProductService } from '@/services/admin';
import { AdminPageHeader } from './admin-page-header';
import { AdminTableToolbar } from '@/components/admin/admin-table-toolbar';
import { AdminDataTable, type AdminColumn } from '@/components/admin/admin-data-table';
import { AdminLinkButton } from '@/components/admin/admin-link-button';
import { AdminListSkeleton, AdminLoadError } from '@/components/admin/admin-states';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { EmptyState } from '@/components/ui/empty-state';
import { Pagination } from '@/components/ui/pagination';
import { Money } from '@/components/ui/price';
import { Select } from '@/components/ui/select';
import { MedicineImage } from '@/components/product/medicine-image';
import { PrescriptionBadge } from '@/components/product/prescription-badge';
import { useAdminData } from '../hooks/use-admin-data';
import { useAdminAction } from '../hooks/use-admin-action';
import {
  DEFAULT_PRODUCT_QUERY,
  PRODUCT_SORT_OPTIONS,
  STOCK_FILTER_OPTIONS,
  filterAndSortProducts,
  getStockLevel,
  paginate,
  type ProductListQuery,
  type ProductSort,
  type StockFilter,
} from '../lib/product-list';
import { Plus, Pencil, Trash2, Star, Eye, EyeOff, PackageOpen, SearchX } from 'lucide-react';

const PAGE_SIZE = 10;

async function loadProducts() {
  const [res, categories] = await Promise.all([
    adminProductService.getProducts({ pageSize: 9999 }),
    adminProductService.getCategories(),
  ]);
  return { products: res.data, categories };
}

export function AdminProductsContent() {
  const { data, status, refresh, retry } = useAdminData(loadProducts);
  const { run, isPendingKey } = useAdminAction();
  const [query, setQuery] = useState<ProductListQuery>(DEFAULT_PRODUCT_QUERY);
  const [page, setPage] = useState(1);
  const [deleteTarget, setDeleteTarget] = useState<Product | null>(null);

  const products = useMemo(() => data?.products ?? [], [data]);
  const categories = useMemo(() => data?.categories ?? [], [data]);
  const categoryName = useCallback((id: string) => categories.find((c) => c.id === id)?.name ?? '-', [categories]);

  const filtered = useMemo(() => filterAndSortProducts(products, query), [products, query]);
  const view = paginate(filtered, page, PAGE_SIZE);

  const updateQuery = (patch: Partial<ProductListQuery>) => {
    setQuery((q) => ({ ...q, ...patch }));
    setPage(1);
  };
  const isFiltered = query.search !== '' || query.categoryId !== '' || query.stock !== 'all';

  const toggleActive = async (p: Product) => {
    const ok = await run(`active:${p.id}`, () => adminProductService.toggleProductActive(p.id), {
      success: p.isActive ? `${p.name} is now hidden from the store` : `${p.name} is now visible in the store`,
      failure: `Could not update ${p.name}. Please try again.`,
    });
    if (ok) refresh();
  };

  const toggleFeatured = async (p: Product) => {
    const ok = await run(`featured:${p.id}`, () => adminProductService.toggleProductFeatured(p.id), {
      success: p.isFeatured ? `${p.name} removed from featured` : `${p.name} marked as featured`,
      failure: `Could not update ${p.name}. Please try again.`,
    });
    if (ok) refresh();
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    const target = deleteTarget;
    const ok = await run(`delete:${target.id}`, () => adminProductService.deleteProduct(target.id), {
      success: `${target.name} was deleted`,
      failure: `Could not delete ${target.name}. Please try again.`,
    });
    if (ok) {
      setDeleteTarget(null);
      refresh();
    }
  };

  if (status === 'loading') return <AdminListSkeleton rows={6} label="Loading products" />;
  if (status === 'error') return <AdminLoadError what="products" onRetry={retry} />;

  const columns: AdminColumn<Product>[] = [
    {
      id: 'product',
      header: 'Product',
      card: 'title',
      cell: (p) => (
        <div className="flex min-w-0 items-center gap-3">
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
          <div className="min-w-0">
            <p className="text-sm font-medium break-words">{p.name}</p>
            <p className="text-xs text-muted-foreground break-words">
              {p.genericName} · {p.strength}
            </p>
            {p.isPrescriptionRequired && (
              <div className="mt-1">
                <PrescriptionBadge />
              </div>
            )}
          </div>
        </div>
      ),
    },
    { id: 'category', header: 'Category', hideBelowLg: true, cell: (p) => <span className="text-sm">{categoryName(p.categoryId)}</span> },
    {
      id: 'price',
      header: 'Price',
      cell: (p) => (
        <span className="text-sm">
          <Money locale="en" amount={p.discountPrice || p.price} className="font-medium" />
          {p.discountPrice ? (
            <del className="ml-1 text-xs text-muted-foreground">
              <span className="sr-only">Original price </span>
              <Money locale="en" amount={p.price} />
            </del>
          ) : null}
        </span>
      ),
    },
    {
      id: 'stock',
      header: 'Stock',
      cell: (p) => {
        const level = getStockLevel(p);
        return (
          <div className="flex flex-wrap items-center gap-1.5">
            <span className={level === 'ok' ? 'text-sm tabular-nums' : 'text-sm font-medium tabular-nums text-danger'}>{p.stockQty}</span>
            {level === 'low' && <Badge variant="warning">Low stock</Badge>}
            {level === 'out' && <Badge variant="danger">Out of stock</Badge>}
          </div>
        );
      },
    },
    {
      id: 'status',
      header: 'Status',
      hideBelowLg: true,
      cell: (p) => (
        <div className="flex flex-wrap gap-1">
          <Badge variant={p.isActive ? 'success' : 'default'}>{p.isActive ? 'Active' : 'Inactive'}</Badge>
          {p.isFeatured && <Badge variant="warning">Featured</Badge>}
        </div>
      ),
    },
    {
      id: 'actions',
      header: 'Actions',
      card: 'actions',
      cell: (p) => (
        <div className="flex items-center gap-0.5">
          <AdminLinkButton href={`/admin/products/${p.id}/edit`} variant="ghost" size="icon" aria-label={`Edit ${p.name}`}>
            <Pencil className="h-4 w-4" aria-hidden="true" />
          </AdminLinkButton>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => toggleActive(p)}
            isLoading={isPendingKey(`active:${p.id}`)}
            aria-label={p.isActive ? `Hide ${p.name} from the store` : `Show ${p.name} in the store`}
          >
            {isPendingKey(`active:${p.id}`) ? null : p.isActive ? <EyeOff className="h-4 w-4" aria-hidden="true" /> : <Eye className="h-4 w-4" aria-hidden="true" />}
          </Button>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => toggleFeatured(p)}
            isLoading={isPendingKey(`featured:${p.id}`)}
            aria-pressed={p.isFeatured}
            aria-label={`Featured: ${p.name}`}
          >
            {isPendingKey(`featured:${p.id}`) ? null : <Star className={`h-4 w-4 ${p.isFeatured ? 'fill-warning text-warning' : ''}`} aria-hidden="true" />}
          </Button>
          <Button variant="ghost" size="icon" onClick={() => setDeleteTarget(p)} aria-label={`Delete ${p.name}`}>
            <Trash2 className="h-4 w-4 text-danger" aria-hidden="true" />
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div>
      <AdminPageHeader
        title="Products"
        description={`${products.length} product${products.length === 1 ? '' : 's'}`}
        actions={
          <AdminLinkButton href="/admin/products/new" size="sm">
            <Plus className="mr-1.5 h-4 w-4" aria-hidden="true" /> Add Product
          </AdminLinkButton>
        }
      />

      {products.length === 0 ? (
        <EmptyState
          icon={<PackageOpen className="h-10 w-10" />}
          title="No products yet"
          description="Add your first product to start selling."
          action={
            <AdminLinkButton href="/admin/products/new">
              <Plus className="mr-1.5 h-4 w-4" aria-hidden="true" /> Add Product
            </AdminLinkButton>
          }
        />
      ) : (
        <>
          <AdminTableToolbar
            searchValue={query.search}
            onSearchChange={(search) => updateQuery({ search })}
            searchPlaceholder="Search name, generic, brand..."
            searchLabel="Search products"
            filters={
              <>
                <div className="sm:w-48">
                  <Select
                    aria-label="Filter by category"
                    value={query.categoryId}
                    onChange={(e) => updateQuery({ categoryId: e.target.value })}
                    options={[{ value: '', label: 'All categories' }, ...categories.map((c) => ({ value: c.id, label: c.name }))]}
                  />
                </div>
                <div className="sm:w-48">
                  <Select
                    aria-label="Filter by stock level"
                    value={query.stock}
                    onChange={(e) => updateQuery({ stock: e.target.value as StockFilter })}
                    options={STOCK_FILTER_OPTIONS}
                  />
                </div>
                <div className="sm:w-44">
                  <Select
                    aria-label="Sort products"
                    value={query.sort}
                    onChange={(e) => updateQuery({ sort: e.target.value as ProductSort })}
                    options={PRODUCT_SORT_OPTIONS}
                  />
                </div>
              </>
            }
          />

          {filtered.length === 0 ? (
            <EmptyState
              icon={<SearchX className="h-10 w-10" />}
              title="No products match"
              description="Try a different search or clear the filters."
              action={
                <Button
                  variant="outline"
                  onClick={() => {
                    setQuery(DEFAULT_PRODUCT_QUERY);
                    setPage(1);
                  }}
                >
                  Clear filters
                </Button>
              }
            />
          ) : (
            <>
              <p className="mb-2 text-sm text-muted-foreground" role="status" aria-live="polite">
                Showing {view.from}-{view.to} of {view.total} product{view.total === 1 ? '' : 's'}
                {isFiltered ? ' (filtered)' : ''}
              </p>
              <AdminDataTable label="Products" columns={columns} rows={view.items} rowKey={(p) => p.id} />
              <Pagination className="mt-4" currentPage={view.page} totalPages={view.totalPages} onPageChange={setPage} />
            </>
          )}
        </>
      )}

      <ConfirmDialog
        isOpen={deleteTarget !== null}
        title="Delete this product?"
        description={
          <>
            <strong className="font-semibold text-foreground">{deleteTarget?.name}</strong> will be removed from the catalog. Past orders keep their
            own copy of the item. This cannot be undone.
          </>
        }
        confirmLabel="Delete product"
        isLoading={deleteTarget !== null && isPendingKey(`delete:${deleteTarget.id}`)}
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
        fallbackFocusSelector="#admin-main"
      />
    </div>
  );
}

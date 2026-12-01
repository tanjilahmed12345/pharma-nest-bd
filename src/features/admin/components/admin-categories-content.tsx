'use client';

import { useMemo, useState } from 'react';
import { Category } from '@/types';
import { adminProductService } from '@/services/admin';
import { AdminPageHeader } from './admin-page-header';
import { AdminDataTable, type AdminColumn } from '@/components/admin/admin-data-table';
import { AdminListSkeleton, AdminLoadError } from '@/components/admin/admin-states';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { EmptyState } from '@/components/ui/empty-state';
import { Modal } from '@/components/ui/modal';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Checkbox } from '@/components/ui/checkbox';
import { useAdminData } from '../hooks/use-admin-data';
import { useAdminAction } from '../hooks/use-admin-action';
import { Plus, Pencil, Trash2, FolderTree } from 'lucide-react';

async function loadCategories() {
  const [categories, products] = await Promise.all([
    adminProductService.getCategories(),
    adminProductService.getProducts({ pageSize: 9999 }),
  ]);
  const productCounts: Record<string, number> = {};
  for (const p of products.data) productCounts[p.categoryId] = (productCounts[p.categoryId] ?? 0) + 1;
  return { categories, productCounts };
}

export function AdminCategoriesContent() {
  const { data, status, refresh, retry } = useAdminData(loadCategories);
  const { run, isPendingKey } = useAdminAction();
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formName, setFormName] = useState('');
  const [formDesc, setFormDesc] = useState('');
  const [formActive, setFormActive] = useState(true);
  const [nameError, setNameError] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<Category | null>(null);

  const categories = useMemo(() => data?.categories ?? [], [data]);
  const productCounts = data?.productCounts ?? {};

  const openNew = () => {
    setEditingId(null);
    setFormName('');
    setFormDesc('');
    setFormActive(true);
    setNameError('');
    setShowForm(true);
  };

  const openEdit = (cat: Category) => {
    setEditingId(cat.id);
    setFormName(cat.name);
    setFormDesc(cat.description);
    setFormActive(cat.isActive);
    setNameError('');
    setShowForm(true);
  };

  const handleSave = async () => {
    const name = formName.trim();
    if (!name) {
      setNameError('Enter a category name');
      return;
    }
    const ok = await run(
      'save',
      () =>
        editingId
          ? adminProductService.updateCategory(editingId, { name, description: formDesc, isActive: formActive })
          : adminProductService.createCategory({
              name,
              slug: name.toLowerCase().replace(/\s+/g, '-'),
              description: formDesc,
              image: '',
              isActive: formActive,
              sortOrder: categories.length + 1,
            }),
      {
        success: editingId ? `${name} was updated` : `${name} was added`,
        failure: 'Could not save the category. Please try again.',
      },
    );
    if (ok) {
      setShowForm(false);
      refresh();
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    const target = deleteTarget;
    const ok = await run(`delete:${target.id}`, () => adminProductService.deleteCategory(target.id), {
      success: `${target.name} was deleted`,
      failure: `Could not delete ${target.name}. Please try again.`,
    });
    if (ok) {
      setDeleteTarget(null);
      refresh();
    }
  };

  if (status === 'loading') return <AdminListSkeleton rows={5} toolbar={false} label="Loading categories" />;
  if (status === 'error') return <AdminLoadError what="categories" onRetry={retry} />;

  const columns: AdminColumn<Category>[] = [
    {
      id: 'name',
      header: 'Name',
      card: 'title',
      cell: (cat) => (
        <div className="min-w-0">
          <p className="text-sm font-medium break-words">{cat.name}</p>
          {cat.description && <p className="text-xs text-muted-foreground line-clamp-2 md:line-clamp-1">{cat.description}</p>}
        </div>
      ),
    },
    { id: 'slug', header: 'Slug', cell: (cat) => <span className="font-mono text-xs text-muted-foreground break-all">{cat.slug}</span> },
    { id: 'products', header: 'Products', cell: (cat) => <span className="text-sm tabular-nums">{productCounts[cat.id] ?? 0}</span> },
    {
      id: 'status',
      header: 'Status',
      cell: (cat) => <Badge variant={cat.isActive ? 'success' : 'default'}>{cat.isActive ? 'Active' : 'Inactive'}</Badge>,
    },
    {
      id: 'actions',
      header: 'Actions',
      card: 'actions',
      cell: (cat) => (
        <div className="flex gap-0.5">
          <Button variant="ghost" size="icon" onClick={() => openEdit(cat)} aria-label={`Edit ${cat.name}`}>
            <Pencil className="h-4 w-4" aria-hidden="true" />
          </Button>
          <Button variant="ghost" size="icon" onClick={() => setDeleteTarget(cat)} aria-label={`Delete ${cat.name}`}>
            <Trash2 className="h-4 w-4 text-danger" aria-hidden="true" />
          </Button>
        </div>
      ),
    },
  ];

  const deleteCount = deleteTarget ? (productCounts[deleteTarget.id] ?? 0) : 0;

  return (
    <div>
      <AdminPageHeader
        title="Categories"
        description={`${categories.length} categor${categories.length === 1 ? 'y' : 'ies'}`}
        actions={
          <Button size="sm" onClick={openNew}>
            <Plus className="h-4 w-4" aria-hidden="true" /> Add Category
          </Button>
        }
      />

      {categories.length === 0 ? (
        <EmptyState
          icon={<FolderTree className="h-10 w-10" />}
          title="No categories yet"
          description="Categories group your products so customers can browse them."
          action={
            <Button onClick={openNew}>
              <Plus className="h-4 w-4" aria-hidden="true" /> Add Category
            </Button>
          }
        />
      ) : (
        <AdminDataTable label="Categories" columns={columns} rows={categories} rowKey={(c) => c.id} />
      )}

      <Modal isOpen={showForm} onClose={() => setShowForm(false)} title={editingId ? 'Edit Category' : 'Add Category'}>
        <form
          className="space-y-4"
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            void handleSave();
          }}
        >
          <Input
            label="Name"
            required
            value={formName}
            error={nameError}
            onChange={(e) => {
              setFormName(e.target.value);
              if (nameError) setNameError('');
            }}
          />
          <Textarea label="Description" value={formDesc} onChange={(e) => setFormDesc(e.target.value)} rows={2} />
          <Checkbox label="Active" checked={formActive} onChange={(e) => setFormActive((e.target as HTMLInputElement).checked)} />
          <div className="flex flex-col-reverse gap-2 sm:flex-row">
            <Button type="button" variant="ghost" onClick={() => setShowForm(false)}>
              Cancel
            </Button>
            <Button type="submit" isLoading={isPendingKey('save')}>
              Save
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={deleteTarget !== null}
        title="Delete this category?"
        description={
          <>
            <strong className="font-semibold text-foreground">{deleteTarget?.name}</strong> will be removed.
            {deleteCount > 0 && (
              <>
                {' '}
                {deleteCount} product{deleteCount === 1 ? ' is' : 's are'} still in this category and will be left without one.
              </>
            )}{' '}
            This cannot be undone.
          </>
        }
        confirmLabel="Delete category"
        isLoading={deleteTarget !== null && isPendingKey(`delete:${deleteTarget.id}`)}
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
        fallbackFocusSelector="#admin-main"
      />
    </div>
  );
}

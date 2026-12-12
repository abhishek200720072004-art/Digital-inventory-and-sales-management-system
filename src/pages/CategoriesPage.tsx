import React, { useMemo, useState } from 'react';
import { Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { Button } from '../components/common/Button';
import { ConfirmDialog } from '../components/common/ConfirmDialog';
import { DataTable, TableColumn } from '../components/common/DataTable';
import { FormField, inputClassName } from '../components/common/FormField';
import { Modal } from '../components/common/Modal';
import { useAppState } from '../context/AppStateContext';
import { Category } from '../types';

export function CategoriesPage() {
  const { categories, products, addCategory, updateCategory, deleteCategory } = useAppState();
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Category | null>(null);
  const [deleting, setDeleting] = useState<Category | null>(null);

  const [categoryName, setCategoryName] = useState('');
  const [description, setDescription] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null,
  );

  const productCountMap = useMemo(() => {
    const map = new Map<string, number>();
    for (const p of products) {
      map.set(p.categoryId, (map.get(p.categoryId) ?? 0) + 1);
    }
    return map;
  }, [products]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return categories.filter(
      (c) =>
        !q ||
        c.categoryName.toLowerCase().includes(q) ||
        (c.description ?? '').toLowerCase().includes(q),
    );
  }, [categories, search]);

  const openAdd = () => {
    setEditing(null);
    setCategoryName('');
    setDescription('');
    setFormError(null);
    setModalOpen(true);
  };

  const openEdit = (cat: Category) => {
    setEditing(cat);
    setCategoryName(cat.categoryName);
    setDescription(cat.description ?? '');
    setFormError(null);
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!categoryName.trim()) {
      setFormError('Category name is required.');
      return;
    }
    const res = editing
      ? await updateCategory(editing.categoryId, { categoryName, description })
      : await addCategory({ categoryName, description });
    if (!res.ok) {
      setFormError(res.error ?? 'Failed to save category.');
      return;
    }
    setFeedback({
      type: 'success',
      text: editing
        ? `Updated category "${categoryName.trim()}".`
        : `Created category "${categoryName.trim()}".`,
    });
    setModalOpen(false);
  };

  const columns: TableColumn<Category>[] = [
    {
      key: 'name',
      header: 'Category Name',
      render: (c) => <span className="font-semibold text-light-on-surface">{c.categoryName}</span>,
    },
    {
      key: 'description',
      header: 'Description',
      render: (c) => (
        <span className="text-sm text-light-on-surface-variant">{c.description || '—'}</span>
      ),
    },
    {
      key: 'products',
      header: 'Products Count',
      align: 'right',
      render: (c) => (
        <span className="tabular-nums font-medium">{productCountMap.get(c.categoryId) ?? 0}</span>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      render: (c) => (
        <div className="inline-flex items-center justify-end gap-1">
          <button
            type="button"
            onClick={() => openEdit(c)}
            aria-label={`Edit ${c.categoryName}`}
            className="p-1.5 rounded text-brand-blue hover:bg-blue-50"
          >
            <Pencil className="w-4 h-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => setDeleting(c)}
            aria-label={`Delete ${c.categoryName}`}
            className="p-1.5 rounded text-danger hover:bg-red-50"
          >
            <Trash2 className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-light-on-surface">Category Management</h1>
          <p className="text-sm text-light-on-surface-variant">
            Organize store inventory into structured product categories.
          </p>
        </div>
        <Button onClick={openAdd}>
          <Plus className="w-4 h-4" aria-hidden="true" />
          <span>Add Category</span>
        </Button>
      </div>

      {feedback && (
        <div
          role="status"
          className={`px-4 py-3 rounded border text-sm flex items-center justify-between ${
            feedback.type === 'error'
              ? 'bg-light-error-container border-red-200 text-light-on-error-container'
              : 'bg-success-container border-green-200 text-on-success-container'
          }`}
        >
          <span>{feedback.text}</span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="text-xs font-semibold underline ml-4"
          >
            Dismiss
          </button>
        </div>
      )}

      <div className="bg-white border border-light-outline-variant rounded-md p-4 shadow-sm">
        <div className="relative max-w-md">
          <Search
            className="w-4 h-4 text-light-outline absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search categories..."
            aria-label="Search categories"
            className="w-full pl-9 pr-3 py-2 rounded border border-light-outline-variant text-sm focus:border-brand-blue focus:ring-1 focus:ring-brand-blue focus:outline-none"
          />
        </div>
      </div>

      <DataTable
        ariaLabel="Product categories table"
        columns={columns}
        rows={filtered}
        rowKey={(c) => c.categoryId}
        minWidthClass="min-w-[600px]"
      />

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Category' : 'Add New Category'}
      >
        <form onSubmit={handleSave} noValidate className="flex flex-col gap-4">
          <FormField id="cat-name" label="Category Name" required error={formError ?? undefined}>
            <input
              id="cat-name"
              type="text"
              value={categoryName}
              onChange={(e) => setCategoryName(e.target.value)}
              placeholder="e.g. Stationery & Office"
              className={inputClassName}
              autoFocus
            />
          </FormField>
          <FormField id="cat-desc" label="Description">
            <textarea
              id="cat-desc"
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Short summary of items in this category"
              className={inputClassName}
            />
          </FormField>
          <div className="mt-2 flex items-center justify-end gap-3">
            <Button variant="secondary" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">{editing ? 'Save Changes' : 'Create Category'}</Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        onConfirm={async () => {
          if (!deleting) return;
          const res = await deleteCategory(deleting.categoryId);
          setFeedback(
            res.ok
              ? { type: 'success', text: `Deleted category "${deleting.categoryName}".` }
              : { type: 'error', text: res.error ?? 'Could not delete category.' },
          );
        }}
        title="Delete Category"
        confirmLabel="Delete Category"
        message={`Delete "${deleting?.categoryName}"? Categories that still contain products cannot be deleted.`}
      />
    </div>
  );
}

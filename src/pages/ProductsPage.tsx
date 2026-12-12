import { useMemo, useState } from 'react';
import { ArrowUpDown, Eye, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { Button } from '../components/common/Button';
import { ConfirmDialog } from '../components/common/ConfirmDialog';
import { DataTable, TableColumn } from '../components/common/DataTable';
import { Modal } from '../components/common/Modal';
import { StatusBadge } from '../components/common/StatusBadge';
import { ProductFormModal } from '../components/forms/ProductFormModal';
import { useAppState } from '../context/AppStateContext';
import { Product } from '../types';
import { formatCurrency, formatDate } from '../utils/formatters';
import { getProductStockStatus } from '../utils/stockStatus';

type SortField = 'name' | 'price' | 'stock';

export function ProductsPage() {
  const {
    currentUser,
    products,
    categories,
    settings,
    addProduct,
    updateProduct,
    deleteProduct,
  } = useAppState();
  const isAdmin = currentUser?.role === 'admin';

  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [sortBy, setSortBy] = useState<SortField>('name');
  const [sortAsc, setSortAsc] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [viewingProduct, setViewingProduct] = useState<Product | null>(null);
  const [deletingProduct, setDeletingProduct] = useState<Product | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null,
  );

  const categoryMap = useMemo(
    () => new Map(categories.map((c) => [c.categoryId, c.categoryName])),
    [categories],
  );

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products
      .filter((p) => {
        if (categoryFilter !== 'all' && p.categoryId !== categoryFilter) return false;
        if (!q) return true;
        return (
          p.productName.toLowerCase().includes(q) ||
          p.sku.toLowerCase().includes(q) ||
          (categoryMap.get(p.categoryId) ?? '').toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        const dir = sortAsc ? 1 : -1;
        if (sortBy === 'price') return (a.price - b.price) * dir;
        if (sortBy === 'stock') return (a.stockQty - b.stockQty) * dir;
        return a.productName.localeCompare(b.productName) * dir;
      });
  }, [products, search, categoryFilter, sortBy, sortAsc, categoryMap]);

  const handleDelete = async (product: Product) => {
    const res = await deleteProduct(product.productId);
    if (!res.ok) {
      setFeedback({ type: 'error', text: res.error ?? 'Failed to delete product.' });
      return;
    }
    setFeedback({ type: 'success', text: `Deleted "${product.productName}".` });
  };

  const columns: TableColumn<Product>[] = [
    {
      key: 'sku',
      header: 'SKU',
      render: (p) => <span className="font-mono text-xs text-light-outline">{p.sku}</span>,
    },
    {
      key: 'name',
      header: 'Product Name',
      render: (p) => <span className="font-medium text-light-on-surface">{p.productName}</span>,
    },
    {
      key: 'category',
      header: 'Category',
      render: (p) => (
        <span className="text-xs text-light-on-surface-variant">
          {categoryMap.get(p.categoryId) ?? 'Uncategorized'}
        </span>
      ),
    },
    {
      key: 'price',
      header: 'Selling Price',
      align: 'right',
      render: (p) => (
        <span className="tabular-nums font-medium">
          {formatCurrency(p.price, settings.currencySymbol)}
        </span>
      ),
    },
    {
      key: 'cost',
      header: 'Cost Price',
      align: 'right',
      render: (p) => (
        <span className="tabular-nums text-light-on-surface-variant">
          {formatCurrency(p.costPrice, settings.currencySymbol)}
        </span>
      ),
    },
    {
      key: 'stock',
      header: 'Stock Qty',
      align: 'right',
      render: (p) => (
        <span className="tabular-nums font-semibold">
          {p.stockQty} <span className="text-xs font-normal text-light-outline">/ min {p.minStockLevel}</span>
        </span>
      ),
    },
    {
      key: 'expiry',
      header: 'Expiry Date',
      render: (p) => (
        <span className="text-xs tabular-nums text-light-on-surface-variant">
          {formatDate(p.expiryDate)}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (p) => (
        <StatusBadge label={getProductStockStatus(p, settings.nearExpiryDays)} />
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      render: (p) => (
        <div className="inline-flex items-center justify-end gap-1">
          <button
            type="button"
            onClick={() => setViewingProduct(p)}
            aria-label={`View ${p.productName}`}
            className="p-1.5 rounded text-light-on-surface-variant hover:bg-light-surface-container"
          >
            <Eye className="w-4 h-4" aria-hidden="true" />
          </button>
          {isAdmin && (
            <>
              <button
                type="button"
                onClick={() => {
                  setEditingProduct(p);
                  setModalOpen(true);
                }}
                aria-label={`Edit ${p.productName}`}
                className="p-1.5 rounded text-brand-blue hover:bg-blue-50"
              >
                <Pencil className="w-4 h-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => setDeletingProduct(p)}
                aria-label={`Delete ${p.productName}`}
                className="p-1.5 rounded text-danger hover:bg-red-50"
              >
                <Trash2 className="w-4 h-4" aria-hidden="true" />
              </button>
            </>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-light-on-surface">Product Management</h1>
          <p className="text-sm text-light-on-surface-variant">
            Manage store catalog items, pricing, reorder thresholds, and expiry dates.
          </p>
        </div>
        {isAdmin && (
          <Button
            onClick={() => {
              setEditingProduct(null);
              setModalOpen(true);
            }}
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>Add Product</span>
          </Button>
        )}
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

      {/* Search, Category Filter & Sort Toolbar */}
      <div className="bg-white border border-light-outline-variant rounded-md p-4 shadow-sm flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
        <div className="relative flex-1 max-w-md">
          <Search
            className="w-4 h-4 text-light-outline absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by product name, SKU, or category..."
            aria-label="Search products"
            className="w-full pl-9 pr-3 py-2 rounded border border-light-outline-variant text-sm focus:border-brand-blue focus:ring-1 focus:ring-brand-blue focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <select
            aria-label="Filter by category"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="rounded border border-light-outline-variant text-sm py-2 px-3 bg-white focus:border-brand-blue focus:ring-1 focus:ring-brand-blue"
          >
            <option value="all">All Categories</option>
            {categories.map((c) => (
              <option key={c.categoryId} value={c.categoryId}>
                {c.categoryName}
              </option>
            ))}
          </select>

          <select
            aria-label="Sort products by"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortField)}
            className="rounded border border-light-outline-variant text-sm py-2 px-3 bg-white focus:border-brand-blue focus:ring-1 focus:ring-brand-blue"
          >
            <option value="name">Sort: Name</option>
            <option value="price">Sort: Price</option>
            <option value="stock">Sort: Stock Qty</option>
          </select>

          <Button
            variant="secondary"
            size="sm"
            onClick={() => setSortAsc((prev) => !prev)}
            aria-label="Toggle sort order"
          >
            <ArrowUpDown className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{sortAsc ? 'Asc' : 'Desc'}</span>
          </Button>
        </div>
      </div>

      <DataTable
        ariaLabel="Products catalog table"
        columns={columns}
        rows={filteredProducts}
        rowKey={(p) => p.productId}
        minWidthClass="min-w-[1040px]"
      />

      <ProductFormModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        categories={categories}
        initialProduct={editingProduct}
        onSave={async (vals) => {
          const res = editingProduct
            ? await updateProduct(editingProduct.productId, vals)
            : await addProduct(vals);
          if (res.ok) {
            setFeedback({
              type: 'success',
              text: editingProduct
                ? `Updated "${vals.productName}".`
                : `Added "${vals.productName}" to catalog.`,
            });
          }
          return res;
        }}
      />

      <Modal
        open={Boolean(viewingProduct)}
        onClose={() => setViewingProduct(null)}
        title="Product Details"
        size="md"
      >
        {viewingProduct && (
          <dl className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <dt className="text-xs text-light-outline">Product Name</dt>
              <dd className="font-semibold mt-0.5">{viewingProduct.productName}</dd>
            </div>
            <div>
              <dt className="text-xs text-light-outline">SKU</dt>
              <dd className="font-mono mt-0.5">{viewingProduct.sku}</dd>
            </div>
            <div>
              <dt className="text-xs text-light-outline">Category</dt>
              <dd className="mt-0.5">
                {categoryMap.get(viewingProduct.categoryId) ?? 'Uncategorized'}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-light-outline">Status</dt>
              <dd className="mt-0.5">
                <StatusBadge
                  label={getProductStockStatus(viewingProduct, settings.nearExpiryDays)}
                />
              </dd>
            </div>
            <div>
              <dt className="text-xs text-light-outline">Selling Price</dt>
              <dd className="font-semibold tabular-nums mt-0.5">
                {formatCurrency(viewingProduct.price, settings.currencySymbol)}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-light-outline">Cost Price</dt>
              <dd className="tabular-nums mt-0.5">
                {formatCurrency(viewingProduct.costPrice, settings.currencySymbol)}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-light-outline">Stock / Min / Reorder</dt>
              <dd className="tabular-nums mt-0.5">
                {viewingProduct.stockQty} / {viewingProduct.minStockLevel} /{' '}
                {viewingProduct.reorderQty}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-light-outline">Expiry Date</dt>
              <dd className="tabular-nums mt-0.5">{formatDate(viewingProduct.expiryDate)}</dd>
            </div>
          </dl>
        )}
      </Modal>

      <ConfirmDialog
        open={Boolean(deletingProduct)}
        onClose={() => setDeletingProduct(null)}
        onConfirm={() => deletingProduct && handleDelete(deletingProduct)}
        title="Delete Product"
        confirmLabel="Delete Product"
        message={`Are you sure you want to delete "${deletingProduct?.productName}"? Products referenced in existing sales or purchases cannot be deleted.`}
      />
    </div>
  );
}

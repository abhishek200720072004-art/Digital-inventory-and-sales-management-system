import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Download, History, Search } from 'lucide-react';
import { Button } from '../components/common/Button';
import { DataTable, TableColumn } from '../components/common/DataTable';
import { KpiCard } from '../components/common/KpiCard';
import { Modal } from '../components/common/Modal';
import { StatusBadge } from '../components/common/StatusBadge';
import { useAppState } from '../context/AppStateContext';
import { Product, ProductBatch, StockMovement, StockStatus } from '../types';
import {
  formatCurrency,
  formatCurrencyCompact,
  formatDate,
  formatDateTime,
} from '../utils/formatters';
import { getProductStockStatus, isExpiredDate, isNearExpiryDate } from '../utils/stockStatus';

const STATUS_FILTERS: ('all' | StockStatus)[] = [
  'all',
  'In Stock',
  'Low Stock',
  'Out of Stock',
  'Near Expiry',
  'Expired',
];

export function InventoryPage() {
  const [searchParams] = useSearchParams();
  const { products, categories, stockMovements, batches, settings } = useAppState();
  const [search, setSearch] = useState(searchParams.get('q') ?? '');
  const [statusFilter, setStatusFilter] = useState<'all' | StockStatus>('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [historyOpen, setHistoryOpen] = useState(false);
  const [historyTab, setHistoryTab] = useState<'movements' | 'batches'>('movements');

  useEffect(() => {
    const qParam = searchParams.get('q');
    if (qParam !== null) setSearch(qParam);
  }, [searchParams]);

  const categoryMap = useMemo(
    () => new Map(categories.map((c) => [c.categoryId, c.categoryName])),
    [categories],
  );

  const enriched = useMemo(
    () =>
      products.map((p) => ({
        ...p,
        categoryName: categoryMap.get(p.categoryId) ?? 'Uncategorized',
        status: getProductStockStatus(p, settings.nearExpiryDays),
      })),
    [products, categoryMap, settings.nearExpiryDays],
  );

  const kpis = useMemo(() => {
    const totalStockValue = products.reduce((sum, p) => sum + p.stockQty * p.price, 0);
    const totalUnits = products.reduce((sum, p) => sum + p.stockQty, 0);
    const belowMin = products.filter((p) => p.stockQty <= p.minStockLevel).length;
    const expiringOrExpiredBatches = batches.filter(
      (b) =>
        b.remainingQty > 0 &&
        (isExpiredDate(b.expiryDate) ||
          isNearExpiryDate(b.expiryDate, settings.nearExpiryDays)),
    ).length;

    return { totalStockValue, totalUnits, belowMin, expiringOrExpiredBatches };
  }, [products, batches, settings.nearExpiryDays]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return enriched.filter((row) => {
      if (categoryFilter !== 'all' && row.categoryId !== categoryFilter) return false;
      if (statusFilter !== 'all' && row.status !== statusFilter) return false;
      if (!q) return true;
      return (
        row.productName.toLowerCase().includes(q) ||
        row.sku.toLowerCase().includes(q) ||
        row.categoryName.toLowerCase().includes(q)
      );
    });
  }, [enriched, search, categoryFilter, statusFilter]);

  const exportCsv = () => {
    const escapeCsv = (value: string | number | null | undefined) => {
      const text = value == null ? '' : String(value);
      return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
    };
    const headers = [
      'SKU',
      'Product Name',
      'Category',
      'Quantity',
      'Price',
      'Min Stock',
      'Reorder Qty',
      'Expiry Date',
      'Status',
    ];
    const lines = filtered.map((r) =>
      [
        r.sku,
        r.productName,
        r.categoryName,
        r.stockQty,
        r.price,
        r.minStockLevel,
        r.reorderQty,
        r.expiryDate ?? '',
        r.status,
      ]
        .map(escapeCsv)
        .join(','),
    );
    const csv = [headers.join(','), ...lines].join('\r\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `stockflow-inventory-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 0);
  };

  type InventoryRow = Product & { categoryName: string; status: StockStatus };

  const columns: TableColumn<InventoryRow>[] = [
    {
      key: 'name',
      header: 'Product Name',
      render: (r) => (
        <div>
          <p className="font-medium text-light-on-surface">{r.productName}</p>
          <p className="text-xs font-mono text-light-outline">{r.sku}</p>
        </div>
      ),
    },
    {
      key: 'category',
      header: 'Category',
      render: (r) => <span className="text-sm text-light-on-surface-variant">{r.categoryName}</span>,
    },
    {
      key: 'qty',
      header: 'Quantity',
      align: 'right',
      render: (r) => <span className="font-semibold tabular-nums">{r.stockQty}</span>,
    },
    {
      key: 'price',
      header: `Price (${settings.currencySymbol})`,
      align: 'right',
      render: (r) => (
        <span className="tabular-nums">{formatCurrency(r.price, settings.currencySymbol)}</span>
      ),
    },
    {
      key: 'min',
      header: 'Min Stock',
      align: 'right',
      render: (r) => (
        <span className="tabular-nums text-light-on-surface-variant">{r.minStockLevel}</span>
      ),
    },
    {
      key: 'reorder',
      header: 'Reorder Qty',
      align: 'right',
      render: (r) => (
        <span className="tabular-nums text-light-on-surface-variant">{r.reorderQty}</span>
      ),
    },
    {
      key: 'expiry',
      header: 'Expiry Date',
      minWidthClass: 'min-w-32',
      render: (r) => {
        const urgent = r.status === 'Expired' || r.status === 'Near Expiry';
        return (
          <span
            className={`text-sm tabular-nums ${
              urgent ? 'text-danger font-medium' : 'text-light-on-surface-variant'
            }`}
          >
            {formatDate(r.expiryDate)}
          </span>
        );
      },
    },
    {
      key: 'status',
      header: 'Status',
      minWidthClass: 'min-w-32',
      render: (r) => <StatusBadge label={r.status} />,
    },
  ];

  const movementColumns: TableColumn<StockMovement>[] = [
    {
      key: 'date',
      header: 'Date',
      render: (m) => <span className="text-xs tabular-nums">{formatDateTime(m.date)}</span>,
    },
    {
      key: 'product',
      header: 'Product',
      render: (m) => <span className="font-medium">{m.productName}</span>,
    },
    {
      key: 'type',
      header: 'Type',
      render: (m) => (
        <StatusBadge label={m.type} tone={m.type === 'Purchase' ? 'success' : 'info'} />
      ),
    },
    {
      key: 'ref',
      header: 'Reference',
      render: (m) => <span className="font-mono text-xs">{m.reference}</span>,
    },
    {
      key: 'change',
      header: 'Qty Change',
      align: 'right',
      render: (m) => (
        <span
          className={`font-semibold tabular-nums ${
            m.quantityChange >= 0 ? 'text-success' : 'text-danger'
          }`}
        >
          {m.quantityChange >= 0 ? `+${m.quantityChange}` : m.quantityChange}
        </span>
      ),
    },
  ];

  const productNameMap = useMemo(
    () => new Map(products.map((p) => [p.productId, p.productName])),
    [products],
  );

  const batchColumns: TableColumn<ProductBatch>[] = [
    {
      key: 'product',
      header: 'Product',
      render: (b) => (
        <span className="font-medium">{productNameMap.get(b.productId) ?? b.productId}</span>
      ),
    },
    {
      key: 'remaining',
      header: 'Remaining / Initial',
      align: 'right',
      render: (b) => (
        <span className="tabular-nums font-semibold">
          {b.remainingQty} / {b.initialQty}
        </span>
      ),
    },
    {
      key: 'cost',
      header: 'Batch Cost',
      align: 'right',
      render: (b) => (
        <span className="tabular-nums">
          {formatCurrency(b.costPrice, settings.currencySymbol)}
        </span>
      ),
    },
    {
      key: 'expiry',
      header: 'Batch Expiry Date',
      render: (b) => <span className="tabular-nums text-sm">{formatDate(b.expiryDate)}</span>,
    },
  ];

  return (
    <div className="flex flex-col gap-6">
      {/* Stitch code.html Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="text-2xl font-bold text-light-on-surface">Inventory Stock Ledger</h1>
          <p className="text-sm text-light-on-surface-variant">
            Live stock quantities, minimum thresholds, unit pricing, and batch expiry dates.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Button variant="secondary" onClick={exportCsv}>
            <Download className="w-4 h-4" aria-hidden="true" />
            <span>Export Stock CSV</span>
          </Button>
          <Button onClick={() => setHistoryOpen(true)}>
            <History className="w-4 h-4" aria-hidden="true" />
            <span>Stock History</span>
          </Button>
        </div>
      </div>

      {/* Stitch 4 Summary KPI Cards */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 items-stretch">
        <KpiCard
          title="Total Stock Value"
          value={formatCurrencyCompact(kpis.totalStockValue, settings.currencySymbol)}
        />
        <KpiCard
          title="Total Units in Hand"
          value={kpis.totalUnits.toLocaleString('en-IN')}
        />
        <KpiCard
          title="Below Minimum Stock"
          value={`${kpis.belowMin} Items`}
          tone="warning"
        />
        <KpiCard
          title="Near / Expired Batches"
          value={`${kpis.expiringOrExpiredBatches} Batches`}
          tone="danger"
        />
      </section>

      {/* Filters */}
      <div className="bg-white border border-light-outline-variant rounded-md p-4 shadow-sm flex flex-col lg:flex-row gap-3 justify-between">
        <div className="relative flex-1 max-w-md">
          <Search
            className="w-4 h-4 text-light-outline absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search inventory by product, SKU, or category..."
            aria-label="Search inventory"
            className="w-full pl-9 pr-3 py-2 rounded border border-light-outline-variant text-sm focus:border-brand-blue focus:ring-1 focus:ring-brand-blue focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <select
            aria-label="Filter by stock status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'all' | StockStatus)}
            className="rounded border border-light-outline-variant text-sm py-2 px-3 bg-white focus:border-brand-blue focus:ring-1 focus:ring-brand-blue"
          >
            {STATUS_FILTERS.map((st) => (
              <option key={st} value={st}>
                {st === 'all' ? 'All Stock Statuses' : st}
              </option>
            ))}
          </select>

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
        </div>
      </div>

      {/* Stitch Inventory Table */}
      <DataTable
        ariaLabel="Inventory stock ledger table"
        columns={columns}
        rows={filtered}
        rowKey={(r) => r.productId}
        minWidthClass="min-w-[1040px]"
      />

      <Modal
        open={historyOpen}
        onClose={() => setHistoryOpen(false)}
        title="Stock Movement & Batch Expiry History"
        size="xl"
      >
        <div className="flex flex-col gap-4">
          <div className="inline-flex rounded border border-light-outline-variant bg-light-background p-0.5 self-start">
            <button
              type="button"
              onClick={() => setHistoryTab('movements')}
              className={`px-3 py-1 rounded-sm text-xs font-semibold transition-colors ${
                historyTab === 'movements'
                  ? 'bg-brand-blue text-white'
                  : 'text-light-on-surface-variant hover:text-light-on-surface'
              }`}
            >
              Stock Movements ({stockMovements.length})
            </button>
            <button
              type="button"
              onClick={() => setHistoryTab('batches')}
              className={`px-3 py-1 rounded-sm text-xs font-semibold transition-colors ${
                historyTab === 'batches'
                  ? 'bg-brand-blue text-white'
                  : 'text-light-on-surface-variant hover:text-light-on-surface'
              }`}
            >
              Active Batches ({batches.length})
            </button>
          </div>

          {historyTab === 'movements' ? (
            <DataTable
              ariaLabel="Stock movement history"
              columns={movementColumns}
              rows={stockMovements}
              rowKey={(m) => m.id}
              minWidthClass="min-w-[600px]"
            />
          ) : (
            <DataTable
              ariaLabel="Active product batches"
              columns={batchColumns}
              rows={batches}
              rowKey={(b) => b.batchId}
              minWidthClass="min-w-[540px]"
              emptyTitle="No active batch records"
              emptyDescription="Batch expiry lots appear here after purchases are recorded."
            />
          )}
        </div>
      </Modal>
    </div>
  );
}

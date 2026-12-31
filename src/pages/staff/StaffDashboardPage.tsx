import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, Package, Plus, Receipt, Search, Warehouse } from 'lucide-react';
import { DataTable, TableColumn } from '../../components/common/DataTable';
import { KpiCard } from '../../components/common/KpiCard';
import { StatusBadge } from '../../components/common/StatusBadge';
import { useAppState } from '../../context/AppStateContext';
import { Sale } from '../../types';
import { formatCurrency, formatDateTime } from '../../utils/formatters';

export function StaffDashboardPage() {
  const { currentUser, products, sales, alerts, settings } = useAppState();

  const staffSales = useMemo(() => {
    if (!currentUser) return [];
    return sales.filter((s) => s.userId === currentUser.userId);
  }, [sales, currentUser]);

  const todayKey = new Date().toISOString().slice(0, 10);
  const todaysBills = staffSales.filter((s) => s.saleDate.slice(0, 10) === todayKey);

  const columns: TableColumn<Sale>[] = [
    {
      key: 'bill',
      header: 'Invoice #',
      render: (s) => <span className="font-mono text-xs font-semibold">{s.billNumber}</span>,
    },
    {
      key: 'date',
      header: 'Date & Time',
      render: (s) => (
        <span className="text-xs text-light-on-surface-variant tabular-nums">
          {formatDateTime(s.saleDate)}
        </span>
      ),
    },
    {
      key: 'customer',
      header: 'Customer',
      render: (s) => <span>{s.customerName || 'Walk-in Customer'}</span>,
    },
    {
      key: 'items',
      header: 'Items',
      align: 'right',
      render: (s) => (
        <span className="tabular-nums">
          {s.items.reduce((sum, i) => sum + i.quantity, 0)}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Payment',
      render: (s) => (
        <StatusBadge
          label={s.paymentStatus}
          tone={s.paymentStatus === 'Paid' ? 'success' : 'warning'}
        />
      ),
    },
    {
      key: 'total',
      header: 'Total',
      align: 'right',
      render: (s) => (
        <span className="font-semibold tabular-nums">
          {formatCurrency(s.totalAmount, settings.currencySymbol)}
        </span>
      ),
    },
  ];

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-light-on-surface">
            Welcome, {currentUser?.name ?? 'Staff'}
          </h1>
          <p className="text-sm text-light-on-surface-variant">
            Staff counter workspace for billing, stock lookup, and recent receipts.
          </p>
        </div>
        <Link
          to="/sales-billing"
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded bg-brand-blue text-white text-sm font-medium hover:bg-brand-blue-hover shadow-sm"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          <span>Start New Sale</span>
        </Link>
      </div>

      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <KpiCard
          title="My Bills Today"
          value={todaysBills.length}
          subtitle="Completed invoices today"
          tone="blue"
          icon={<Receipt className="w-4 h-4" aria-hidden="true" />}
        />
        <KpiCard
          title="Available Catalog SKUs"
          value={products.filter((p) => p.stockQty > 0).length}
          subtitle={`Out of ${products.length} total items`}
          tone="success"
          icon={<Package className="w-4 h-4" aria-hidden="true" />}
        />
        <KpiCard
          title="Stock Alerts"
          value={alerts.length}
          subtitle="Low, out-of-stock, or expiring"
          tone="warning"
          icon={<AlertTriangle className="w-4 h-4" aria-hidden="true" />}
        />
        <KpiCard
          title="My Recent Bills"
          value={staffSales.length}
          subtitle="Total permitted transactions"
          icon={<Warehouse className="w-4 h-4" aria-hidden="true" />}
        />
      </section>

      <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Link
          to="/sales-billing"
          className="bg-white border border-light-outline-variant rounded-md p-5 shadow-sm hover:border-brand-blue transition-colors flex items-center gap-4"
        >
          <div className="w-10 h-10 rounded bg-blue-50 text-brand-blue flex items-center justify-center shrink-0">
            <Receipt className="w-5 h-5" aria-hidden="true" />
          </div>
          <div>
            <h2 className="text-sm font-semibold text-light-on-surface">Point of Sale (POS)</h2>
            <p className="text-xs text-light-on-surface-variant">Create bills and print customer invoices</p>
          </div>
        </Link>
        <Link
          to="/products"
          className="bg-white border border-light-outline-variant rounded-md p-5 shadow-sm hover:border-brand-blue transition-colors flex items-center gap-4"
        >
          <div className="w-10 h-10 rounded bg-slate-100 text-light-on-surface flex items-center justify-center shrink-0">
            <Search className="w-5 h-5" aria-hidden="true" />
          </div>
          <div>
            <h2 className="text-sm font-semibold text-light-on-surface">Search Products</h2>
            <p className="text-xs text-light-on-surface-variant">Check unit pricing and categories</p>
          </div>
        </Link>
        <Link
          to="/inventory"
          className="bg-white border border-light-outline-variant rounded-md p-5 shadow-sm hover:border-brand-blue transition-colors flex items-center gap-4"
        >
          <div className="w-10 h-10 rounded bg-amber-50 text-warning-text flex items-center justify-center shrink-0">
            <Warehouse className="w-5 h-5" aria-hidden="true" />
          </div>
          <div>
            <h2 className="text-sm font-semibold text-light-on-surface">View Stock Levels</h2>
            <p className="text-xs text-light-on-surface-variant">Verify available quantity before billing</p>
          </div>
        </Link>
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-base font-semibold text-light-on-surface">My Recent Transactions</h2>
        <DataTable
          ariaLabel="Staff transaction history"
          columns={columns}
          rows={staffSales}
          rowKey={(s) => s.saleId}
          minWidthClass="min-w-[640px]"
          emptyTitle="No sales recorded yet"
          emptyDescription="Completed bills from the POS screen will appear here."
        />
      </section>
    </div>
  );
}

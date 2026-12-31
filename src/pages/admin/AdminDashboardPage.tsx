import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  Clock,
  IndianRupee,
  Package,
  PackageX,
  ShoppingBag,
} from 'lucide-react';
import { SalesTrendChart } from '../../components/charts/SalesTrendChart';
import { DataTable, TableColumn } from '../../components/common/DataTable';
import { KpiCard } from '../../components/common/KpiCard';
import { StatusBadge } from '../../components/common/StatusBadge';
import { useAppState } from '../../context/AppStateContext';
import { Sale } from '../../types';
import { buildSalesSeries } from '../../utils/analytics';
import {
  formatCurrency,
  formatCurrencyCompact,
  formatDateTime,
} from '../../utils/formatters';
import { isExpiredDate, isNearExpiryDate } from '../../utils/stockStatus';

type PeriodTab = 'daily' | 'weekly' | 'monthly';

export function AdminDashboardPage() {
  const { products, categories, sales, alerts, settings } = useAppState();
  const [period, setPeriod] = useState<PeriodTab>('daily');

  const todayKey = new Date().toISOString().slice(0, 10);

  const kpis = useMemo(() => {
    const todaysSales = sales.filter((s) => s.saleDate.slice(0, 10) === todayKey);
    const todayRevenue = todaysSales.reduce((sum, s) => sum + s.totalAmount, 0);
    const totalRevenue = sales.reduce((sum, s) => sum + s.totalAmount, 0);
    const totalStockUnits = products.reduce((sum, p) => sum + Math.max(0, p.stockQty), 0);
    const lowStockCount = products.filter(
      (p) => p.stockQty > 0 && p.stockQty <= p.minStockLevel,
    ).length;
    const outOfStockCount = products.filter((p) => p.stockQty <= 0).length;
    const expiredCount = products.filter(
      (p) => p.stockQty > 0 && isExpiredDate(p.expiryDate),
    ).length;
    const nearExpiryCount = products.filter(
      (p) =>
        p.stockQty > 0 &&
        !isExpiredDate(p.expiryDate) &&
        isNearExpiryDate(p.expiryDate, settings.nearExpiryDays),
    ).length;

    return {
      totalProducts: products.length,
      totalCategories: categories.length,
      totalStockUnits,
      todaySalesCount: todaysSales.length,
      todayRevenue,
      totalRevenue,
      lowStockCount,
      outOfStockCount,
      nearExpiryCount,
      expiredCount,
      expiringCount: expiredCount + nearExpiryCount,
    };
  }, [products, categories.length, sales, settings.nearExpiryDays, todayKey]);

  const chartData = useMemo(
    () => buildSalesSeries(sales, period),
    [period, sales],
  );

  const topSelling = useMemo(() => {
    const map = new Map<string, { name: string; units: number; amount: number }>();
    for (const s of sales) {
      for (const item of s.items) {
        const cur = map.get(item.productId) ?? {
          name: item.productName,
          units: 0,
          amount: 0,
        };
        cur.units += item.quantity;
        cur.amount += item.quantity * item.unitPrice;
        map.set(item.productId, cur);
      }
    }
    return Array.from(map.values())
      .sort((a, b) => b.amount - a.amount)
      .slice(0, 5);
  }, [sales]);

  const txColumns: TableColumn<Sale>[] = [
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
      key: 'staff',
      header: 'Staff',
      render: (s) => <span className="text-light-on-surface-variant">{s.staffName}</span>,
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
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-light-on-surface">Admin Dashboard</h1>
          <p className="text-sm text-light-on-surface-variant">
            Real-time overview of sales, inventory health, and stock alerts.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Link
            to="/reports"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-brand-blue hover:underline"
          >
            <span>Full Analytics</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </Link>
        </div>
      </div>

      {/* 6 PRD Summary Cards */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        <KpiCard
          title="Total Products"
          value={kpis.totalProducts}
          subtitle={`${kpis.totalCategories} categories · ${kpis.totalStockUnits} in stock`}
          icon={<Package className="w-4 h-4" aria-hidden="true" />}
        />
        <KpiCard
          title="Today's Sales"
          value={formatCurrencyCompact(kpis.todayRevenue, settings.currencySymbol)}
          subtitle={`${kpis.todaySalesCount} invoices today`}
          tone="blue"
          icon={<ShoppingBag className="w-4 h-4" aria-hidden="true" />}
        />
        <KpiCard
          title="Total Revenue"
          value={formatCurrencyCompact(kpis.totalRevenue, settings.currencySymbol)}
          subtitle={`${sales.length} recorded sales`}
          tone="success"
          icon={<IndianRupee className="w-4 h-4" aria-hidden="true" />}
        />
        <KpiCard
          title="Low Stock Products"
          value={kpis.lowStockCount}
          subtitle="At or below min level"
          tone="warning"
          icon={<AlertTriangle className="w-4 h-4" aria-hidden="true" />}
        />
        <KpiCard
          title="Out-of-Stock"
          value={kpis.outOfStockCount}
          subtitle="Requires urgent restock"
          tone="danger"
          icon={<PackageX className="w-4 h-4" aria-hidden="true" />}
        />
        <KpiCard
          title="Expiring Products"
          value={kpis.expiringCount}
          subtitle={`${kpis.nearExpiryCount} near expiry (${settings.nearExpiryDays}d) · ${kpis.expiredCount} expired`}
          tone="danger"
          icon={<Clock className="w-4 h-4" aria-hidden="true" />}
        />
      </section>

      {/* Sales Analytics + Stock Alerts */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white border border-light-outline-variant rounded-md p-5 shadow-sm flex flex-col gap-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-light-on-surface">Sales Analytics</h2>
              <p className="text-xs text-light-on-surface-variant">
                Revenue trend across daily, weekly, and monthly views
              </p>
            </div>
            <div className="inline-flex rounded border border-light-outline-variant bg-light-background p-0.5 self-start">
              {(['daily', 'weekly', 'monthly'] as PeriodTab[]).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setPeriod(tab)}
                  className={`px-3 py-1 rounded-sm text-xs font-medium capitalize transition-colors ${
                    period === tab
                      ? 'bg-brand-blue text-white'
                      : 'text-light-on-surface-variant hover:text-light-on-surface'
                  }`}
                >
                  {tab}
                </button>
              ))}
            </div>
          </div>
          <SalesTrendChart data={chartData} currencySymbol={settings.currencySymbol} />
        </div>

        <div className="bg-white border border-light-outline-variant rounded-md p-5 shadow-sm flex flex-col justify-between gap-4">
          <div>
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-base font-semibold text-light-on-surface">Stock Alerts</h2>
              <Link to="/alerts" className="text-xs font-medium text-brand-blue hover:underline">
                View all ({alerts.length})
              </Link>
            </div>
            <div className="flex flex-col gap-2.5 max-h-64 overflow-y-auto pr-1">
              {alerts.length === 0 ? (
                <p className="text-sm text-light-on-surface-variant py-6 text-center">
                  No active low-stock or expiry alerts.
                </p>
              ) : (
                alerts.slice(0, 6).map((alert) => (
                  <div
                    key={alert.id}
                    className="p-3 rounded border border-light-outline-variant bg-light-background flex items-start justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-light-on-surface truncate">
                        {alert.productName}
                      </p>
                      <p className="text-xs text-light-on-surface-variant mt-0.5">
                        Qty: <span className="font-semibold tabular-nums">{alert.currentQty}</span>
                        {alert.expiryDate ? ` · Exp: ${alert.expiryDate}` : ''}
                      </p>
                    </div>
                    <StatusBadge label={alert.type} />
                  </div>
                ))
              )}
            </div>
          </div>
          <Link
            to="/purchases"
            className="text-xs font-medium text-center py-2 rounded border border-light-outline-variant hover:bg-light-surface-container transition-colors"
          >
            Go to Purchase Entry
          </Link>
        </div>
      </section>

      {/* Recent Transactions + Top Selling Products */}
      <section className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <div className="xl:col-span-2 flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-light-on-surface">Recent Transactions</h2>
            <Link
              to="/sales-billing"
              className="text-xs font-medium text-brand-blue hover:underline"
            >
              Open POS &amp; Invoices
            </Link>
          </div>
          <DataTable
            ariaLabel="Recent sales transactions"
            columns={txColumns}
            rows={sales.slice(0, 6)}
            rowKey={(s) => s.saleId}
            minWidthClass="min-w-[680px]"
          />
        </div>

        <div className="bg-white border border-light-outline-variant rounded-md p-5 shadow-sm flex flex-col gap-3">
          <h2 className="text-base font-semibold text-light-on-surface">Top Selling Products</h2>
          <div className="divide-y divide-light-outline-variant">
            {topSelling.length === 0 ? (
              <p className="text-sm text-light-on-surface-variant py-6 text-center">
                No sales recorded yet.
              </p>
            ) : (
              topSelling.map((item, idx) => (
                <div key={item.name} className="py-3 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="w-6 h-6 rounded-full bg-light-surface-container text-xs font-semibold flex items-center justify-center shrink-0 tabular-nums">
                      {idx + 1}
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-light-on-surface truncate">
                        {item.name}
                      </p>
                      <p className="text-xs text-light-on-surface-variant tabular-nums">
                        {item.units} units sold
                      </p>
                    </div>
                  </div>
                  <span className="text-sm font-semibold text-light-on-surface tabular-nums shrink-0">
                    {formatCurrency(item.amount, settings.currencySymbol)}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </section>
    </div>
  );
}

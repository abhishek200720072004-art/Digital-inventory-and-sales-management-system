import { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { SalesTrendChart } from '../components/charts/SalesTrendChart';
import { Button } from '../components/common/Button';
import { DataTable, TableColumn } from '../components/common/DataTable';
import { KpiCard } from '../components/common/KpiCard';
import { StatusBadge } from '../components/common/StatusBadge';
import { useAppState } from '../context/AppStateContext';
import { Product } from '../types';
import { buildSalesSeries } from '../utils/analytics';
import { formatCurrency, formatCurrencyCompact, formatDate } from '../utils/formatters';
import { getProductStockStatus, isExpiredDate, isNearExpiryDate } from '../utils/stockStatus';

type ReportTab = 'sales' | 'inventory' | 'performance' | 'expiry' | 'profit';

export function ReportsPage() {
  const { products, categories, sales, purchases, settings } = useAppState();
  const [tab, setTab] = useState<ReportTab>('sales');
  const [salesPeriod, setSalesPeriod] = useState<'daily' | 'weekly' | 'monthly'>('daily');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');

  const categoryMap = useMemo(
    () => new Map(categories.map((c) => [c.categoryId, c.categoryName])),
    [categories],
  );

  const filteredSales = useMemo(() => {
    return sales.filter((s) => {
      const dateStr = s.saleDate.slice(0, 10);
      if (fromDate && dateStr < fromDate) return false;
      if (toDate && dateStr > toDate) return false;
      return true;
    });
  }, [sales, fromDate, toDate]);

  const salesSummary = useMemo(() => {
    const totalRevenue = filteredSales.reduce((sum, s) => sum + s.totalAmount, 0);
    const totalCost = filteredSales.reduce(
      (sum, s) =>
        sum +
        s.items.reduce((isum, item) => isum + item.quantity * item.costPriceSnapshot, 0),
      0,
    );
    const totalPurchases = purchases
      .filter((p) => {
        const d = p.purchaseDate.slice(0, 10);
        if (fromDate && d < fromDate) return false;
        if (toDate && d > toDate) return false;
        return true;
      })
      .reduce((sum, p) => sum + p.totalCost, 0);
    const netSales = filteredSales.reduce(
      (sum, s) => sum + Math.max(0, s.subtotal - s.discount),
      0,
    );
    const grossProfit = netSales - totalCost;
    return {
      totalRevenue,
      netSales,
      totalCost,
      totalPurchases,
      grossProfit,
      txCount: filteredSales.length,
    };
  }, [filteredSales, purchases, fromDate, toDate]);

  const salesChartData = useMemo(
    () => buildSalesSeries(filteredSales, salesPeriod),
    [filteredSales, salesPeriod],
  );

  const productPerf = useMemo(() => {
    const statsMap = new Map<
      string,
      { productId: string; name: string; categoryName: string; unitsSold: number; revenue: number; cost: number }
    >();

    for (const p of products) {
      statsMap.set(p.productId, {
        productId: p.productId,
        name: p.productName,
        categoryName: categoryMap.get(p.categoryId) ?? 'Uncategorized',
        unitsSold: 0,
        revenue: 0,
        cost: 0,
      });
    }

    for (const s of filteredSales) {
      const grossTotal = s.items.reduce((sum, item) => sum + item.quantity * item.unitPrice, 0);
      const netSale = Math.max(0, s.subtotal - s.discount);
      const netRatio = grossTotal > 0 ? netSale / grossTotal : 0;
      for (const item of s.items) {
        const entry = statsMap.get(item.productId);
        if (!entry) continue;
        entry.unitsSold += item.quantity;
        entry.revenue += item.quantity * item.unitPrice * netRatio;
        entry.cost += item.quantity * item.costPriceSnapshot;
      }
    }

    const list = Array.from(statsMap.values());
    return {
      bestSelling: [...list].sort((a, b) => b.unitsSold - a.unitsSold),
      slowMoving: [...list].sort((a, b) => a.unitsSold - b.unitsSold),
    };
  }, [products, filteredSales, categoryMap]);

  const inventorySummary = useMemo(() => {
    const retailVal = products.reduce((sum, p) => sum + p.stockQty * p.price, 0);
    const costVal = products.reduce((sum, p) => sum + p.stockQty * p.costPrice, 0);
    const lowStock = products.filter((p) => p.stockQty > 0 && p.stockQty <= p.minStockLevel);
    const outOfStock = products.filter((p) => p.stockQty <= 0);
    return { retailVal, costVal, lowStock, outOfStock };
  }, [products]);

  const expiryList = useMemo(
    () =>
      products.filter(
        (p) =>
          p.stockQty > 0 &&
          (isExpiredDate(p.expiryDate) ||
            isNearExpiryDate(p.expiryDate, settings.nearExpiryDays)),
      ),
    [products, settings.nearExpiryDays],
  );

  type PerfRow = (typeof productPerf.bestSelling)[number];

  const perfColumns: TableColumn<PerfRow>[] = [
    {
      key: 'name',
      header: 'Product Name',
      render: (r) => <span className="font-medium">{r.name}</span>,
    },
    {
      key: 'category',
      header: 'Category',
      render: (r) => <span className="text-xs text-light-on-surface-variant">{r.categoryName}</span>,
    },
    {
      key: 'units',
      header: 'Units Sold',
      align: 'right',
      render: (r) => <span className="font-semibold tabular-nums">{r.unitsSold}</span>,
    },
    {
      key: 'movement',
      header: 'Movement Tier',
      render: (r) => (
        <StatusBadge
          label={r.unitsSold >= 5 ? 'Fast Moving' : r.unitsSold > 0 ? 'Moderate' : 'Slow Moving'}
          tone={r.unitsSold >= 5 ? 'success' : r.unitsSold > 0 ? 'info' : 'warning'}
        />
      ),
    },
    {
      key: 'revenue',
      header: 'Sales Revenue',
      align: 'right',
      render: (r) => (
        <span className="tabular-nums font-medium">
          {formatCurrency(r.revenue, settings.currencySymbol)}
        </span>
      ),
    },
  ];

  const profitColumns: TableColumn<PerfRow>[] = [
    {
      key: 'name',
      header: 'Product Name',
      render: (r) => <span className="font-medium">{r.name}</span>,
    },
    {
      key: 'sales',
      header: 'Net Sales Amount',
      align: 'right',
      render: (r) => (
        <span className="tabular-nums">{formatCurrency(r.revenue, settings.currencySymbol)}</span>
      ),
    },
    {
      key: 'cost',
      header: 'Purchase Cost',
      align: 'right',
      render: (r) => (
        <span className="tabular-nums text-light-on-surface-variant">
          {formatCurrency(r.cost, settings.currencySymbol)}
        </span>
      ),
    },
    {
      key: 'profit',
      header: 'Est. Gross Profit',
      align: 'right',
      render: (r) => {
        const profit = r.revenue - r.cost;
        return (
          <span
            className={`tabular-nums font-semibold ${
              profit >= 0 ? 'text-success' : 'text-danger'
            }`}
          >
            {formatCurrency(profit, settings.currencySymbol)}
          </span>
        );
      },
    },
  ];

  const productColumns: TableColumn<Product>[] = [
    {
      key: 'name',
      header: 'Product',
      render: (p) => <span className="font-medium">{p.productName}</span>,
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
      key: 'qty',
      header: 'Stock Qty',
      align: 'right',
      render: (p) => <span className="font-semibold tabular-nums">{p.stockQty}</span>,
    },
    {
      key: 'expiry',
      header: 'Expiry Date',
      render: (p) => <span className="text-sm tabular-nums">{formatDate(p.expiryDate)}</span>,
    },
    {
      key: 'status',
      header: 'Status',
      render: (p) => (
        <StatusBadge label={getProductStockStatus(p, settings.nearExpiryDays)} />
      ),
    },
  ];

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-light-on-surface">Reports &amp; Analytics</h1>
          <p className="text-sm text-light-on-surface-variant">
            Analyze sales trends, inventory valuation, product movement, expiry risk, and profit estimates.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 bg-white border border-light-outline-variant rounded-md p-2.5 shadow-sm">
          <label className="text-xs text-light-on-surface-variant flex items-center gap-1.5">
            <span>From</span>
            <input
              type="date"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
              className="rounded border border-light-outline-variant px-2 py-1 text-xs"
            />
          </label>
          <label className="text-xs text-light-on-surface-variant flex items-center gap-1.5">
            <span>To</span>
            <input
              type="date"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
              className="rounded border border-light-outline-variant px-2 py-1 text-xs"
            />
          </label>
          {(fromDate || toDate) && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setFromDate('');
                setToDate('');
              }}
            >
              Reset
            </Button>
          )}
        </div>
      </div>

      {/* Report Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-light-outline-variant pb-3">
        {(
          [
            ['sales', 'Sales Reports'],
            ['inventory', 'Inventory Reports'],
            ['performance', 'Product Performance'],
            ['expiry', 'Expiry Reports'],
            ['profit', 'Profit Estimates'],
          ] as [ReportTab, string][]
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setTab(key)}
            className={`px-4 py-2 rounded text-xs font-semibold transition-colors ${
              tab === key
                ? 'bg-brand-blue text-white'
                : 'bg-white border border-light-outline-variant text-light-on-surface-variant hover:bg-light-surface-container'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === 'sales' && (
        <div className="flex flex-col gap-6">
          <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            <KpiCard
              title="Total Revenue (Filtered)"
              value={formatCurrency(salesSummary.totalRevenue, settings.currencySymbol)}
              tone="blue"
            />
            <KpiCard title="Transactions" value={salesSummary.txCount} />
            <KpiCard
              title="Purchase Totals"
              value={formatCurrency(salesSummary.totalPurchases, settings.currencySymbol)}
              tone="warning"
            />
            <KpiCard
              title="Average Order Value"
              value={formatCurrency(
                salesSummary.txCount ? salesSummary.totalRevenue / salesSummary.txCount : 0,
                settings.currencySymbol,
              )}
              tone="success"
            />
          </section>

          <div className="bg-white border border-light-outline-variant rounded-md p-5 shadow-sm">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
              <h2 className="text-base font-semibold">Sales Trend</h2>
              <div className="inline-flex rounded border border-light-outline-variant bg-light-background p-0.5 self-start">
                {(['daily', 'weekly', 'monthly'] as const).map((period) => (
                  <button
                    key={period}
                    type="button"
                    onClick={() => setSalesPeriod(period)}
                    className={`px-3 py-1 rounded-sm text-xs font-medium capitalize transition-colors ${
                      salesPeriod === period
                        ? 'bg-brand-blue text-white'
                        : 'text-light-on-surface-variant hover:text-light-on-surface'
                    }`}
                  >
                    {period}
                  </button>
                ))}
              </div>
            </div>
            <SalesTrendChart data={salesChartData} currencySymbol={settings.currencySymbol} />
          </div>
        </div>
      )}

      {tab === 'inventory' && (
        <div className="flex flex-col gap-6">
          <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            <KpiCard
              title="Stock Value (Cost)"
              value={formatCurrencyCompact(inventorySummary.costVal, settings.currencySymbol)}
            />
            <KpiCard
              title="Stock Value (Retail)"
              value={formatCurrencyCompact(inventorySummary.retailVal, settings.currencySymbol)}
              tone="blue"
            />
            <KpiCard
              title="Low Stock Products"
              value={inventorySummary.lowStock.length}
              tone="warning"
            />
            <KpiCard
              title="Out-of-Stock Products"
              value={inventorySummary.outOfStock.length}
              tone="danger"
            />
          </section>

          <DataTable
            ariaLabel="Inventory valuation report"
            columns={productColumns}
            rows={products}
            rowKey={(p) => p.productId}
            minWidthClass="min-w-[700px]"
          />
        </div>
      )}

      {tab === 'performance' && (
        <div className="flex flex-col gap-6">
          <div className="bg-white border border-light-outline-variant rounded-md p-5 shadow-sm">
            <h2 className="text-base font-semibold mb-4">Units Sold by Product</h2>
            <div className="w-full h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={productPerf.bestSelling.slice(0, 6)}
                  margin={{ top: 10, right: 16, left: 0, bottom: 10 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                  <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#475569' }} hide />
                  <YAxis tick={{ fontSize: 12, fill: '#475569' }} />
                  <Tooltip />
                  <Bar dataKey="unitsSold" fill="#16A34A" radius={[6, 6, 0, 0]} maxBarSize={44} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <DataTable
            ariaLabel="Product movement performance"
            columns={perfColumns}
            rows={productPerf.bestSelling}
            rowKey={(r) => r.productId}
            minWidthClass="min-w-[740px]"
          />
        </div>
      )}

      {tab === 'expiry' && (
        <DataTable
          ariaLabel="Near expiry and expired products report"
          columns={productColumns}
          rows={expiryList}
          rowKey={(p) => p.productId}
          minWidthClass="min-w-[700px]"
          emptyTitle="No expiring products"
          emptyDescription="No stocked products are expired or within the near-expiry window."
        />
      )}

      {tab === 'profit' && (
        <div className="flex flex-col gap-6">
          <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <KpiCard
              title="Net Sales Revenue (excl. tax)"
              value={formatCurrency(salesSummary.netSales, settings.currencySymbol)}
            />
            <KpiCard
              title="Purchase Cost (COGS)"
              value={formatCurrency(salesSummary.totalCost, settings.currencySymbol)}
              tone="warning"
            />
            <KpiCard
              title="Estimated Gross Profit"
              value={formatCurrency(salesSummary.grossProfit, settings.currencySymbol)}
              tone="success"
            />
          </section>

          <DataTable
            ariaLabel="Estimated gross profit breakdown"
            columns={profitColumns}
            rows={productPerf.bestSelling.filter((r) => r.unitsSold > 0)}
            rowKey={(r) => r.productId}
            minWidthClass="min-w-[680px]"
          />
        </div>
      )}
    </div>
  );
}

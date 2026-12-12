import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertTriangle, ArrowRight, RefreshCw } from 'lucide-react';
import { Button } from '../components/common/Button';
import { DataTable, TableColumn } from '../components/common/DataTable';
import { KpiCard } from '../components/common/KpiCard';
import { StatusBadge } from '../components/common/StatusBadge';
import { useAppState } from '../context/AppStateContext';
import { AlertItem, ReorderSuggestion } from '../types';
import { formatDate } from '../utils/formatters';

type AlertFilter = 'all' | 'Low Stock' | 'Out of Stock' | 'Near Expiry' | 'Expired';

export function AlertsPage() {
  const navigate = useNavigate();
  const { alerts, notifications, markNotificationRead, reorderSuggestions, currentUser, settings } =
    useAppState();
  const isAdmin = currentUser?.role === 'admin';
  const [section, setSection] = useState<'alerts' | 'reorder'>('alerts');
  const [filter, setFilter] = useState<AlertFilter>('all');

  const counts = useMemo(
    () => ({
      low: alerts.filter((a) => a.type === 'Low Stock').length,
      out: alerts.filter((a) => a.type === 'Out of Stock').length,
      near: alerts.filter((a) => a.type === 'Near Expiry').length,
      expired: alerts.filter((a) => a.type === 'Expired').length,
    }),
    [alerts],
  );

  const filteredAlerts = useMemo(
    () => alerts.filter((a) => filter === 'all' || a.type === filter),
    [alerts, filter],
  );

  const alertColumns: TableColumn<AlertItem>[] = [
    {
      key: 'type',
      header: 'Alert Type',
      render: (a) => <StatusBadge label={a.type} />,
    },
    {
      key: 'product',
      header: 'Product Name',
      render: (a) => (
        <div>
          <p className="font-medium text-light-on-surface">{a.productName}</p>
          <p className="text-xs text-light-outline">{a.categoryName}</p>
        </div>
      ),
    },
    {
      key: 'qty',
      header: 'Current Qty',
      align: 'right',
      render: (a) => (
        <span className="font-semibold tabular-nums">
          {a.currentQty}{' '}
          <span className="text-xs font-normal text-light-outline">(min {a.minStockLevel})</span>
        </span>
      ),
    },
    {
      key: 'expiry',
      header: 'Expiry Date',
      render: (a) => <span className="text-sm tabular-nums">{formatDate(a.expiryDate)}</span>,
    },
    {
      key: 'action',
      header: 'Recommended Action',
      render: (a) => {
        const notif = notifications.find(
          (n) => n.productId === a.productId && n.alertType === a.type,
        );
        return (
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm text-light-on-surface-variant">{a.recommendedAction}</span>
            {notif && !notif.isRead && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => void markNotificationRead(notif.notificationId)}
              >
                Acknowledge
              </Button>
            )}
          </div>
        );
      },
    },
  ];

  const reorderColumns: TableColumn<ReorderSuggestion>[] = [
    {
      key: 'product',
      header: 'Product Name',
      render: (r) => (
        <div>
          <p className="font-medium text-light-on-surface">{r.productName}</p>
          <p className="text-xs text-light-outline">{r.categoryName}</p>
        </div>
      ),
    },
    {
      key: 'current',
      header: 'Current Stock',
      align: 'right',
      render: (r) => <span className="font-semibold tabular-nums text-danger">{r.currentStock}</span>,
    },
    {
      key: 'min',
      header: 'Min Level',
      align: 'right',
      render: (r) => <span className="tabular-nums">{r.minStockLevel}</span>,
    },
    {
      key: 'configured',
      header: 'Configured Reorder',
      align: 'right',
      render: (r) => <span className="tabular-nums">{r.configuredReorderQty}</span>,
    },
    {
      key: 'sales',
      header: '30-Day Sales',
      align: 'right',
      render: (r) => <span className="tabular-nums">{r.recentUnitsSold} units</span>,
    },
    {
      key: 'suggested',
      header: 'Suggested Qty',
      align: 'right',
      render: (r) => (
        <span className="font-bold tabular-nums text-brand-blue">{r.suggestedReorderQty}</span>
      ),
    },
    {
      key: 'proceed',
      header: 'Review & Order',
      align: 'right',
      render: (r) =>
        isAdmin ? (
          <Button
            size="sm"
            onClick={() =>
              navigate('/purchases', {
                state: {
                  prefillProductId: r.productId,
                  prefillQty: r.suggestedReorderQty,
                  prefillCost: r.lastCostPrice,
                },
              })
            }
          >
            <span>Proceed to Purchase</span>
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </Button>
        ) : (
          <span className="text-xs text-light-outline">Admin Only</span>
        ),
    },
  ];

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-light-on-surface">
            Alerts &amp; Reorder Suggestions
          </h1>
          <p className="text-sm text-light-on-surface-variant">
            Monitor low stock, out-of-stock items, batch expiry warnings ({settings.nearExpiryDays}d window), and restock suggestions.
          </p>
        </div>

        <div className="inline-flex rounded border border-light-outline-variant bg-white p-1 self-start shadow-sm">
          <button
            type="button"
            onClick={() => setSection('alerts')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-sm text-xs font-semibold transition-colors ${
              section === 'alerts'
                ? 'bg-brand-blue text-white'
                : 'text-light-on-surface-variant hover:text-light-on-surface'
            }`}
          >
            <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Stock &amp; Expiry Alerts ({alerts.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setSection('reorder')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-sm text-xs font-semibold transition-colors ${
              section === 'reorder'
                ? 'bg-brand-blue text-white'
                : 'text-light-on-surface-variant hover:text-light-on-surface'
            }`}
          >
            <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Reorder Suggestions ({reorderSuggestions.length})</span>
          </button>
        </div>
      </div>

      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <KpiCard title="Low Stock Alerts" value={counts.low} tone="warning" />
        <KpiCard title="Out of Stock Alerts" value={counts.out} tone="danger" />
        <KpiCard title="Near Expiry Alerts" value={counts.near} tone="warning" />
        <KpiCard title="Expired Products" value={counts.expired} tone="danger" />
      </section>

      {section === 'alerts' ? (
        <div className="flex flex-col gap-4">
          <div className="flex flex-wrap gap-2">
            {(['all', 'Low Stock', 'Out of Stock', 'Near Expiry', 'Expired'] as AlertFilter[]).map(
              (type) => (
                <button
                  key={type}
                  type="button"
                  onClick={() => setFilter(type)}
                  className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-colors ${
                    filter === type
                      ? 'bg-brand-blue text-white border-brand-blue'
                      : 'bg-white text-light-on-surface-variant border-light-outline-variant hover:bg-light-surface-container'
                  }`}
                >
                  {type === 'all' ? 'All Alerts' : type}
                </button>
              ),
            )}
          </div>

          <DataTable
            ariaLabel="Stock and expiry alerts table"
            columns={alertColumns}
            rows={filteredAlerts}
            rowKey={(a) => a.id}
            minWidthClass="min-w-[820px]"
            emptyTitle="No active alerts"
            emptyDescription="All inventory levels and expiry dates are healthy."
          />
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          <p className="text-xs text-light-on-surface-variant">
            Suggestions are generated for products at or below their minimum stock level. Orders are never placed automatically—review and click <strong>Proceed to Purchase</strong>.
          </p>
          <DataTable
            ariaLabel="Automatic reorder suggestions table"
            columns={reorderColumns}
            rows={reorderSuggestions}
            rowKey={(r) => r.productId}
            minWidthClass="min-w-[900px]"
            emptyTitle="No reorders needed"
            emptyDescription="Every product is currently above its minimum stock level."
          />
        </div>
      )}
    </div>
  );
}

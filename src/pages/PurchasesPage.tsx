import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { Eye, Plus, ShoppingCart, Trash2 } from 'lucide-react';
import { Button } from '../components/common/Button';
import { DataTable, TableColumn } from '../components/common/DataTable';
import { FormField, inputClassName } from '../components/common/FormField';
import { Modal } from '../components/common/Modal';
import { useAppState } from '../context/AppStateContext';
import { Purchase } from '../types';
import { roundMoney } from '../utils/billing';
import { formatCurrency, formatDate } from '../utils/formatters';

interface PurchaseDraftLine {
  productId: string;
  quantity: string;
  costPrice: string;
  expiryDate: string;
}

interface LocationPrefillState {
  prefillProductId?: string;
  prefillQty?: number;
  prefillCost?: number;
}

export function PurchasesPage() {
  const location = useLocation();
  const prefill = (location.state as LocationPrefillState | null) ?? null;

  const { suppliers, products, purchases, settings, recordPurchase } = useAppState();
  const [supplierId, setSupplierId] = useState(suppliers[0]?.supplierId ?? '');
  const [purchaseDate, setPurchaseDate] = useState(new Date().toISOString().slice(0, 10));
  const [lines, setLines] = useState<PurchaseDraftLine[]>([
    {
      productId: prefill?.prefillProductId ?? products[0]?.productId ?? '',
      quantity: String(prefill?.prefillQty ?? 10),
      costPrice: String(prefill?.prefillCost ?? products[0]?.costPrice ?? 0),
      expiryDate: '',
    },
  ]);
  const [viewing, setViewing] = useState<Purchase | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null,
  );

  useEffect(() => {
    if (!supplierId && suppliers.length > 0) {
      setSupplierId(suppliers[0].supplierId);
    }
  }, [supplierId, suppliers]);

  const prefillConsumedRef = useRef(false);

  useEffect(() => {
    if (prefill?.prefillProductId) {
      if (prefillConsumedRef.current) return;
      prefillConsumedRef.current = true;
      setLines([
        {
          productId: prefill.prefillProductId,
          quantity: String(prefill.prefillQty ?? 10),
          costPrice: String(prefill.prefillCost ?? 0),
          expiryDate: '',
        },
      ]);
      return;
    }

    if (products.length > 0) {
      setLines((prev) =>
        prev.map((line, index) =>
          index === 0 && !line.productId
            ? {
                ...line,
                productId: products[0].productId,
                costPrice: String(products[0].costPrice),
              }
            : line,
        ),
      );
    }
  }, [prefill, products]);

  const totalCost = useMemo(
    () =>
      roundMoney(
        lines.reduce(
          (sum, l) => sum + (Number(l.quantity) || 0) * (Number(l.costPrice) || 0),
          0,
        ),
      ),
    [lines],
  );

  const addLine = () => {
    const first = products[0];
    setLines((prev) => [
      ...prev,
      {
        productId: first?.productId ?? '',
        quantity: '10',
        costPrice: String(first?.costPrice ?? 0),
        expiryDate: '',
      },
    ]);
  };

  const updateLine = (idx: number, patch: Partial<PurchaseDraftLine>) => {
    setLines((prev) => prev.map((l, i) => (i === idx ? { ...l, ...patch } : l)));
  };

  const removeLine = (idx: number) => {
    setLines((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSavePurchase = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);

    if (suppliers.length === 0) {
      setFeedback({
        type: 'error',
        text: 'Add a supplier on the Suppliers page before recording a purchase.',
      });
      return;
    }
    if (products.length === 0) {
      setFeedback({
        type: 'error',
        text: 'Add a product on the Products page before recording a purchase.',
      });
      return;
    }
    if (!supplierId) {
      setFeedback({ type: 'error', text: 'Please select a supplier.' });
      return;
    }
    if (!purchaseDate) {
      setFeedback({ type: 'error', text: 'Purchase date is required.' });
      return;
    }

    const parsedItems = lines.map((l) => ({
      productId: l.productId,
      quantity: Number(l.quantity),
      costPrice: Number(l.costPrice),
      expiryDate: l.expiryDate || null,
    }));

    setSubmitting(true);
    try {
      const res = await recordPurchase({
        supplierId,
        purchaseDate,
        items: parsedItems,
      });

      if (!res.ok || !res.data) {
        setFeedback({ type: 'error', text: res.error ?? 'Failed to save purchase.' });
        return;
      }

      setFeedback({
        type: 'success',
        text: `Purchase recorded (${formatCurrency(res.data.totalCost, settings.currencySymbol)}) and product stock increased automatically.`,
      });
      const firstProduct = products[0];
      const matchingLines = res.data.items.filter(
        (item) => item.productId === firstProduct?.productId,
      );
      const latestCost =
        matchingLines.length > 0
          ? matchingLines[matchingLines.length - 1].costPrice
          : firstProduct?.costPrice ?? 0;
      setLines([
        {
          productId: firstProduct?.productId ?? '',
          quantity: '10',
          costPrice: String(latestCost),
          expiryDate: '',
        },
      ]);
    } finally {
      setSubmitting(false);
    }
  };

  const canRecordPurchase = suppliers.length > 0 && products.length > 0;

  const columns: TableColumn<Purchase>[] = [
    {
      key: 'id',
      header: 'Purchase ID',
      render: (p) => <span className="font-mono text-xs text-light-outline">{p.purchaseId}</span>,
    },
    {
      key: 'supplier',
      header: 'Supplier',
      render: (p) => <span className="font-semibold">{p.supplierName}</span>,
    },
    {
      key: 'date',
      header: 'Purchase Date',
      render: (p) => <span className="text-sm tabular-nums">{formatDate(p.purchaseDate)}</span>,
    },
    {
      key: 'items',
      header: 'Purchased Products',
      render: (p) => (
        <span className="text-xs text-light-on-surface-variant">
          {p.items.map((i) => `${i.productName} (×${i.quantity})`).join(', ')}
        </span>
      ),
    },
    {
      key: 'total',
      header: 'Total Cost',
      align: 'right',
      render: (p) => (
        <span className="font-semibold tabular-nums">
          {formatCurrency(p.totalCost, settings.currencySymbol)}
        </span>
      ),
    },
    {
      key: 'actions',
      header: 'Details',
      align: 'right',
      render: (p) => (
        <Button variant="secondary" size="sm" onClick={() => setViewing(p)}>
          <Eye className="w-3.5 h-3.5" aria-hidden="true" />
          <span>View</span>
        </Button>
      ),
    },
  ];

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-bold text-light-on-surface">Purchase Management</h1>
        <p className="text-sm text-light-on-surface-variant">
          Record supplier stock deliveries and automatically replenish inventory quantities.
        </p>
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

      {/* Record Purchase Form */}
      <form
        onSubmit={handleSavePurchase}
        className="bg-white border border-light-outline-variant rounded-md p-5 shadow-sm flex flex-col gap-5"
      >
        <div className="flex items-center justify-between border-b border-light-outline-variant pb-3">
          <h2 className="text-base font-semibold text-light-on-surface">Record New Purchase</h2>
          <span className="text-sm font-bold text-brand-blue tabular-nums">
            Total Cost: {formatCurrency(totalCost, settings.currencySymbol)}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <FormField id="pur-supplier" label="Supplier" required>
            <select
              id="pur-supplier"
              value={supplierId}
              onChange={(e) => setSupplierId(e.target.value)}
              className={inputClassName}
            >
              {suppliers.map((s) => (
                <option key={s.supplierId} value={s.supplierId}>
                  {s.supplierName}
                </option>
              ))}
            </select>
          </FormField>

          <FormField id="pur-date" label="Purchase Date" required>
            <input
              id="pur-date"
              type="date"
              value={purchaseDate}
              onChange={(e) => setPurchaseDate(e.target.value)}
              className={inputClassName}
            />
          </FormField>
        </div>

        <div className="flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-light-on-surface-variant">
              Purchase Items
            </h3>
            <Button variant="secondary" size="sm" onClick={addLine}>
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Add Product Row</span>
            </Button>
          </div>

          {lines.map((line, idx) => (
            <div
              key={idx}
              className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end p-3 rounded border border-light-outline-variant bg-light-background"
            >
              <div className="md:col-span-5">
                <label className="text-xs font-medium text-light-on-surface-variant">
                  Product
                </label>
                <select
                  value={line.productId}
                  onChange={(e) => {
                    const selected = products.find((p) => p.productId === e.target.value);
                    updateLine(idx, {
                      productId: e.target.value,
                      costPrice: String(selected?.costPrice ?? 0),
                    });
                  }}
                  className={`${inputClassName} mt-1`}
                >
                  {products.map((p) => (
                    <option key={p.productId} value={p.productId}>
                      {p.productName} (Stock: {p.stockQty})
                    </option>
                  ))}
                </select>
              </div>

              <div className="md:col-span-2">
                <label className="text-xs font-medium text-light-on-surface-variant">
                  Quantity
                </label>
                <input
                  type="number"
                  min="1"
                  step="1"
                  value={line.quantity}
                  onChange={(e) => updateLine(idx, { quantity: e.target.value })}
                  className={`${inputClassName} mt-1 tabular-nums`}
                />
              </div>

              <div className="md:col-span-2">
                <label className="text-xs font-medium text-light-on-surface-variant">
                  Cost Price ({settings.currencySymbol})
                </label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={line.costPrice}
                  onChange={(e) => updateLine(idx, { costPrice: e.target.value })}
                  className={`${inputClassName} mt-1 tabular-nums`}
                />
              </div>

              <div className="md:col-span-2">
                <label className="text-xs font-medium text-light-on-surface-variant">
                  Batch Expiry
                </label>
                <input
                  type="date"
                  value={line.expiryDate}
                  onChange={(e) => updateLine(idx, { expiryDate: e.target.value })}
                  className={`${inputClassName} mt-1`}
                />
              </div>

              <div className="md:col-span-1 flex justify-end">
                <button
                  type="button"
                  disabled={lines.length === 1}
                  onClick={() => removeLine(idx)}
                  aria-label="Remove product row"
                  className="p-2 rounded text-danger hover:bg-red-50 disabled:opacity-30"
                >
                  <Trash2 className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            </div>
          ))}
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-end gap-3">
          {!canRecordPurchase && (
            <p className="text-xs text-light-on-surface-variant sm:mr-auto">
              {suppliers.length === 0
                ? 'Add a supplier on the Suppliers page to record purchases.'
                : 'Add a product on the Products page to record purchases.'}
            </p>
          )}
          <Button type="submit" disabled={submitting || !canRecordPurchase}>
            <ShoppingCart className="w-4 h-4" aria-hidden="true" />
            <span>{submitting ? 'Saving Purchase...' : 'Save Purchase & Update Stock'}</span>
          </Button>
        </div>
      </form>

      {/* Purchase History */}
      <section className="flex flex-col gap-3">
        <h2 className="text-base font-semibold text-light-on-surface">Purchase History</h2>
        <DataTable
          ariaLabel="Purchase history table"
          columns={columns}
          rows={purchases}
          rowKey={(p) => p.purchaseId}
          minWidthClass="min-w-[820px]"
        />
      </section>

      <Modal
        open={Boolean(viewing)}
        onClose={() => setViewing(null)}
        title="Purchase Order Details"
        size="lg"
      >
        {viewing && (
          <div className="flex flex-col gap-4 text-sm">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-3 rounded bg-light-background border border-light-outline-variant">
              <div>
                <p className="text-xs text-light-outline">Supplier</p>
                <p className="font-semibold">{viewing.supplierName}</p>
              </div>
              <div>
                <p className="text-xs text-light-outline">Purchase Date</p>
                <p className="tabular-nums">{formatDate(viewing.purchaseDate)}</p>
              </div>
              <div>
                <p className="text-xs text-light-outline">Total Cost</p>
                <p className="font-bold text-brand-blue tabular-nums">
                  {formatCurrency(viewing.totalCost, settings.currencySymbol)}
                </p>
              </div>
            </div>

            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-light-outline-variant text-xs text-light-on-surface-variant">
                  <th className="py-2">Product</th>
                  <th className="py-2 text-right">Qty</th>
                  <th className="py-2 text-right">Cost Price</th>
                  <th className="py-2">Expiry</th>
                  <th className="py-2 text-right">Line Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-light-outline-variant">
                {viewing.items.map((item) => (
                  <tr key={item.purchaseItemId}>
                    <td className="py-2 font-medium">{item.productName}</td>
                    <td className="py-2 text-right tabular-nums">{item.quantity}</td>
                    <td className="py-2 text-right tabular-nums">
                      {formatCurrency(item.costPrice, settings.currencySymbol)}
                    </td>
                    <td className="py-2 tabular-nums">{formatDate(item.expiryDate)}</td>
                    <td className="py-2 text-right tabular-nums font-semibold">
                      {formatCurrency(item.quantity * item.costPrice, settings.currencySymbol)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Modal>
    </div>
  );
}

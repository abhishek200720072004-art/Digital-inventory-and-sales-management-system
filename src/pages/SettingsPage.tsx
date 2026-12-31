import React, { useEffect, useState } from 'react';
import { CheckCircle2, Save } from 'lucide-react';
import { Button } from '../components/common/Button';
import { FormField, inputClassName } from '../components/common/FormField';
import { useAppState } from '../context/AppStateContext';
import { Product } from '../types';

function ThresholdInput({
  value,
  ariaLabel,
  onCommit,
}: {
  value: number;
  ariaLabel: string;
  onCommit: (next: number) => void;
}) {
  const [draft, setDraft] = useState(String(value));

  useEffect(() => {
    setDraft(String(value));
  }, [value]);

  const commit = () => {
    const parsed = Number(draft);
    const next =
      draft.trim() !== '' && Number.isFinite(parsed) ? Math.max(0, Math.floor(parsed)) : value;
    if (next === value) {
      setDraft(String(value));
      return;
    }
    setDraft(String(next));
    onCommit(next);
  };

  return (
    <input
      type="number"
      min="0"
      step="1"
      aria-label={ariaLabel}
      value={draft}
      onChange={(e) => setDraft(e.target.value)}
      onBlur={commit}
      onKeyDown={(e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          commit();
        }
      }}
      className="w-20 rounded border border-light-outline-variant px-2 py-1 text-right text-sm tabular-nums"
    />
  );
}

export function SettingsPage() {
  const { settings, products, updateSettings, updateProduct } = useAppState();
  const [shopName, setShopName] = useState(settings.shopName);
  const [branchName, setBranchName] = useState(settings.branchName);
  const [shopAddress, setShopAddress] = useState(settings.shopAddress);
  const [shopPhone, setShopPhone] = useState(settings.shopPhone);
  const [nearExpiryDays, setNearExpiryDays] = useState(String(settings.nearExpiryDays));
  const [defaultTaxPercent, setDefaultTaxPercent] = useState(String(settings.defaultTaxPercent));
  const [currencySymbol, setCurrencySymbol] = useState(settings.currencySymbol);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null,
  );

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await updateSettings({
      shopName,
      branchName,
      shopAddress,
      shopPhone,
      nearExpiryDays: Number(nearExpiryDays) || 0,
      defaultTaxPercent: Number(defaultTaxPercent) || 0,
      currencySymbol: currencySymbol.trim() || '₹',
    });

    setFeedback(
      res.ok
        ? { type: 'success', text: 'Store settings and alert thresholds updated.' }
        : { type: 'error', text: res.error ?? 'Failed to save settings.' },
    );
  };

  const commitThreshold = async (
    product: Product,
    patch: { minStockLevel?: number; reorderQty?: number },
  ) => {
    const { productId: _id, ...rest } = product;
    const res = await updateProduct(product.productId, { ...rest, ...patch });
    setFeedback(
      res.ok
        ? { type: 'success', text: `Updated stock thresholds for "${product.productName}".` }
        : { type: 'error', text: res.error ?? 'Failed to update stock thresholds.' },
    );
  };

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-bold text-light-on-surface">Settings &amp; Configuration</h1>
        <p className="text-sm text-light-on-surface-variant">
          Configure store identity for invoices, expiry warning windows, and stock reorder levels.
        </p>
      </div>

      {feedback && (
        <div
          role="status"
          className={`px-4 py-3 rounded border text-sm flex items-center gap-2 ${
            feedback.type === 'error'
              ? 'bg-light-error-container border-red-200 text-light-on-error-container'
              : 'bg-success-container border-green-200 text-on-success-container'
          }`}
        >
          <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{feedback.text}</span>
        </div>
      )}

      <form
        onSubmit={handleSave}
        className="bg-white border border-light-outline-variant rounded-md p-6 shadow-sm flex flex-col gap-5 max-w-3xl"
      >
        <h2 className="text-base font-semibold text-light-on-surface border-b border-light-outline-variant pb-3">
          Store &amp; Billing Preferences
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <FormField id="set-shop" label="Shop Name (Shown on Invoices)" required>
            <input
              id="set-shop"
              type="text"
              value={shopName}
              onChange={(e) => setShopName(e.target.value)}
              className={inputClassName}
            />
          </FormField>

          <FormField id="set-branch" label="Branch Name">
            <input
              id="set-branch"
              type="text"
              value={branchName}
              onChange={(e) => setBranchName(e.target.value)}
              className={inputClassName}
            />
          </FormField>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <FormField id="set-phone" label="Store Phone">
            <input
              id="set-phone"
              type="text"
              value={shopPhone}
              onChange={(e) => setShopPhone(e.target.value)}
              className={inputClassName}
            />
          </FormField>

          <FormField id="set-currency" label="Currency Symbol">
            <input
              id="set-currency"
              type="text"
              value={currencySymbol}
              onChange={(e) => setCurrencySymbol(e.target.value)}
              className={inputClassName}
            />
          </FormField>
        </div>

        <FormField id="set-address" label="Store Address">
          <input
            id="set-address"
            type="text"
            value={shopAddress}
            onChange={(e) => setShopAddress(e.target.value)}
            className={inputClassName}
          />
        </FormField>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <FormField
            id="set-expiry"
            label="Near-Expiry Alert Window (Days)"
            hint="Products expiring within this many days trigger Near Expiry alerts."
          >
            <input
              id="set-expiry"
              type="number"
              min="0"
              step="1"
              value={nearExpiryDays}
              onChange={(e) => setNearExpiryDays(e.target.value)}
              className={`${inputClassName} tabular-nums`}
            />
          </FormField>

          <FormField
            id="set-tax"
            label="Default POS Tax (%)"
            hint="Pre-filled tax percentage on new sales bills."
          >
            <input
              id="set-tax"
              type="number"
              min="0"
              step="0.5"
              value={defaultTaxPercent}
              onChange={(e) => setDefaultTaxPercent(e.target.value)}
              className={`${inputClassName} tabular-nums`}
            />
          </FormField>
        </div>

        <div className="flex justify-end pt-2">
          <Button type="submit">
            <Save className="w-4 h-4" aria-hidden="true" />
            <span>Save Settings</span>
          </Button>
        </div>
      </form>

      {/* Configure Stock & Reorder Levels */}
      <section className="bg-white border border-light-outline-variant rounded-md p-6 shadow-sm flex flex-col gap-4 max-w-4xl">
        <div>
          <h2 className="text-base font-semibold text-light-on-surface">
            Quick Stock &amp; Reorder Thresholds
          </h2>
          <p className="text-xs text-light-on-surface-variant">
            Adjust minimum stock alerts and default reorder quantities per product.
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[600px] text-left border-collapse text-sm">
            <thead className="bg-light-surface-container-low border-b border-light-outline-variant">
              <tr>
                <th className="px-3 py-2.5 text-xs font-semibold text-light-on-surface-variant">
                  Product
                </th>
                <th className="px-3 py-2.5 text-xs font-semibold text-light-on-surface-variant text-right">
                  Current Stock
                </th>
                <th className="px-3 py-2.5 text-xs font-semibold text-light-on-surface-variant text-right">
                  Min Stock Level
                </th>
                <th className="px-3 py-2.5 text-xs font-semibold text-light-on-surface-variant text-right">
                  Reorder Qty
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-light-outline-variant">
              {products.map((p) => (
                <tr key={p.productId}>
                  <td className="px-3 py-2.5 font-medium">{p.productName}</td>
                  <td className="px-3 py-2.5 text-right tabular-nums">{p.stockQty}</td>
                  <td className="px-3 py-2.5 text-right">
                    <ThresholdInput
                      ariaLabel={`Min stock level for ${p.productName}`}
                      value={p.minStockLevel}
                      onCommit={(next) => void commitThreshold(p, { minStockLevel: next })}
                    />
                  </td>
                  <td className="px-3 py-2.5 text-right">
                    <ThresholdInput
                      ariaLabel={`Reorder quantity for ${p.productName}`}
                      value={p.reorderQty}
                      onCommit={(next) => void commitThreshold(p, { reorderQty: next })}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

import React, { useEffect, useState } from 'react';
import { Button } from '../common/Button';
import { FormField, inputClassName } from '../common/FormField';
import { Modal } from '../common/Modal';
import { Category, Product } from '../../types';

interface ProductFormModalProps {
  open: boolean;
  onClose: () => void;
  categories: Category[];
  initialProduct?: Product | null;
  onSave: (values: Omit<Product, 'productId'>) => Promise<{ ok: boolean; error?: string }>;
}

export function ProductFormModal({
  open,
  onClose,
  categories,
  initialProduct,
  onSave,
}: ProductFormModalProps) {
  const [sku, setSku] = useState('');
  const [productName, setProductName] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [price, setPrice] = useState('');
  const [costPrice, setCostPrice] = useState('');
  const [stockQty, setStockQty] = useState('');
  const [minStockLevel, setMinStockLevel] = useState('10');
  const [reorderQty, setReorderQty] = useState('25');
  const [expiryDate, setExpiryDate] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (initialProduct) {
      setSku(initialProduct.sku);
      setProductName(initialProduct.productName);
      setCategoryId(initialProduct.categoryId);
      setPrice(String(initialProduct.price));
      setCostPrice(String(initialProduct.costPrice));
      setStockQty(String(initialProduct.stockQty));
      setMinStockLevel(String(initialProduct.minStockLevel));
      setReorderQty(String(initialProduct.reorderQty));
      setExpiryDate(initialProduct.expiryDate ?? '');
    } else {
      setSku('');
      setProductName('');
      setCategoryId(categories[0]?.categoryId ?? '');
      setPrice('');
      setCostPrice('');
      setStockQty('0');
      setMinStockLevel('10');
      setReorderQty('25');
      setExpiryDate('');
    }
    setErrors({});
    setSubmitError(null);
  }, [open, initialProduct, categories]);

  const validate = () => {
    const nextErrors: Record<string, string> = {};
    if (!productName.trim()) nextErrors.productName = 'Product name is required.';
    if (!categoryId) nextErrors.categoryId = 'Select a category.';
    if (price === '' || Number(price) < 0) nextErrors.price = 'Enter a valid non-negative price.';
    if (costPrice !== '' && Number(costPrice) < 0) {
      nextErrors.costPrice = 'Cost price cannot be negative.';
    }
    if (stockQty === '' || Number(stockQty) < 0 || !Number.isInteger(Number(stockQty))) {
      nextErrors.stockQty = 'Enter a whole number 0 or greater.';
    }
    if (minStockLevel === '' || Number(minStockLevel) < 0) {
      nextErrors.minStockLevel = 'Enter 0 or greater.';
    }
    if (reorderQty === '' || Number(reorderQty) < 0) {
      nextErrors.reorderQty = 'Enter 0 or greater.';
    }
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);
    if (!validate()) return;

    setSaving(true);
    try {
      const result = await onSave({
        sku: sku.trim(),
        productName: productName.trim(),
        categoryId,
        price: Number(price),
        costPrice: costPrice === '' ? 0 : Number(costPrice),
        stockQty: Number(stockQty),
        minStockLevel: Number(minStockLevel),
        reorderQty: Number(reorderQty),
        expiryDate: expiryDate || null,
      });

      if (!result.ok) {
        setSubmitError(result.error ?? 'Could not save product.');
        return;
      }
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={initialProduct ? 'Edit Product' : 'Add New Product'}
      size="lg"
    >
      <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
        {submitError && (
          <div className="p-3 rounded bg-light-error-container text-light-on-error-container text-sm">
            {submitError}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <FormField id="prod-name" label="Product Name" required error={errors.productName}>
            <input
              id="prod-name"
              type="text"
              value={productName}
              onChange={(e) => setProductName(e.target.value)}
              placeholder="e.g. Tata Salt Iodized 1kg"
              className={inputClassName}
              autoFocus
            />
          </FormField>

          <FormField id="prod-sku" label="Product Code / SKU">
            <input
              id="prod-sku"
              type="text"
              value={sku}
              onChange={(e) => setSku(e.target.value)}
              placeholder="Auto-generated if blank"
              className={`${inputClassName} font-mono`}
            />
          </FormField>

          <FormField
            id="prod-cat"
            label="Category"
            required
            error={errors.categoryId}
            hint={
              categories.length === 0
                ? 'No categories found yet. Add one on the Categories page first.'
                : undefined
            }
          >
            <select
              id="prod-cat"
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              className={inputClassName}
            >
              <option value="">Select category</option>
              {categories.map((cat) => (
                <option key={cat.categoryId} value={cat.categoryId}>
                  {cat.categoryName}
                </option>
              ))}
            </select>
          </FormField>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <FormField id="prod-price" label="Selling Price (₹)" required error={errors.price}>
            <input
              id="prod-price"
              type="number"
              min="0"
              step="0.01"
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              className={`${inputClassName} tabular-nums`}
            />
          </FormField>

          <FormField id="prod-cost" label="Cost Price (₹)" error={errors.costPrice}>
            <input
              id="prod-cost"
              type="number"
              min="0"
              step="0.01"
              value={costPrice}
              onChange={(e) => setCostPrice(e.target.value)}
              placeholder="Optional for profit estimate"
              className={`${inputClassName} tabular-nums`}
            />
          </FormField>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
          <FormField id="prod-stock" label="Stock Quantity" required error={errors.stockQty}>
            <input
              id="prod-stock"
              type="number"
              min="0"
              step="1"
              value={stockQty}
              onChange={(e) => setStockQty(e.target.value)}
              className={`${inputClassName} tabular-nums`}
            />
          </FormField>

          <FormField id="prod-min" label="Min Stock Level" required error={errors.minStockLevel}>
            <input
              id="prod-min"
              type="number"
              min="0"
              step="1"
              value={minStockLevel}
              onChange={(e) => setMinStockLevel(e.target.value)}
              className={`${inputClassName} tabular-nums`}
            />
          </FormField>

          <FormField id="prod-reorder" label="Reorder Quantity" required error={errors.reorderQty}>
            <input
              id="prod-reorder"
              type="number"
              min="0"
              step="1"
              value={reorderQty}
              onChange={(e) => setReorderQty(e.target.value)}
              className={`${inputClassName} tabular-nums`}
            />
          </FormField>

          <FormField id="prod-expiry" label="Expiry Date">
            <input
              id="prod-expiry"
              type="date"
              value={expiryDate}
              onChange={(e) => setExpiryDate(e.target.value)}
              className={inputClassName}
            />
          </FormField>
        </div>

        <div className="mt-2 pt-4 border-t border-light-outline-variant flex items-center justify-end gap-3">
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={saving}>
            {saving ? 'Saving...' : initialProduct ? 'Update Product' : 'Save Product'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}

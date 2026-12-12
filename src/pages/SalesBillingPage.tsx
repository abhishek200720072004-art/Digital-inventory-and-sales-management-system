import { useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Minus,
  Plus,
  Printer,
  Receipt,
  Search,
  ShoppingBag,
  Trash2,
} from 'lucide-react';
import { Button } from '../components/common/Button';
import { DataTable, TableColumn } from '../components/common/DataTable';
import { StatusBadge } from '../components/common/StatusBadge';
import { InvoicePrintModal } from '../components/pos/InvoicePrintModal';
import { useAppState } from '../context/AppStateContext';
import { PaymentStatus, Product, Sale } from '../types';
import { calculateBillingTotals } from '../utils/billing';
import { formatCurrency, formatDateTime } from '../utils/formatters';

interface CartRow {
  productId: string;
  quantity: number;
}

export function SalesBillingPage() {
  const { products, categories, sales, settings, currentUser, completeSale } = useAppState();
  const [activeTab, setActiveTab] = useState<'pos' | 'history'>('pos');
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [cart, setCart] = useState<CartRow[]>([]);
  const [discount, setDiscount] = useState('0');
  const [taxPercent, setTaxPercent] = useState(String(settings.defaultTaxPercent));
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [paymentStatus, setPaymentStatus] = useState<PaymentStatus>('Paid');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successBanner, setSuccessBanner] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [invoiceSale, setInvoiceSale] = useState<Sale | null>(null);

  const productMap = useMemo(
    () => new Map(products.map((p) => [p.productId, p])),
    [products],
  );

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      if (categoryFilter !== 'all' && p.categoryId !== categoryFilter) return false;
      if (!q) return true;
      return p.productName.toLowerCase().includes(q) || p.sku.toLowerCase().includes(q);
    });
  }, [products, search, categoryFilter]);

  const cartDetails = useMemo(() => {
    return cart
      .map((row) => {
        const product = productMap.get(row.productId);
        if (!product) return null;
        return { ...row, product };
      })
      .filter((x): x is { productId: string; quantity: number; product: Product } => Boolean(x));
  }, [cart, productMap]);

  const totals = useMemo(
    () =>
      calculateBillingTotals(
        cartDetails.map((c) => ({ quantity: c.quantity, unitPrice: c.product.price })),
        Number(discount) || 0,
        Number(taxPercent) || 0,
      ),
    [cartDetails, discount, taxPercent],
  );

  const addToCart = (product: Product) => {
    setErrorMsg(null);
    setSuccessBanner(null);
    if (product.stockQty <= 0) {
      setErrorMsg(`${product.productName} is out of stock.`);
      return;
    }

    setCart((prev) => {
      const existing = prev.find((item) => item.productId === product.productId);
      if (!existing) {
        return [...prev, { productId: product.productId, quantity: 1 }];
      }
      if (existing.quantity + 1 > product.stockQty) {
        setErrorMsg(
          `Cannot add more of ${product.productName}. Only ${product.stockQty} available in stock.`,
        );
        return prev;
      }
      return prev.map((item) =>
        item.productId === product.productId
          ? { ...item, quantity: item.quantity + 1 }
          : item,
      );
    });
  };

  const updateCartQty = (productId: string, nextQty: number) => {
    setErrorMsg(null);
    const product = productMap.get(productId);
    if (!product) return;
    if (nextQty <= 0) {
      setCart((prev) => prev.filter((i) => i.productId !== productId));
      return;
    }
    if (nextQty > product.stockQty) {
      setErrorMsg(`Only ${product.stockQty} units available for ${product.productName}.`);
      return;
    }
    setCart((prev) =>
      prev.map((i) => (i.productId === productId ? { ...i, quantity: nextQty } : i)),
    );
  };

  const handleCheckout = async () => {
    setErrorMsg(null);
    setSuccessBanner(null);
    const discVal = Number(discount);
    const taxVal = Number(taxPercent);
    if (discVal < 0 || taxVal < 0) {
      setErrorMsg('Discount and tax cannot be negative.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await completeSale({
        items: cart,
        discount: discVal || 0,
        taxPercent: taxVal || 0,
        customerName,
        customerPhone,
        paymentStatus,
      });

      if (!res.ok || !res.data) {
        setErrorMsg(res.error ?? 'Failed to complete sale.');
        return;
      }

      setCart([]);
      setDiscount('0');
      setCustomerName('');
      setCustomerPhone('');
      setSuccessBanner(`Sale ${res.data.billNumber} saved and inventory updated.`);
      setInvoiceSale(res.data);
    } finally {
      setSubmitting(false);
    }
  };

  const visibleSales = useMemo(() => {
    if (currentUser?.role === 'admin') return sales;
    return sales.filter((s) => s.userId === currentUser?.userId);
  }, [sales, currentUser]);

  const historyColumns: TableColumn<Sale>[] = [
    {
      key: 'bill',
      header: 'Invoice #',
      render: (s) => <span className="font-mono text-xs font-semibold">{s.billNumber}</span>,
    },
    {
      key: 'date',
      header: 'Date & Time',
      render: (s) => (
        <span className="text-xs tabular-nums text-light-on-surface-variant">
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
      header: 'Billed By',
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
    {
      key: 'invoice',
      header: 'Invoice',
      align: 'right',
      render: (s) => (
        <Button variant="secondary" size="sm" onClick={() => setInvoiceSale(s)}>
          <Printer className="w-3.5 h-3.5" aria-hidden="true" />
          <span>View / Print</span>
        </Button>
      ),
    },
  ];

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-light-on-surface">Sales &amp; Billing (POS)</h1>
          <p className="text-sm text-light-on-surface-variant">
            Select products, build customer cart, calculate bill, and generate invoices.
          </p>
        </div>

        <div className="inline-flex rounded border border-light-outline-variant bg-white p-1 self-start shadow-sm">
          <button
            type="button"
            onClick={() => setActiveTab('pos')}
            className={`px-3.5 py-1.5 rounded-sm text-xs font-semibold transition-colors ${
              activeTab === 'pos'
                ? 'bg-brand-blue text-white'
                : 'text-light-on-surface-variant hover:text-light-on-surface'
            }`}
          >
            Point of Sale
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('history')}
            className={`px-3.5 py-1.5 rounded-sm text-xs font-semibold transition-colors ${
              activeTab === 'history'
                ? 'bg-brand-blue text-white'
                : 'text-light-on-surface-variant hover:text-light-on-surface'
            }`}
          >
            Sales History ({visibleSales.length})
          </button>
        </div>
      </div>

      {errorMsg && (
        <div
          role="alert"
          className="px-4 py-3 rounded border border-red-200 bg-light-error-container text-light-on-error-container text-sm flex items-center gap-2"
        >
          <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{errorMsg}</span>
        </div>
      )}

      {successBanner && (
        <div
          role="status"
          className="px-4 py-3 rounded border border-green-200 bg-success-container text-on-success-container text-sm flex items-center gap-2"
        >
          <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{successBanner}</span>
        </div>
      )}

      {activeTab === 'pos' ? (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          {/* Product Selection */}
          <section className="xl:col-span-7 flex flex-col gap-4">
            <div className="bg-white border border-light-outline-variant rounded-md p-4 shadow-sm flex flex-col gap-3">
              <div className="relative">
                <Search
                  className="w-4 h-4 text-light-outline absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search product name or SKU to add..."
                  aria-label="Search POS products"
                  className="w-full pl-9 pr-3 py-2 rounded border border-light-outline-variant text-sm focus:border-brand-blue focus:ring-1 focus:ring-brand-blue focus:outline-none"
                />
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setCategoryFilter('all')}
                  className={`px-3 py-1 rounded-full text-xs font-medium border transition-colors ${
                    categoryFilter === 'all'
                      ? 'bg-brand-blue text-white border-brand-blue'
                      : 'bg-light-background text-light-on-surface-variant border-light-outline-variant hover:bg-light-surface-container'
                  }`}
                >
                  All
                </button>
                {categories.map((cat) => (
                  <button
                    key={cat.categoryId}
                    type="button"
                    onClick={() => setCategoryFilter(cat.categoryId)}
                    className={`px-3 py-1 rounded-full text-xs font-medium border transition-colors ${
                      categoryFilter === cat.categoryId
                        ? 'bg-brand-blue text-white border-brand-blue'
                        : 'bg-light-background text-light-on-surface-variant border-light-outline-variant hover:bg-light-surface-container'
                    }`}
                  >
                    {cat.categoryName}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {filteredProducts.map((product) => {
                const outOfStock = product.stockQty <= 0;
                const inCartQty =
                  cart.find((c) => c.productId === product.productId)?.quantity ?? 0;

                return (
                  <article
                    key={product.productId}
                    className="bg-white border border-light-outline-variant rounded-md p-4 shadow-sm flex flex-col justify-between gap-3"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <h2 className="text-sm font-semibold text-light-on-surface">
                          {product.productName}
                        </h2>
                        <span className="text-xs font-mono text-light-outline shrink-0">
                          {product.sku}
                        </span>
                      </div>
                      <div className="flex items-center justify-between mt-2">
                        <span className="text-base font-bold text-brand-blue tabular-nums">
                          {formatCurrency(product.price, settings.currencySymbol)}
                        </span>
                        <StatusBadge
                          label={
                            outOfStock
                              ? 'Out of Stock'
                              : `${product.stockQty} in stock`
                          }
                          tone={
                            outOfStock
                              ? 'danger'
                              : product.stockQty <= product.minStockLevel
                                ? 'warning'
                                : 'success'
                          }
                        />
                      </div>
                    </div>

                    <Button
                      variant={outOfStock ? 'secondary' : 'primary'}
                      size="sm"
                      disabled={outOfStock || inCartQty >= product.stockQty}
                      onClick={() => addToCart(product)}
                      className="w-full"
                    >
                      <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>
                        {outOfStock
                          ? 'Unavailable'
                          : inCartQty > 0
                            ? `Add More (${inCartQty} in cart)`
                            : 'Add to Cart'}
                      </span>
                    </Button>
                  </article>
                );
              })}
            </div>
          </section>

          {/* Shopping Cart & Billing Summary */}
          <aside className="xl:col-span-5 bg-white border border-light-outline-variant rounded-md shadow-sm p-5 flex flex-col gap-4 sticky top-20">
            <div className="flex items-center justify-between pb-3 border-b border-light-outline-variant">
              <div className="flex items-center gap-2">
                <ShoppingBag className="w-5 h-5 text-brand-blue" aria-hidden="true" />
                <h2 className="text-base font-semibold text-light-on-surface">
                  Shopping Cart ({cartDetails.reduce((s, c) => s + c.quantity, 0)})
                </h2>
              </div>
              {cart.length > 0 && (
                <button
                  type="button"
                  onClick={() => setCart([])}
                  className="text-xs text-danger hover:underline font-medium"
                >
                  Clear Cart
                </button>
              )}
            </div>

            {cartDetails.length === 0 ? (
              <div className="py-10 text-center text-sm text-light-on-surface-variant">
                Select products on the left to start billing.
              </div>
            ) : (
              <div className="flex flex-col divide-y divide-light-outline-variant max-h-72 overflow-y-auto pr-1">
                {cartDetails.map(({ product, quantity }) => (
                  <div
                    key={product.productId}
                    className="py-3 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium text-light-on-surface truncate">
                        {product.productName}
                      </p>
                      <p className="text-xs text-light-on-surface-variant tabular-nums">
                        {formatCurrency(product.price, settings.currencySymbol)} × {quantity} ={' '}
                        <span className="font-semibold text-light-on-surface">
                          {formatCurrency(product.price * quantity, settings.currencySymbol)}
                        </span>
                      </p>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => updateCartQty(product.productId, quantity - 1)}
                        aria-label={`Decrease ${product.productName} quantity`}
                        className="w-7 h-7 rounded border border-light-outline-variant flex items-center justify-center hover:bg-light-surface-container"
                      >
                        <Minus className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                      <span className="w-7 text-center text-sm font-semibold tabular-nums">
                        {quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => updateCartQty(product.productId, quantity + 1)}
                        disabled={quantity >= product.stockQty}
                        aria-label={`Increase ${product.productName} quantity`}
                        className="w-7 h-7 rounded border border-light-outline-variant flex items-center justify-center hover:bg-light-surface-container disabled:opacity-40"
                      >
                        <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => updateCartQty(product.productId, 0)}
                        aria-label={`Remove ${product.productName}`}
                        className="p-1.5 rounded text-danger hover:bg-red-50 ml-1"
                      >
                        <Trash2 className="w-4 h-4" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-3 border-t border-light-outline-variant">
              <div>
                <label htmlFor="pos-customer" className="text-xs font-medium text-light-on-surface-variant">
                  Customer Name (Optional)
                </label>
                <input
                  id="pos-customer"
                  type="text"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Walk-in Customer"
                  className="mt-1 w-full rounded border border-light-outline-variant px-2.5 py-1.5 text-sm"
                />
              </div>
              <div>
                <label htmlFor="pos-payment" className="text-xs font-medium text-light-on-surface-variant">
                  Payment Status
                </label>
                <select
                  id="pos-payment"
                  value={paymentStatus}
                  onChange={(e) => setPaymentStatus(e.target.value as PaymentStatus)}
                  className="mt-1 w-full rounded border border-light-outline-variant px-2.5 py-1.5 text-sm bg-white"
                >
                  <option value="Paid">Paid</option>
                  <option value="Pending">Pending</option>
                  <option value="Partial">Partial</option>
                </select>
              </div>
              <div>
                <label htmlFor="pos-discount" className="text-xs font-medium text-light-on-surface-variant">
                  Discount ({settings.currencySymbol})
                </label>
                <input
                  id="pos-discount"
                  type="number"
                  min="0"
                  step="0.01"
                  value={discount}
                  onChange={(e) => setDiscount(e.target.value)}
                  className="mt-1 w-full rounded border border-light-outline-variant px-2.5 py-1.5 text-sm tabular-nums"
                />
              </div>
              <div>
                <label htmlFor="pos-tax" className="text-xs font-medium text-light-on-surface-variant">
                  Tax (%)
                </label>
                <input
                  id="pos-tax"
                  type="number"
                  min="0"
                  step="0.5"
                  value={taxPercent}
                  onChange={(e) => setTaxPercent(e.target.value)}
                  className="mt-1 w-full rounded border border-light-outline-variant px-2.5 py-1.5 text-sm tabular-nums"
                />
              </div>
            </div>

            <div className="bg-light-background rounded border border-light-outline-variant p-4 flex flex-col gap-1.5 text-sm">
              <div className="flex justify-between">
                <span className="text-light-on-surface-variant">Subtotal</span>
                <span className="tabular-nums font-medium">
                  {formatCurrency(totals.subtotal, settings.currencySymbol)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-light-on-surface-variant">Discount</span>
                <span className="tabular-nums text-danger">
                  -{formatCurrency(totals.discountAmount, settings.currencySymbol)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-light-on-surface-variant">Tax ({taxPercent || 0}%)</span>
                <span className="tabular-nums">
                  {formatCurrency(totals.taxAmount, settings.currencySymbol)}
                </span>
              </div>
              <div className="flex justify-between pt-2 mt-1 border-t border-light-outline-variant text-base font-bold">
                <span>Grand Total</span>
                <span className="tabular-nums text-brand-blue">
                  {formatCurrency(totals.grandTotal, settings.currencySymbol)}
                </span>
              </div>
            </div>

            <Button
              onClick={handleCheckout}
              disabled={cartDetails.length === 0 || submitting}
              className="w-full py-2.5"
            >
              <Receipt className="w-4 h-4" aria-hidden="true" />
              <span>{submitting ? 'Processing Sale...' : 'Save Sale & Generate Invoice'}</span>
            </Button>
          </aside>
        </div>
      ) : (
        <DataTable
          ariaLabel="Sales and billing history"
          columns={historyColumns}
          rows={visibleSales}
          rowKey={(s) => s.saleId}
          minWidthClass="min-w-[800px]"
        />
      )}

      <InvoicePrintModal sale={invoiceSale} onClose={() => setInvoiceSale(null)} />
    </div>
  );
}

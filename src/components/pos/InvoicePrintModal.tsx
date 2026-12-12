import { Printer } from 'lucide-react';
import { useAppState } from '../../context/AppStateContext';
import { Sale } from '../../types';
import { formatCurrency, formatDateTime } from '../../utils/formatters';
import { Button } from '../common/Button';
import { Modal } from '../common/Modal';

interface InvoicePrintModalProps {
  sale: Sale | null;
  onClose: () => void;
}

export function InvoicePrintModal({ sale, onClose }: InvoicePrintModalProps) {
  const { settings } = useAppState();

  return (
    <Modal open={Boolean(sale)} onClose={onClose} title="Sales Invoice" size="lg">
      {sale && (
        <div className="flex flex-col gap-5">
          <div className="print-invoice-area border border-light-outline-variant rounded-md p-6 bg-white text-light-on-surface">
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-4 border-b border-light-outline-variant">
              <div>
                <h2 className="text-xl font-bold text-light-on-surface">{settings.shopName}</h2>
                <p className="text-xs text-light-on-surface-variant mt-0.5">
                  {settings.branchName} · {settings.shopAddress}
                </p>
                <p className="text-xs text-light-on-surface-variant">Tel: {settings.shopPhone}</p>
              </div>
              <div className="sm:text-right">
                <p className="text-xs uppercase tracking-wider text-light-outline font-semibold">
                  Tax Invoice
                </p>
                <p className="text-sm font-mono font-bold text-brand-blue mt-0.5">
                  {sale.billNumber}
                </p>
                <p className="text-xs text-light-on-surface-variant mt-0.5 tabular-nums">
                  {formatDateTime(sale.saleDate)}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 py-3 text-xs border-b border-light-outline-variant">
              <div>
                <span className="text-light-outline">Customer:</span>{' '}
                <span className="font-medium">{sale.customerName || 'Walk-in Customer'}</span>
              </div>
              <div>
                <span className="text-light-outline">Cashier:</span>{' '}
                <span className="font-medium">{sale.staffName}</span>
              </div>
              <div>
                <span className="text-light-outline">Status:</span>{' '}
                <span className="font-semibold">{sale.paymentStatus}</span>
              </div>
            </div>

            <table className="w-full text-left border-collapse mt-4 text-sm">
              <thead>
                <tr className="border-b border-light-outline-variant text-xs text-light-on-surface-variant">
                  <th className="py-2 pr-3 font-semibold">Product</th>
                  <th className="py-2 px-3 font-semibold text-right">Qty</th>
                  <th className="py-2 px-3 font-semibold text-right">Unit Price</th>
                  <th className="py-2 pl-3 font-semibold text-right">Subtotal</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-light-outline-variant">
                {sale.items.map((item) => (
                  <tr key={item.saleItemId}>
                    <td className="py-2.5 pr-3 font-medium">{item.productName}</td>
                    <td className="py-2.5 px-3 text-right tabular-nums">{item.quantity}</td>
                    <td className="py-2.5 px-3 text-right tabular-nums">
                      {formatCurrency(item.unitPrice, settings.currencySymbol)}
                    </td>
                    <td className="py-2.5 pl-3 text-right tabular-nums font-medium">
                      {formatCurrency(item.quantity * item.unitPrice, settings.currencySymbol)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            <div className="mt-5 pt-4 border-t border-light-outline-variant flex flex-col items-end gap-1.5 text-sm">
              <div className="flex justify-between w-full sm:w-64">
                <span className="text-light-on-surface-variant">Subtotal</span>
                <span className="tabular-nums font-medium">
                  {formatCurrency(sale.subtotal, settings.currencySymbol)}
                </span>
              </div>
              <div className="flex justify-between w-full sm:w-64">
                <span className="text-light-on-surface-variant">Discount</span>
                <span className="tabular-nums text-danger">
                  -{formatCurrency(sale.discount, settings.currencySymbol)}
                </span>
              </div>
              <div className="flex justify-between w-full sm:w-64">
                <span className="text-light-on-surface-variant">Tax</span>
                <span className="tabular-nums">
                  {formatCurrency(sale.tax, settings.currencySymbol)}
                </span>
              </div>
              <div className="flex justify-between w-full sm:w-64 pt-2 border-t border-light-outline-variant text-base font-bold">
                <span>Grand Total</span>
                <span className="tabular-nums text-brand-blue">
                  {formatCurrency(sale.totalAmount, settings.currencySymbol)}
                </span>
              </div>
            </div>

            <p className="mt-6 text-center text-xs text-light-outline">
              Thank you for shopping with {settings.shopName}!
            </p>
          </div>

          <div className="flex items-center justify-end gap-3 no-print">
            <Button variant="secondary" onClick={onClose}>
              Close
            </Button>
            <Button onClick={() => window.print()}>
              <Printer className="w-4 h-4" aria-hidden="true" />
              <span>Print Invoice</span>
            </Button>
          </div>
        </div>
      )}
    </Modal>
  );
}

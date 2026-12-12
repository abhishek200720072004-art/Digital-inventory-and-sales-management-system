export interface CartLineInput {
  quantity: number;
  unitPrice: number;
}

export interface BillingTotals {
  subtotal: number;
  discountAmount: number;
  taxAmount: number;
  grandTotal: number;
}

export function roundMoney(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function calculateBillingTotals(
  items: CartLineInput[],
  discountInput: number,
  taxPercent: number,
): BillingTotals {
  const subtotal = roundMoney(
    items.reduce((sum, item) => sum + Math.max(0, item.quantity) * Math.max(0, item.unitPrice), 0),
  );
  const clampedDiscount = roundMoney(Math.min(subtotal, Math.max(0, discountInput || 0)));
  const taxableAmount = Math.max(0, subtotal - clampedDiscount);
  const safeTaxRate = Math.max(0, taxPercent || 0);
  const taxAmount = roundMoney((taxableAmount * safeTaxRate) / 100);
  const grandTotal = roundMoney(taxableAmount + taxAmount);

  return {
    subtotal,
    discountAmount: clampedDiscount,
    taxAmount,
    grandTotal,
  };
}

export function generateInvoiceNumber(existingCount: number, date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  const seq = String(existingCount + 1).padStart(4, '0');
  return `INV-${y}${m}${d}-${seq}`;
}

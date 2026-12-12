import { describe, expect, it } from 'vitest';
import { calculateBillingTotals, generateInvoiceNumber } from '../billing';

describe('billing helpers', () => {
  it('computes subtotal, discount, tax, and grand total accurately', () => {
    const totals = calculateBillingTotals(
      [
        { quantity: 2, unitPrice: 245 },
        { quantity: 3, unitPrice: 28 },
      ],
      24,
      5,
    );
    // subtotal = 490 + 84 = 574; after 24 discount = 550; 5% tax = 27.5; grandTotal = 577.5
    expect(totals.subtotal).toBe(574);
    expect(totals.discountAmount).toBe(24);
    expect(totals.taxAmount).toBe(27.5);
    expect(totals.grandTotal).toBe(577.5);
  });

  it('clamps discount to subtotal and rejects negative values', () => {
    const totals = calculateBillingTotals([{ quantity: 1, unitPrice: 100 }], 250, -5);
    expect(totals.discountAmount).toBe(100);
    expect(totals.taxAmount).toBe(0);
    expect(totals.grandTotal).toBe(0);
  });

  it('generates sequential formatted invoice numbers', () => {
    const inv = generateInvoiceNumber(4, new Date('2026-12-12T10:00:00Z'));
    expect(inv).toBe('INV-20261212-0005');
  });
});

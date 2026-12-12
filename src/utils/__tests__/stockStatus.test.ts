import { describe, expect, it } from 'vitest';
import { getProductStockStatus, isExpiredDate, isNearExpiryDate } from '../stockStatus';

describe('stockStatus helpers', () => {
  const ref = new Date('2026-12-12T12:00:00Z');

  it('detects out of stock and low stock thresholds', () => {
    expect(
      getProductStockStatus({ stockQty: 0, minStockLevel: 10, expiryDate: '2027-06-01' }, 15, ref),
    ).toBe('Out of Stock');
    expect(
      getProductStockStatus({ stockQty: 10, minStockLevel: 10, expiryDate: '2027-06-01' }, 15, ref),
    ).toBe('Low Stock');
    expect(
      getProductStockStatus({ stockQty: 25, minStockLevel: 10, expiryDate: '2027-06-01' }, 15, ref),
    ).toBe('In Stock');
  });

  it('detects expired and near-expiry dates correctly', () => {
    expect(isExpiredDate('2026-12-09', ref)).toBe(true);
    expect(isExpiredDate('2026-12-12', ref)).toBe(false);
    expect(isNearExpiryDate('2026-12-14', 15, ref)).toBe(true);
    expect(isNearExpiryDate('2027-02-01', 15, ref)).toBe(false);
    expect(
      getProductStockStatus({ stockQty: 18, minStockLevel: 15, expiryDate: '2026-12-14' }, 15, ref),
    ).toBe('Near Expiry');
    expect(
      getProductStockStatus({ stockQty: 9, minStockLevel: 10, expiryDate: '2026-12-09' }, 15, ref),
    ).toBe('Expired');
  });
});

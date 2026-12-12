import { describe, expect, it } from 'vitest';
import { buildSalesSeries } from '../analytics';

describe('buildSalesSeries', () => {
  const sampleSales = [
    { saleDate: '2026-11-24T12:10:00', totalAmount: 1317.75 },
    { saleDate: '2026-12-09T14:05:00', totalAmount: 1627.5 },
    { saleDate: '2026-12-11T17:20:00', totalAmount: 840 },
    { saleDate: '2026-12-12T08:40:00', totalAmount: 772.8 },
    { saleDate: '2026-12-12T10:15:00', totalAmount: 1417.5 },
  ];

  it('aggregates daily revenue and transaction counts', () => {
    const daily = buildSalesSeries(sampleSales, 'daily');
    expect(daily).toHaveLength(4);
    const dec12 = daily.find((d) => d.label === '12-12');
    expect(dec12?.transactions).toBe(2);
    expect(dec12?.revenue).toBe(Math.round(772.8 + 1417.5));
  });

  it('aggregates weekly and monthly totals purely from sales records', () => {
    const weekly = buildSalesSeries(sampleSales, 'weekly');
    expect(weekly.reduce((s, w) => s + w.transactions, 0)).toBe(5);

    const monthly = buildSalesSeries(sampleSales, 'monthly');
    expect(monthly).toHaveLength(2);
    expect(monthly[0].label).toContain('Nov');
    expect(monthly[1].label).toContain('Dec');
    expect(monthly[1].transactions).toBe(4);
  });
});

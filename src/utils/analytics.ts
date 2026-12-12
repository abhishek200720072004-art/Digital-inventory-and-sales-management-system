export interface SalesPoint {
  label: string;
  revenue: number;
  transactions: number;
}

function getWeekBucketLabel(isoDate: string): string {
  const d = new Date(isoDate);
  if (Number.isNaN(d.getTime())) return isoDate.slice(0, 10);
  const day = d.getDay();
  const diffToMonday = day === 0 ? -6 : 1 - day;
  const monday = new Date(d);
  monday.setDate(d.getDate() + diffToMonday);
  return `Wk ${monday.toISOString().slice(5, 10)}`;
}

export function buildSalesSeries(
  sales: { saleDate: string; totalAmount: number }[],
  period: 'daily' | 'weekly' | 'monthly',
): SalesPoint[] {
  const grouped = new Map<string, { revenue: number; transactions: number }>();

  for (const s of [...sales].sort(
    (a, b) => new Date(a.saleDate).getTime() - new Date(b.saleDate).getTime(),
  )) {
    let key: string;
    if (period === 'daily') {
      key = s.saleDate.slice(5, 10);
    } else if (period === 'weekly') {
      key = getWeekBucketLabel(s.saleDate);
    } else {
      const d = new Date(s.saleDate);
      key = Number.isNaN(d.getTime())
        ? s.saleDate.slice(0, 7)
        : d.toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
    }

    const cur = grouped.get(key) ?? { revenue: 0, transactions: 0 };
    cur.revenue += s.totalAmount;
    cur.transactions += 1;
    grouped.set(key, cur);
  }

  return Array.from(grouped.entries()).map(([label, vals]) => ({
    label,
    revenue: Math.round(vals.revenue),
    transactions: vals.transactions,
  }));
}

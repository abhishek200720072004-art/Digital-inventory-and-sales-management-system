import { StockStatus } from '../../types';

type BadgeTone = 'success' | 'warning' | 'danger' | 'neutral' | 'info';

const toneClasses: Record<BadgeTone, string> = {
  success: 'bg-success-container text-on-success-container',
  warning: 'bg-warning-container text-on-warning-container',
  danger: 'bg-light-error-container text-light-on-error-container',
  neutral: 'bg-slate-100 text-slate-700',
  info: 'bg-blue-100 text-blue-800',
};

const stockStatusTone: Record<StockStatus, BadgeTone> = {
  'In Stock': 'success',
  'Low Stock': 'warning',
  'Out of Stock': 'danger',
  'Near Expiry': 'danger',
  Expired: 'danger',
};

export function StatusBadge({
  label,
  tone,
}: {
  label: string;
  tone?: BadgeTone;
}) {
  const resolvedTone: BadgeTone =
    tone ?? (stockStatusTone[label as StockStatus] || 'neutral');

  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-sm text-xs font-semibold whitespace-nowrap ${toneClasses[resolvedTone]}`}
    >
      {label}
    </span>
  );
}

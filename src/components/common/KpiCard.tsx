import React from 'react';

type ValueTone = 'default' | 'warning' | 'danger' | 'success' | 'blue';

const toneText: Record<ValueTone, string> = {
  default: 'text-light-on-surface',
  warning: 'text-warning-text',
  danger: 'text-danger',
  success: 'text-success',
  blue: 'text-brand-blue',
};

interface KpiCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon?: React.ReactNode;
  tone?: ValueTone;
}

export function KpiCard({
  title,
  value,
  subtitle,
  icon,
  tone = 'default',
}: KpiCardProps) {
  return (
    <article className="h-full bg-white border border-light-outline-variant rounded-md p-5 shadow-sm flex flex-col justify-between gap-3">
      <div className="flex items-start justify-between gap-2">
        <h2 className="text-xs font-medium text-light-on-surface-variant">{title}</h2>
        {icon && (
          <div className="w-8 h-8 rounded bg-light-surface-container flex items-center justify-center text-light-on-surface-variant shrink-0">
            {icon}
          </div>
        )}
      </div>
      <div className="flex flex-col gap-1">
        <p className={`text-2xl font-bold tabular-nums tracking-tight ${toneText[tone]}`}>
          {value}
        </p>
        {subtitle && (
          <p className="text-xs text-light-outline">{subtitle}</p>
        )}
      </div>
    </article>
  );
}

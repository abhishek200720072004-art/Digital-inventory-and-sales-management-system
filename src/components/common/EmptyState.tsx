import React from 'react';
import { Inbox } from 'lucide-react';

interface EmptyStateProps {
  title: string;
  description: string;
  action?: React.ReactNode;
}

export function EmptyState({ title, description, action }: EmptyStateProps) {
  return (
    <div className="py-12 px-6 text-center flex flex-col items-center justify-center gap-3">
      <div className="w-11 h-11 rounded-full bg-light-surface-container text-light-on-surface-variant flex items-center justify-center">
        <Inbox className="w-5 h-5" aria-hidden="true" />
      </div>
      <div className="max-w-sm">
        <h3 className="text-sm font-semibold text-light-on-surface">{title}</h3>
        <p className="text-xs text-light-on-surface-variant mt-1">{description}</p>
      </div>
      {action && <div className="mt-1">{action}</div>}
    </div>
  );
}

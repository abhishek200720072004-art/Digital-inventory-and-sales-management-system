import React from 'react';
import { AlertCircle } from 'lucide-react';

interface FormFieldProps {
  id: string;
  label: string;
  required?: boolean;
  error?: string;
  hint?: string;
  children: React.ReactNode;
}

export function FormField({
  id,
  label,
  required,
  error,
  hint,
  children,
}: FormFieldProps) {
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="text-xs font-medium text-light-on-surface">
        {label}
        {required && <span className="text-danger ml-0.5">*</span>}
      </label>
      {hint && <p className="text-xs text-light-outline">{hint}</p>}
      {children}
      {error && (
        <p id={`${id}-error`} className="text-xs text-danger flex items-center gap-1 mt-0.5">
          <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </p>
      )}
    </div>
  );
}

export const inputClassName =
  'w-full rounded border border-light-outline-variant bg-white px-3 py-2 text-sm text-light-on-surface placeholder:text-light-outline focus:border-brand-blue focus:ring-1 focus:ring-brand-blue focus:outline-none';

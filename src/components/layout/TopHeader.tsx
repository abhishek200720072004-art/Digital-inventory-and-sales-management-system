import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, Menu, Plus, Search } from 'lucide-react';
import { useAppState } from '../../context/AppStateContext';

interface TopHeaderProps {
  onOpenMobileMenu: () => void;
  mobileMenuOpen: boolean;
}

export function TopHeader({ onOpenMobileMenu, mobileMenuOpen }: TopHeaderProps) {
  const navigate = useNavigate();
  const { alerts } = useAppState();
  const [globalQuery, setGlobalQuery] = useState('');

  const handleGlobalSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = globalQuery.trim();
    if (!q) return;
    navigate(`/inventory?q=${encodeURIComponent(q)}`);
  };

  return (
    <header className="sticky top-0 z-20 h-16 bg-white border-b border-light-outline-variant px-4 lg:px-6 flex items-center justify-between gap-4 no-print">
      <div className="flex items-center gap-3 flex-1 max-w-md">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Open navigation menu"
          aria-expanded={mobileMenuOpen}
          aria-controls="app-sidebar"
          className="lg:hidden inline-flex items-center justify-center w-10 h-10 rounded bg-white text-light-on-surface border border-light-outline-variant hover:bg-light-surface-container-low"
        >
          <Menu className="w-5 h-5" aria-hidden="true" />
        </button>

        <form onSubmit={handleGlobalSearch} className="relative flex items-center w-full">
          <label htmlFor="global-search" className="sr-only">
            Global product or SKU search
          </label>
          <Search
            className="w-4 h-4 text-light-on-surface-variant absolute left-3 pointer-events-none"
            aria-hidden="true"
          />
          <input
            id="global-search"
            type="search"
            value={globalQuery}
            onChange={(e) => setGlobalQuery(e.target.value)}
            placeholder="Search SKU, product, or press Enter..."
            className="w-full pl-9 pr-3 py-2 rounded bg-light-background border border-light-outline-variant text-sm text-light-on-surface placeholder:text-light-outline focus:bg-white focus:border-brand-blue focus:ring-1 focus:ring-brand-blue focus:outline-none"
          />
        </form>
      </div>

      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={() => navigate('/alerts')}
          aria-label={`View ${alerts.length} stock and expiry alerts`}
          className="relative inline-flex items-center justify-center w-10 h-10 rounded bg-white text-light-on-surface-variant border border-light-outline-variant hover:bg-light-surface-container-low transition-colors"
        >
          <Bell className="w-5 h-5" aria-hidden="true" />
          {alerts.length > 0 && (
            <span
              role="status"
              aria-label="Unread alerts"
              className="absolute top-2 right-2 inline-block w-2 h-2 rounded-full bg-danger ring-2 ring-white"
            />
          )}
        </button>

        <button
          type="button"
          onClick={() => navigate('/sales-billing')}
          className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded bg-brand-blue text-on-brand-blue text-sm font-medium hover:bg-brand-blue-hover transition-colors shadow-sm"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          <span className="hidden sm:inline">New Bill</span>
        </button>
      </div>
    </header>
  );
}

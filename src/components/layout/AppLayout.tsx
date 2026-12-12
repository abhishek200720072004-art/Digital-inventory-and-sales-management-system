import { useState } from 'react';
import { Outlet } from 'react-router-dom';
import { AlertCircle, RefreshCw } from 'lucide-react';
import { useAppState } from '../../context/AppStateContext';
import { Button } from '../common/Button';
import { Sidebar } from './Sidebar';
import { TopHeader } from './TopHeader';

export function AppLayout() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { syncError, refreshAllData } = useAppState();

  return (
    <div className="min-h-screen flex bg-light-background text-light-on-surface">
      <Sidebar mobileOpen={mobileOpen} onCloseMobile={() => setMobileOpen(false)} />

      <div className="flex-1 flex flex-col min-w-0">
        <TopHeader
          mobileMenuOpen={mobileOpen}
          onOpenMobileMenu={() => setMobileOpen(true)}
        />
        <main className="flex-1 p-4 lg:p-6 flex flex-col gap-6 max-w-[1440px] w-full mx-auto">
          {syncError && (
            <div
              role="alert"
              className="rounded border border-red-200 bg-light-error-container text-light-on-error-container px-4 py-3 text-sm flex items-center justify-between gap-3"
            >
              <div className="flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{syncError}</span>
              </div>
              <Button variant="secondary" size="sm" onClick={() => void refreshAllData()}>
                <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Retry</span>
              </Button>
            </div>
          )}
          <Outlet />
        </main>
      </div>
    </div>
  );
}

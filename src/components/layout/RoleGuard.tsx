import React from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import { useAppState } from '../../context/AppStateContext';
import { UserRole } from '../../types';
import { Button } from '../common/Button';

export function ProtectedRoute() {
  const { currentUser, isInitializing } = useAppState();
  if (isInitializing) {
    return (
      <div className="min-h-screen bg-light-background flex items-center justify-center p-6">
        <div className="bg-white border border-light-outline-variant rounded-md px-6 py-4 shadow-sm text-sm text-light-on-surface-variant">
          Restoring store session...
        </div>
      </div>
    );
  }
  if (!currentUser) {
    return <Navigate to="/login" replace />;
  }
  return <Outlet />;
}

export function RoleGuard({
  allowedRoles,
  children,
}: {
  allowedRoles: UserRole[];
  children: React.ReactNode;
}) {
  const { currentUser } = useAppState();
  if (!currentUser) return <Navigate to="/login" replace />;

  if (!allowedRoles.includes(currentUser.role)) {
    return (
      <div className="bg-white border border-light-outline-variant rounded-md p-8 max-w-lg mx-auto my-8 text-center shadow-sm flex flex-col items-center gap-3">
        <div className="w-12 h-12 rounded-full bg-light-error-container text-light-on-error-container flex items-center justify-center">
          <ShieldAlert className="w-6 h-6" aria-hidden="true" />
        </div>
        <h1 className="text-lg font-bold text-light-on-surface">Access Restricted</h1>
        <p className="text-sm text-light-on-surface-variant">
          Your current role (<span className="font-semibold capitalize">{currentUser.role}</span>)
          does not have permission to view this administrator section.
        </p>
        <Button
          variant="secondary"
          onClick={() => window.history.back()}
          className="mt-2"
        >
          Go Back
        </Button>
      </div>
    );
  }

  return <>{children}</>;
}

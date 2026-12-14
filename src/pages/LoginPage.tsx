import React, { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { AlertCircle, Box, Eye, EyeOff, Lock, LogIn, User as UserIcon } from 'lucide-react';
import { Button } from '../components/common/Button';
import { FormField, inputClassName } from '../components/common/FormField';
import { useAppState } from '../context/AppStateContext';

export function LoginPage() {
  const navigate = useNavigate();
  const { currentUser, login, settings, backendMode, isInitializing } = useAppState();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<{ identifier?: string; password?: string }>({});
  const [authError, setAuthError] = useState<string | null>(null);

  if (isInitializing) {
    return (
      <div className="min-h-screen bg-light-background flex items-center justify-center p-4">
        <div className="bg-white border border-light-outline-variant rounded-md px-6 py-4 shadow-sm text-sm text-light-on-surface-variant">
          Checking session...
        </div>
      </div>
    );
  }

  if (currentUser) {
    return (
      <Navigate
        to={currentUser.role === 'admin' ? '/admin/dashboard' : '/staff/dashboard'}
        replace
      />
    );
  }

  const validate = () => {
    const errs: { identifier?: string; password?: string } = {};
    if (!identifier.trim()) errs.identifier = 'Enter your username or email address.';
    if (!password) errs.password = 'Enter your password.';
    setFieldErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    if (!validate()) return;

    setSubmitting(true);
    try {
      const result = await login(identifier, password);
      if (!result.ok || !result.user) {
        setAuthError(result.error ?? 'Unable to sign in.');
        return;
      }

      navigate(
        result.user.role === 'admin' ? '/admin/dashboard' : '/staff/dashboard',
        { replace: true },
      );
    } finally {
      setSubmitting(false);
    }
  };

  const fillDemo = (email: string) => {
    setIdentifier(email);
    setPassword('password123');
    setFieldErrors({});
    setAuthError(null);
  };

  return (
    <div className="min-h-screen bg-light-background flex flex-col justify-center items-center p-4">
      <div className="w-full max-w-md bg-white border border-light-outline-variant rounded-md shadow-sm p-6 sm:p-8">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-10 h-10 rounded bg-brand-blue text-white flex items-center justify-center shrink-0">
            <Box className="w-5 h-5" aria-hidden="true" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-light-on-surface leading-tight">
              StockFlow
            </h1>
            <p className="text-xs text-light-on-surface-variant">
              {settings.shopName} · Digital Inventory &amp; Sales System
            </p>
          </div>
        </div>

        <div className="mb-5">
          <h2 className="text-lg font-semibold text-light-on-surface">Sign in to your account</h2>
          <p className="text-sm text-light-on-surface-variant mt-0.5">
            Enter your store credentials to access your dashboard.
          </p>
        </div>

        {authError && (
          <div
            role="alert"
            className="mb-4 rounded border border-red-200 bg-light-error-container text-light-on-error-container px-3.5 py-2.5 text-sm flex items-start gap-2"
          >
            <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" aria-hidden="true" />
            <span>{authError}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
          <FormField
            id="login-identifier"
            label="Username or Email"
            required
            error={fieldErrors.identifier}
          >
            <div className="relative flex items-center">
              <UserIcon
                className="w-4 h-4 text-light-outline absolute left-3 pointer-events-none"
                aria-hidden="true"
              />
              <input
                id="login-identifier"
                type="text"
                autoComplete="username"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder="admin@stockflow.in or admin"
                aria-invalid={Boolean(fieldErrors.identifier)}
                aria-describedby={fieldErrors.identifier ? 'login-identifier-error' : undefined}
                className={`${inputClassName} pl-9`}
              />
            </div>
          </FormField>

          <FormField
            id="login-password"
            label="Password"
            required
            error={fieldErrors.password}
          >
            <div className="relative flex items-center">
              <Lock
                className="w-4 h-4 text-light-outline absolute left-3 pointer-events-none"
                aria-hidden="true"
              />
              <input
                id="login-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                aria-invalid={Boolean(fieldErrors.password)}
                aria-describedby={fieldErrors.password ? 'login-password-error' : undefined}
                className={`${inputClassName} pl-9 pr-10`}
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-2.5 p-1 rounded text-light-outline hover:text-light-on-surface"
              >
                {showPassword ? (
                  <EyeOff className="w-4 h-4" aria-hidden="true" />
                ) : (
                  <Eye className="w-4 h-4" aria-hidden="true" />
                )}
              </button>
            </div>
          </FormField>

          <Button type="submit" disabled={submitting} className="w-full mt-1">
            <LogIn className="w-4 h-4" aria-hidden="true" />
            <span>{submitting ? 'Signing In...' : 'Sign In'}</span>
          </Button>
        </form>

        <div className="mt-6 pt-5 border-t border-light-outline-variant">
          <div className="flex items-center justify-between mb-2.5">
            <p className="text-xs font-medium text-light-on-surface-variant">
              Demo Credentials ({backendMode === 'mongodb' ? 'MongoDB API' : backendMode === 'supabase' ? 'Supabase Auth' : 'Local Demo Mode'})
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => fillDemo('admin@stockflow.in')}
              className="text-left p-2.5 rounded border border-light-outline-variant bg-light-background hover:bg-light-surface-container transition-colors"
            >
              <p className="text-xs font-semibold text-light-on-surface">Admin Demo</p>
              <p className="text-[11px] text-light-outline font-mono truncate">
                admin@stockflow.in
              </p>
            </button>
            <button
              type="button"
              onClick={() => fillDemo('staff@stockflow.in')}
              className="text-left p-2.5 rounded border border-light-outline-variant bg-light-background hover:bg-light-surface-container transition-colors"
            >
              <p className="text-xs font-semibold text-light-on-surface">Staff Demo</p>
              <p className="text-[11px] text-light-outline font-mono truncate">
                staff@stockflow.in
              </p>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

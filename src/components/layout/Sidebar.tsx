import React, { useEffect } from 'react';
import { NavLink } from 'react-router-dom';
import {
  AlertTriangle,
  BarChart3,
  Box,
  FolderTree,
  LayoutDashboard,
  LogOut,
  Package,
  Receipt,
  Settings,
  ShoppingCart,
  Store,
  Truck,
  Users,
  Warehouse,
  X,
} from 'lucide-react';
import { useAppState } from '../../context/AppStateContext';
import { UserRole } from '../../types';
import { getInitials } from '../../utils/formatters';

interface NavItem {
  to: string;
  label: string;
  icon: React.ReactNode;
  roles: UserRole[];
  badgeCount?: number;
}

interface SidebarProps {
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export function Sidebar({ mobileOpen, onCloseMobile }: SidebarProps) {
  const { currentUser, settings, alerts, logout } = useAppState();
  const role: UserRole = currentUser?.role ?? 'staff';

  useEffect(() => {
    if (!mobileOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCloseMobile();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileOpen, onCloseMobile]);

  const navItems: NavItem[] = [
    {
      to: role === 'admin' ? '/admin/dashboard' : '/staff/dashboard',
      label: 'Dashboard',
      icon: <LayoutDashboard className="w-5 h-5" aria-hidden="true" />,
      roles: ['admin', 'staff'],
    },
    {
      to: '/sales-billing',
      label: 'Sales & Billing',
      icon: <Receipt className="w-5 h-5" aria-hidden="true" />,
      roles: ['admin', 'staff'],
    },
    {
      to: '/products',
      label: 'Products',
      icon: <Package className="w-5 h-5" aria-hidden="true" />,
      roles: ['admin', 'staff'],
    },
    {
      to: '/categories',
      label: 'Categories',
      icon: <FolderTree className="w-5 h-5" aria-hidden="true" />,
      roles: ['admin'],
    },
    {
      to: '/inventory',
      label: 'Inventory',
      icon: <Warehouse className="w-5 h-5" aria-hidden="true" />,
      roles: ['admin', 'staff'],
    },
    {
      to: '/purchases',
      label: 'Purchases',
      icon: <ShoppingCart className="w-5 h-5" aria-hidden="true" />,
      roles: ['admin'],
    },
    {
      to: '/suppliers',
      label: 'Suppliers',
      icon: <Truck className="w-5 h-5" aria-hidden="true" />,
      roles: ['admin'],
    },
    {
      to: '/alerts',
      label: 'Alerts',
      icon: <AlertTriangle className="w-5 h-5" aria-hidden="true" />,
      roles: ['admin', 'staff'],
      badgeCount: alerts.length,
    },
    {
      to: '/reports',
      label: 'Reports',
      icon: <BarChart3 className="w-5 h-5" aria-hidden="true" />,
      roles: ['admin'],
    },
    {
      to: '/users',
      label: 'User Management',
      icon: <Users className="w-5 h-5" aria-hidden="true" />,
      roles: ['admin'],
    },
    {
      to: '/settings',
      label: 'Settings',
      icon: <Settings className="w-5 h-5" aria-hidden="true" />,
      roles: ['admin'],
    },
  ];

  const visibleItems = navItems.filter((item) => item.roles.includes(role));

  return (
    <>
      {mobileOpen && (
        <div
          className="fixed inset-0 bg-nav-rail/55 z-30 lg:hidden"
          onClick={onCloseMobile}
          aria-hidden="true"
        />
      )}

      <aside
        id="app-sidebar"
        aria-label="Sidebar navigation"
        className={`fixed inset-y-0 left-0 z-40 w-64 min-h-screen bg-nav-rail text-on-nav-rail flex flex-col justify-between transform transition-transform duration-200 ease-out lg:static lg:translate-x-0 shrink-0 no-print ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex flex-col overflow-y-auto">
          <div className="h-16 px-5 flex items-center justify-between border-b border-nav-rail-active shrink-0">
            <NavLink
              to={role === 'admin' ? '/admin/dashboard' : '/staff/dashboard'}
              onClick={onCloseMobile}
              className="flex items-center gap-3"
            >
              <div className="w-9 h-9 rounded bg-brand-blue text-on-brand-blue flex items-center justify-center shrink-0">
                <Box className="w-5 h-5" aria-hidden="true" />
              </div>
              <div className="flex flex-col">
                <span className="text-base font-semibold text-on-nav-rail leading-tight">
                  StockFlow
                </span>
                <span className="text-[11px] font-medium text-nav-rail-muted">
                  Retail ERP
                </span>
              </div>
            </NavLink>
            <button
              type="button"
              onClick={onCloseMobile}
              aria-label="Close navigation menu"
              className="lg:hidden p-1.5 rounded text-nav-rail-muted hover:text-on-nav-rail hover:bg-nav-rail-active"
            >
              <X className="w-5 h-5" aria-hidden="true" />
            </button>
          </div>

          <div className="px-4 pt-4 pb-2">
            <div className="px-3 py-2.5 rounded bg-nav-rail-active flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="text-xs font-medium text-on-nav-rail truncate">
                  {settings.shopName}
                </p>
                <p className="text-[11px] text-nav-rail-muted truncate">
                  {settings.branchName}
                </p>
              </div>
              <Store className="w-4 h-4 text-nav-rail-muted shrink-0" aria-hidden="true" />
            </div>
          </div>

          <nav aria-label="Main navigation" className="px-3 py-2 flex flex-col gap-1">
            {visibleItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={onCloseMobile}
                className={({ isActive }) =>
                  `flex items-center justify-between gap-3 px-3 py-2.5 rounded text-sm font-medium transition-colors duration-150 ${
                    isActive
                      ? 'bg-brand-blue text-on-brand-blue'
                      : 'text-nav-rail-muted hover:bg-nav-rail-active hover:text-on-nav-rail'
                  }`
                }
              >
                <div className="flex items-center gap-3 min-w-0">
                  {item.icon}
                  <span className="truncate">{item.label}</span>
                </div>
                {typeof item.badgeCount === 'number' && item.badgeCount > 0 && (
                  <span
                    role="status"
                    className="inline-flex items-center justify-center min-w-6 h-5 px-1.5 rounded-full bg-danger text-white text-[11px] font-semibold tabular-nums"
                  >
                    {item.badgeCount}
                  </span>
                )}
              </NavLink>
            ))}
          </nav>
        </div>

        <div className="p-4 border-t border-nav-rail-active flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-full bg-light-primary-container text-light-on-primary-container flex items-center justify-center text-xs font-semibold shrink-0">
              {getInitials(currentUser?.name ?? 'User')}
            </div>
            <div className="min-w-0">
              <p className="text-xs font-medium text-on-nav-rail truncate">
                {currentUser?.name ?? 'Guest'}
              </p>
              <p className="text-[11px] text-nav-rail-muted truncate capitalize">
                Store {currentUser?.role ?? 'staff'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={logout}
            title="Logout"
            aria-label="Logout"
            className="p-1.5 rounded text-nav-rail-muted hover:text-on-nav-rail hover:bg-nav-rail-active transition-colors"
          >
            <LogOut className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </aside>
    </>
  );
}

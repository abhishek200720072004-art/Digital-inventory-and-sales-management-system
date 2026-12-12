import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppLayout } from './components/layout/AppLayout';
import { ProtectedRoute, RoleGuard } from './components/layout/RoleGuard';
import { AppStateProvider, useAppState } from './context/AppStateContext';
import { AlertsPage } from './pages/AlertsPage';
import { CategoriesPage } from './pages/CategoriesPage';
import { InventoryPage } from './pages/InventoryPage';
import { LoginPage } from './pages/LoginPage';
import { ProductsPage } from './pages/ProductsPage';
import { PurchasesPage } from './pages/PurchasesPage';
import { ReportsPage } from './pages/ReportsPage';
import { SalesBillingPage } from './pages/SalesBillingPage';
import { SettingsPage } from './pages/SettingsPage';
import { SuppliersPage } from './pages/SuppliersPage';
import { UsersPage } from './pages/UsersPage';
import { AdminDashboardPage } from './pages/admin/AdminDashboardPage';
import { StaffDashboardPage } from './pages/staff/StaffDashboardPage';

function HomeRedirect() {
  const { currentUser } = useAppState();
  if (!currentUser) return <Navigate to="/login" replace />;
  return (
    <Navigate
      to={currentUser.role === 'admin' ? '/admin/dashboard' : '/staff/dashboard'}
      replace
    />
  );
}

export default function App() {
  return (
    <AppStateProvider>
      <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/" element={<HomeRedirect />} />

          <Route element={<ProtectedRoute />}>
            <Route element={<AppLayout />}>
              <Route
                path="/admin/dashboard"
                element={
                  <RoleGuard allowedRoles={['admin']}>
                    <AdminDashboardPage />
                  </RoleGuard>
                }
              />
              <Route
                path="/staff/dashboard"
                element={
                  <RoleGuard allowedRoles={['staff', 'admin']}>
                    <StaffDashboardPage />
                  </RoleGuard>
                }
              />
              <Route path="/products" element={<ProductsPage />} />
              <Route
                path="/categories"
                element={
                  <RoleGuard allowedRoles={['admin']}>
                    <CategoriesPage />
                  </RoleGuard>
                }
              />
              <Route path="/inventory" element={<InventoryPage />} />
              <Route path="/sales-billing" element={<SalesBillingPage />} />
              <Route
                path="/purchases"
                element={
                  <RoleGuard allowedRoles={['admin']}>
                    <PurchasesPage />
                  </RoleGuard>
                }
              />
              <Route
                path="/suppliers"
                element={
                  <RoleGuard allowedRoles={['admin']}>
                    <SuppliersPage />
                  </RoleGuard>
                }
              />
              <Route path="/alerts" element={<AlertsPage />} />
              <Route
                path="/reports"
                element={
                  <RoleGuard allowedRoles={['admin']}>
                    <ReportsPage />
                  </RoleGuard>
                }
              />
              <Route
                path="/users"
                element={
                  <RoleGuard allowedRoles={['admin']}>
                    <UsersPage />
                  </RoleGuard>
                }
              />
              <Route
                path="/settings"
                element={
                  <RoleGuard allowedRoles={['admin']}>
                    <SettingsPage />
                  </RoleGuard>
                }
              />
            </Route>
          </Route>

          <Route path="*" element={<HomeRedirect />} />
        </Routes>
      </BrowserRouter>
    </AppStateProvider>
  );
}

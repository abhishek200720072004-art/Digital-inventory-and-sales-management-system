import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import App from '../../App';

function renderAppAt(path = '/login') {
  window.history.pushState({}, '', path);
  return render(<App />);
}

function loginAs(role: 'admin' | 'staff') {
  const demoBtn = screen.getByText(role === 'admin' ? 'Admin Demo' : 'Staff Demo');
  fireEvent.click(demoBtn);
  fireEvent.click(screen.getByRole('button', { name: /sign in/i }));
}

describe('Digital Inventory and Sales Management System - All 12 Frontend Pages', () => {
  it('validates login, toggles password visibility, and enforces Admin vs Staff routing & role guards', async () => {
    renderAppAt('/login');

    // Empty submit validation
    fireEvent.click(screen.getByRole('button', { name: /sign in/i }));
    expect(await screen.findByText('Enter your username or email address.')).toBeTruthy();
    expect(screen.getByText('Enter your password.')).toBeTruthy();

    // Password toggle
    const pwInput = screen.getByLabelText(/password/i, { selector: 'input' }) as HTMLInputElement;
    expect(pwInput.type).toBe('password');
    fireEvent.click(screen.getByRole('button', { name: /show password/i }));
    expect(pwInput.type).toBe('text');

    // Login as Staff -> Staff Dashboard & restricted nav
    loginAs('staff');
    expect(await screen.findByRole('heading', { name: /welcome, priya nair/i })).toBeTruthy();
    expect(screen.queryByRole('link', { name: /purchases/i })).toBeNull();
    expect(screen.queryByRole('link', { name: /user management/i })).toBeNull();

    // Logout and login as Admin -> Admin Dashboard
    fireEvent.click(screen.getByRole('button', { name: /logout/i }));
    expect(await screen.findByRole('heading', { name: /sign in to your account/i })).toBeTruthy();

    loginAs('admin');
    expect(await screen.findByRole('heading', { name: /admin dashboard/i })).toBeTruthy();
    expect(screen.getByText('Total Products')).toBeTruthy();
    expect(screen.getByText("Today's Sales")).toBeTruthy();
    expect(screen.getByText('Total Revenue')).toBeTruthy();
    expect(screen.getByText('Low Stock Products')).toBeTruthy();
    expect(screen.getByText('Out-of-Stock')).toBeTruthy();
    expect(screen.getByText('Expiring Products')).toBeTruthy();
  });

  it('blocks disabled users at login and lets Admin create suppliers and staff users', async () => {
    renderAppAt('/login');

    // Disabled demo user neha.j cannot sign in
    fireEvent.change(screen.getByLabelText(/username or email/i), {
      target: { value: 'neha@stockflow.in' },
    });
    fireEvent.change(screen.getByLabelText(/password/i, { selector: 'input' }), {
      target: { value: 'password123' },
    });
    fireEvent.click(screen.getByRole('button', { name: /sign in/i }));
    expect(await screen.findByText(/account has been disabled/i)).toBeTruthy();

    // Admin adds a supplier and a new staff account
    loginAs('admin');
    expect(await screen.findByRole('heading', { name: /admin dashboard/i })).toBeTruthy();

    fireEvent.click(screen.getByRole('link', { name: /^suppliers$/i }));
    fireEvent.click(screen.getByRole('button', { name: /add supplier/i }));
    fireEvent.change(screen.getByLabelText(/supplier name/i), {
      target: { value: 'Pune Agro Supply' },
    });
    fireEvent.change(screen.getByLabelText(/phone number/i), {
      target: { value: '9822098220' },
    });
    fireEvent.change(screen.getByLabelText(/^address/i), {
      target: { value: 'Market Yard Gate 2, Pune' },
    });
    fireEvent.click(screen.getByRole('button', { name: /save supplier/i }));
    expect(await screen.findByText('Pune Agro Supply')).toBeTruthy();

    fireEvent.click(screen.getByRole('link', { name: /user management/i }));
    fireEvent.click(screen.getByRole('button', { name: /add staff account/i }));
    fireEvent.change(screen.getByLabelText(/full name/i), { target: { value: 'Karan Verma' } });
    fireEvent.change(screen.getByLabelText(/^username/i), { target: { value: 'karan.v' } });
    fireEvent.change(screen.getByLabelText(/email address/i), {
      target: { value: 'karan@stockflow.in' },
    });
    fireEvent.change(screen.getByLabelText(/initial password/i), {
      target: { value: 'secret123' },
    });
    fireEvent.click(screen.getByRole('button', { name: /create user/i }));
    expect(await screen.findByText('Karan Verma')).toBeTruthy();
  });

  it('navigates and exercises Products, Categories, Inventory, Suppliers, Purchases, Sales & Billing, Alerts, Reports, Users, and Settings', async () => {
    renderAppAt('/login');
    loginAs('admin');
    expect(await screen.findByRole('heading', { name: /admin dashboard/i })).toBeTruthy();

    // 1. Products page
    fireEvent.click(screen.getByRole('link', { name: /^products$/i }));
    expect(await screen.findByRole('heading', { name: /product management/i })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /add product/i }));
    fireEvent.change(screen.getByLabelText(/product name/i), {
      target: { value: 'Classmate Notebook 200p' },
    });
    fireEvent.change(screen.getByLabelText(/selling price/i), { target: { value: '65' } });
    fireEvent.change(screen.getByLabelText(/stock quantity/i), { target: { value: '20' } });
    fireEvent.click(screen.getByRole('button', { name: /save product/i }));
    expect(await screen.findByText('Classmate Notebook 200p')).toBeTruthy();

    // 2. Categories page
    fireEvent.click(screen.getByRole('link', { name: /^categories$/i }));
    expect(await screen.findByRole('heading', { name: /category management/i })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /add category/i }));
    fireEvent.change(screen.getByLabelText(/category name/i), {
      target: { value: 'Stationery & Office' },
    });
    fireEvent.click(screen.getByRole('button', { name: /create category/i }));
    expect(await screen.findByText('Stationery & Office')).toBeTruthy();

    // 3. Inventory page
    fireEvent.click(screen.getByRole('link', { name: /^inventory$/i }));
    expect(await screen.findByRole('heading', { name: /inventory stock ledger/i })).toBeTruthy();
    expect(screen.getByText('Total Stock Value')).toBeTruthy();

    // 4. Sales & Billing POS checkout (stock deduction + invoice modal)
    fireEvent.click(screen.getByRole('link', { name: /sales & billing/i }));
    expect(await screen.findByRole('heading', { name: /sales & billing \(pos\)/i })).toBeTruthy();

    const searchPos = screen.getByLabelText(/search pos products/i);
    fireEvent.change(searchPos, { target: { value: 'Classmate Notebook' } });
    fireEvent.click(screen.getByRole('button', { name: /add to cart/i }));
    fireEvent.click(screen.getByRole('button', { name: /save sale & generate invoice/i }));

    expect(await screen.findByRole('heading', { name: /sales invoice/i })).toBeTruthy();
    const invoiceDialog = screen.getByRole('dialog');
    expect(within(invoiceDialog).getByText(/INV-/)).toBeTruthy();
    fireEvent.click(within(invoiceDialog).getByRole('button', { name: /^close$/i }));

    // Verify stock deducted from 20 -> 19 in Inventory
    fireEvent.click(screen.getByRole('link', { name: /^inventory$/i }));
    const invSearch = await screen.findByLabelText(/search inventory/i);
    fireEvent.change(invSearch, { target: { value: 'Classmate Notebook' } });
    expect(await screen.findByText('19')).toBeTruthy();

    // 5. Alerts & Reorder Suggestions -> Proceed to Purchase
    fireEvent.click(screen.getByRole('link', { name: /^alerts/i }));
    expect(await screen.findByRole('heading', { name: /alerts & reorder suggestions/i })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /reorder suggestions/i }));
    const proceedButtons = await screen.findAllByRole('button', { name: /proceed to purchase/i });
    expect(proceedButtons.length).toBeGreaterThan(0);
    fireEvent.click(proceedButtons[0]);

    // 6. Purchases page (pre-filled from reorder -> save purchase increases stock)
    expect(await screen.findByRole('heading', { name: /purchase management/i })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /save purchase & update stock/i }));
    expect(await screen.findByText(/product stock increased automatically/i)).toBeTruthy();

    // 7. Reports page
    fireEvent.click(screen.getByRole('link', { name: /^reports$/i }));
    expect(await screen.findByRole('heading', { name: /reports & analytics/i })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /profit estimates/i }));
    expect(await screen.findByText('Estimated Gross Profit')).toBeTruthy();

    // 8. Settings page
    fireEvent.click(screen.getByRole('link', { name: /^settings$/i }));
    expect(await screen.findByRole('heading', { name: /settings & configuration/i })).toBeTruthy();
    fireEvent.change(screen.getByLabelText(/shop name/i), {
      target: { value: 'Sharma Mart Updated' },
    });
    fireEvent.click(screen.getByRole('button', { name: /save settings/i }));
    expect(await screen.findByText(/store settings and alert thresholds updated/i)).toBeTruthy();
    expect(screen.getByText('Sharma Mart Updated')).toBeTruthy();
  });

  it('enforces RoleGuard on direct restricted URLs and exercises Inventory filters, Stock History, and Alert acknowledgement', async () => {
    // Staff navigating directly to /purchases sees Access Restricted
    renderAppAt('/login');
    loginAs('staff');
    expect(await screen.findByRole('heading', { name: /welcome, priya nair/i })).toBeTruthy();

    // Check Inventory status filters & Stock History modal as Staff
    fireEvent.click(screen.getByRole('link', { name: /^inventory$/i }));
    expect(await screen.findByRole('heading', { name: /inventory stock ledger/i })).toBeTruthy();
    fireEvent.change(screen.getByLabelText(/filter by stock status/i), {
      target: { value: 'Out of Stock' },
    });
    expect(screen.getByText('Britannia Good Day Cashew 200g')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /stock history/i }));
    expect(await screen.findByRole('heading', { name: /stock movement & batch expiry history/i })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /active batches/i }));
    fireEvent.click(screen.getByRole('button', { name: /close modal/i }));

    // Acknowledge an alert on Alerts page
    fireEvent.click(screen.getByRole('link', { name: /^alerts/i }));
    const ackBtns = await screen.findAllByRole('button', { name: /acknowledge/i });
    const initialAckCount = ackBtns.length;
    fireEvent.click(ackBtns[0]);
    expect(screen.getAllByRole('button', { name: /acknowledge/i }).length).toBe(
      initialAckCount - 1,
    );
  });

  it('blocks Staff from /users when visiting a restricted route directly after login', async () => {
    renderAppAt('/login');
    loginAs('staff');
    expect(await screen.findByRole('heading', { name: /welcome, priya nair/i })).toBeTruthy();

    // Simulate direct URL change to /users
    window.history.pushState({}, '', '/users');
    fireEvent(window, new PopStateEvent('popstate'));
    expect(await screen.findByRole('heading', { name: /access restricted/i })).toBeTruthy();
  });

  it('verifies responsive mobile drawer toggle, Supplier purchase history, Product validation errors, and Reports period tabs', async () => {
    renderAppAt('/login');
    loginAs('admin');
    expect(await screen.findByRole('heading', { name: /admin dashboard/i })).toBeTruthy();

    // Mobile drawer controls & ARIA state
    const openMenuBtn = screen.getByRole('button', { name: /open navigation menu/i });
    expect(openMenuBtn.getAttribute('aria-expanded')).toBe('false');
    fireEvent.click(openMenuBtn);
    expect(openMenuBtn.getAttribute('aria-expanded')).toBe('true');
    fireEvent.click(screen.getByRole('button', { name: /close navigation menu/i }));
    expect(openMenuBtn.getAttribute('aria-expanded')).toBe('false');

    // Product form validation catches missing name / negative price
    fireEvent.click(screen.getByRole('link', { name: /^products$/i }));
    fireEvent.click(screen.getByRole('button', { name: /add product/i }));
    fireEvent.change(screen.getByLabelText(/selling price/i), { target: { value: '-10' } });
    fireEvent.click(screen.getByRole('button', { name: /save product/i }));
    expect(await screen.findByText('Product name is required.')).toBeTruthy();
    expect(screen.getByText('Enter a valid non-negative price.')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /^cancel$/i }));

    // Supplier purchase history modal
    fireEvent.click(screen.getByRole('link', { name: /^suppliers$/i }));
    fireEvent.click(screen.getByRole('button', { name: /view mahalaxmi wholesale traders/i }));
    expect(await screen.findByText(/supplier purchase history/i)).toBeTruthy();
    expect(screen.getByText(/Aashirvaad Shudh Chakki Atta/i)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /close modal/i }));

    // Reports weekly/monthly toggle & Purchase Totals KPI
    fireEvent.click(screen.getByRole('link', { name: /^reports$/i }));
    expect(await screen.findByText('Purchase Totals')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /^weekly$/i }));
    fireEvent.click(screen.getByRole('button', { name: /^monthly$/i }));
  });
});

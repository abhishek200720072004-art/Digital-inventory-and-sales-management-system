import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import App from '../../App';

const sessionMap = new Map<string, string>();
const localMap = new Map<string, string>();

function installBrowserStorageMock() {
  Object.defineProperty(window, 'sessionStorage', {
    configurable: true,
    value: {
      getItem: (k: string) => sessionMap.get(k) ?? null,
      setItem: (k: string, v: string) => {
        sessionMap.set(k, v);
      },
      removeItem: (k: string) => {
        sessionMap.delete(k);
      },
    },
  });
  Object.defineProperty(window, 'localStorage', {
    configurable: true,
    value: {
      getItem: (k: string) => localMap.get(k) ?? null,
      setItem: (k: string, v: string) => {
        localMap.set(k, v);
      },
      removeItem: (k: string) => {
        localMap.delete(k);
      },
    },
  });
}

const adminProfile = {
  userId: 'u-admin',
  name: 'Rajesh Sharma',
  username: 'admin',
  email: 'admin@stockflow.in',
  role: 'admin',
  isActive: true,
  createdAt: '2026-12-29T00:00:00.000Z',
};

function createBackendFetchMock() {
  return vi.fn(async (input: RequestInfo | URL) => {
    const url = String(input);
    if (url.endsWith('/auth/login')) {
      return new Response(JSON.stringify({ token: 'jwt-live-session', user: adminProfile }), {
        status: 200,
      });
    }
    if (url.endsWith('/auth/me')) {
      return new Response(JSON.stringify({ user: adminProfile }), { status: 200 });
    }
    if (url.endsWith('/auth/logout')) {
      return new Response(JSON.stringify({ ok: true }), { status: 200 });
    }
    if (url.endsWith('/settings')) {
      return new Response(
        JSON.stringify({
          shopName: 'Sharma Supermart',
          branchName: 'Pune Main Branch',
          shopAddress: 'MG Road',
          shopPhone: '+91 98230 45120',
          nearExpiryDays: 15,
          defaultTaxPercent: 5,
          currencySymbol: '₹',
        }),
        { status: 200 },
      );
    }
    if (url.endsWith('/users')) {
      return new Response(JSON.stringify([adminProfile]), { status: 200 });
    }
    if (url.endsWith('/categories')) {
      return new Response(
        JSON.stringify([{ categoryId: 'c1', categoryName: 'Grocery', description: '' }]),
        { status: 200 },
      );
    }
    if (url.endsWith('/products')) {
      return new Response(
        JSON.stringify([
          {
            productId: 'p1',
            sku: 'SKU-1',
            categoryId: 'c1',
            productName: 'Atta 5kg',
            price: 245,
            costPrice: 200,
            stockQty: 14,
            minStockLevel: 5,
            reorderQty: 20,
            expiryDate: null,
          },
        ]),
        { status: 200 },
      );
    }
    return new Response(JSON.stringify([]), { status: 200 });
  });
}

describe('MongoDB Frontend Auth Session Lifecycle & Dashboard Integration', () => {
  beforeEach(() => {
    sessionMap.clear();
    localMap.clear();
    installBrowserStorageMock();
    vi.stubEnv('VITE_API_URL', 'http://localhost:5000/api');
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('logs in via MongoDB API, renders live dashboard totals, restores session on refresh, and clears on logout', async () => {
    const fetchMock = createBackendFetchMock();
    vi.stubGlobal('fetch', fetchMock);

    window.history.pushState({}, '', '/login');
    const firstRender = render(<App />);

    fireEvent.change(screen.getByLabelText(/username or email/i), {
      target: { value: 'admin@stockflow.in' },
    });
    fireEvent.change(screen.getByLabelText(/password/i, { selector: 'input' }), {
      target: { value: 'strong-pass' },
    });
    fireEvent.click(screen.getByRole('button', { name: /sign in/i }));

    expect(await screen.findByRole('heading', { name: /admin dashboard/i })).toBeTruthy();
    expect(await screen.findByText(/1 categories · 14 in stock/i)).toBeTruthy();
    expect(sessionMap.get('stockflow_mongo_token')).toBe('jwt-live-session');

    // Simulate page refresh by unmounting and remounting <App /> with token still in sessionStorage
    firstRender.unmount();
    window.history.pushState({}, '', '/admin/dashboard');
    render(<App />);

    expect(await screen.findByRole('heading', { name: /admin dashboard/i })).toBeTruthy();
    expect(fetchMock).toHaveBeenCalledWith(
      'http://localhost:5000/api/auth/me',
      expect.objectContaining({ credentials: 'include' }),
    );

    // Logout clears sessionStorage and hits POST /api/auth/logout
    fireEvent.click(screen.getByRole('button', { name: /logout/i }));
    expect(await screen.findByRole('heading', { name: /sign in to your account/i })).toBeTruthy();
    expect(sessionMap.get('stockflow_mongo_token')).toBeUndefined();
    expect(fetchMock).toHaveBeenCalledWith(
      'http://localhost:5000/api/auth/logout',
      expect.objectContaining({ method: 'POST', credentials: 'include' }),
    );
  });
});

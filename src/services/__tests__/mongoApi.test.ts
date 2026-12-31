import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const sessionMap = new Map<string, string>();
const legacyLocalMap = new Map<string, string>();
const makeStorage = (map: Map<string, string>) => ({
  getItem: (key: string) => map.get(key) ?? null,
  setItem: (key: string, value: string) => {
    map.set(key, value);
  },
  removeItem: (key: string) => {
    map.delete(key);
  },
});

describe('MongoDB frontend REST client & service wrappers', () => {
  beforeEach(() => {
    vi.resetModules();
    sessionMap.clear();
    legacyLocalMap.clear();
    vi.stubEnv('VITE_API_URL', 'http://localhost:5000/api/');
    vi.stubGlobal('window', {
      sessionStorage: makeStorage(sessionMap),
      localStorage: makeStorage(legacyLocalMap),
    });
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('logs in via /auth/login, stores JWT token, and injects Authorization header', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          token: 'jwt-abc-123',
          user: {
            userId: 'u1',
            name: 'Rajesh Sharma',
            username: 'admin',
            email: 'admin@stockflow.in',
            role: 'admin',
            isActive: true,
            createdAt: '2026-12-14T00:00:00.000Z',
          },
        }),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          user: {
            userId: 'u1',
            name: 'Rajesh Sharma',
            username: 'admin',
            email: 'admin@stockflow.in',
            role: 'admin',
            isActive: true,
            createdAt: '2026-12-14T00:00:00.000Z',
          },
        }),
      });
    vi.stubGlobal('fetch', fetchMock);

    const {
      getStoredMongoToken,
      isMongoApiConfigured,
      setUnauthorizedHandler,
    } = await import('../../lib/mongoApiClient');
    const { mongoGetMe, mongoLogin, mongoLogout } = await import('../mongoApi');

    expect(isMongoApiConfigured).toBe(true);

    const loginRes = await mongoLogin('admin', 'password123');
    expect(loginRes.token).toBe('jwt-abc-123');
    expect(getStoredMongoToken()).toBe('jwt-abc-123');
    expect(legacyLocalMap.size).toBe(0);
    expect(fetchMock).toHaveBeenNthCalledWith(
      1,
      'http://localhost:5000/api/auth/login',
      expect.objectContaining({
        method: 'POST',
        credentials: 'include',
      }),
    );

    const me = await mongoGetMe();
    expect(me.username).toBe('admin');

    const [, secondCallOpts] = fetchMock.mock.calls[1];
    const headers = secondCallOpts.headers as Headers;
    expect(headers.get('Authorization')).toBe('Bearer jwt-abc-123');
    expect(secondCallOpts.credentials).toBe('include');

    // Verify 401 unauthorized handler clears token and notifies session state
    const onUnauth = vi.fn();
    setUnauthorizedHandler(onUnauth);
    fetchMock.mockResolvedValueOnce({
      ok: false,
      status: 401,
      json: async () => ({ error: 'Invalid or expired authentication token.' }),
    });
    await expect(mongoGetMe()).rejects.toThrow('Invalid or expired authentication token.');
    expect(onUnauth).toHaveBeenCalledTimes(1);
    expect(getStoredMongoToken()).toBeNull();

    // Verify logout calls /auth/logout and clears session token
    fetchMock.mockResolvedValueOnce({ ok: true, json: async () => ({ ok: true }) });
    await mongoLogout();
    expect(fetchMock).toHaveBeenLastCalledWith(
      'http://localhost:5000/api/auth/logout',
      expect.objectContaining({ method: 'POST', credentials: 'include' }),
    );
    expect(getStoredMongoToken()).toBeNull();
  });

  it('propagates backend API error messages on non-2xx responses', async () => {
    const fetchMock = vi.fn().mockResolvedValueOnce({
      ok: false,
      status: 409,
      json: async () => ({ error: 'Insufficient stock for Tata Salt Iodized 1kg.' }),
    });
    vi.stubGlobal('fetch', fetchMock);

    const { mongoProcessSale } = await import('../mongoApi');

    await expect(
      mongoProcessSale({
        items: [{ productId: 'p2', quantity: 99 }],
        discount: 0,
        taxPercent: 5,
        paymentStatus: 'Paid',
      }),
    ).rejects.toThrow('Insufficient stock for Tata Salt Iodized 1kg.');
  });

  it('calls CRUD, purchase, report, user, and settings endpoints with expected payloads', async () => {
    sessionMap.set('stockflow_mongo_token', 'tok-admin');
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => [],
    });
    vi.stubGlobal('fetch', fetchMock);

    const {
      mongoCreateCategory,
      mongoGetSalesSummary,
      mongoMarkNotificationRead,
      mongoRecordPurchase,
      mongoSaveSettings,
      mongoToggleUserStatus,
    } = await import('../mongoApi');

    await mongoCreateCategory({ categoryName: 'Beverages', description: 'Drinks' });
    expect(fetchMock).toHaveBeenLastCalledWith(
      'http://localhost:5000/api/categories',
      expect.objectContaining({ method: 'POST' }),
    );

    await mongoRecordPurchase({
      supplierId: 'sup1',
      purchaseDate: '2026-12-14',
      items: [{ productId: 'p1', quantity: 5, costPrice: 100, expiryDate: null }],
    });
    expect(fetchMock).toHaveBeenLastCalledWith(
      'http://localhost:5000/api/purchases',
      expect.objectContaining({ method: 'POST' }),
    );

    await mongoMarkNotificationRead('notif-1');
    expect(fetchMock).toHaveBeenLastCalledWith(
      'http://localhost:5000/api/alerts/notifications/notif-1/read',
      expect.objectContaining({ method: 'PATCH' }),
    );

    await mongoGetSalesSummary('2026-12-01', '2026-12-14');
    expect(fetchMock).toHaveBeenLastCalledWith(
      'http://localhost:5000/api/reports/sales-summary?from=2026-12-01&to=2026-12-14',
      expect.any(Object),
    );

    await mongoToggleUserStatus('u2', false);
    expect(fetchMock).toHaveBeenLastCalledWith(
      'http://localhost:5000/api/users/u2/toggle-status',
      expect.objectContaining({ method: 'PATCH', body: JSON.stringify({ isActive: false }) }),
    );

    await mongoSaveSettings({
      shopName: 'Sharma Supermart',
      branchName: 'Main',
      shopAddress: 'Pune',
      shopPhone: '+91 98230 45120',
      nearExpiryDays: 15,
      defaultTaxPercent: 5,
      currencySymbol: '₹',
    });
    expect(fetchMock).toHaveBeenLastCalledWith(
      'http://localhost:5000/api/settings',
      expect.objectContaining({ method: 'PUT' }),
    );
  });
});

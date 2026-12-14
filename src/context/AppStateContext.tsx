import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  INITIAL_CATEGORIES,
  INITIAL_PRODUCTS,
  INITIAL_PURCHASES,
  INITIAL_SALES,
  INITIAL_SETTINGS,
  INITIAL_SUPPLIERS,
  INITIAL_USERS,
  MockCredentialAccount,
} from '../data/mockData';
import {
  getStoredMongoToken,
  isMongoApiConfigured,
  setStoredMongoToken,
} from '../lib/mongoApiClient';
import { getSupabaseClient, isSupabaseConfigured } from '../lib/supabaseClient';
import {
  getReorderSuggestionsRpc,
  listActiveNotifications,
  markNotificationReadRpc,
} from '../services/alertService';
import { fetchCurrentProfile, signInWithIdentifier, signOutSession } from '../services/authService';
import {
  createCategory,
  deleteCategory,
  listCategories,
  updateCategory,
} from '../services/categoryService';
import { listActiveBatches, listStockMovements } from '../services/inventoryService';
import {
  mongoCreateCategory,
  mongoCreateProduct,
  mongoCreateSupplier,
  mongoCreateUser,
  mongoDeleteCategory,
  mongoDeleteProduct,
  mongoDeleteSupplier,
  mongoGetMe,
  mongoGetReorderSuggestions,
  mongoGetSettings,
  mongoListBatches,
  mongoListCategories,
  mongoListMovements,
  mongoListNotifications,
  mongoListProducts,
  mongoListPurchases,
  mongoListSales,
  mongoListSuppliers,
  mongoListUsers,
  mongoLogin,
  mongoMarkNotificationRead,
  mongoProcessSale,
  mongoRecordPurchase,
  mongoSaveSettings,
  mongoToggleUserStatus,
  mongoUpdateCategory,
  mongoUpdateProduct,
  mongoUpdateSupplier,
  mongoUpdateUser,
} from '../services/mongoApi';
import {
  createProduct,
  deleteProduct,
  listProducts,
  updateProduct,
} from '../services/productService';
import { listPurchases, recordPurchaseRpc } from '../services/purchaseService';
import { listSales, processSaleRpc } from '../services/salesService';
import { fetchStoreSettings, saveStoreSettings } from '../services/settingsService';
import {
  createSupplier,
  deleteSupplier,
  listSuppliers,
  updateSupplier,
} from '../services/supplierService';
import {
  createUserViaEdge,
  listUsers,
  toggleUserStatusViaEdge,
  updateUserViaEdge,
} from '../services/userService';
import {
  AlertItem,
  Category,
  DbNotification,
  PaymentStatus,
  Product,
  ProductBatch,
  Purchase,
  PurchaseItem,
  ReorderSuggestion,
  Sale,
  SaleItem,
  StockMovement,
  StoreSettings,
  Supplier,
  User,
  UserRole,
} from '../types';
import { calculateBillingTotals, generateInvoiceNumber, roundMoney } from '../utils/billing';
import { buildAlertsList, buildReorderSuggestions } from '../utils/stockStatus';

export interface LoginResult {
  ok: boolean;
  user?: User;
  error?: string;
}

export interface ActionResult<T = void> {
  ok: boolean;
  data?: T;
  error?: string;
}

export interface CreateSalePayload {
  items: { productId: string; quantity: number }[];
  discount: number;
  taxPercent: number;
  customerName?: string;
  customerPhone?: string;
  paymentStatus: PaymentStatus;
}

export interface CreatePurchasePayload {
  supplierId: string;
  purchaseDate: string;
  items: {
    productId: string;
    quantity: number;
    costPrice: number;
    expiryDate: string | null;
  }[];
}

export type BackendMode = 'mongodb' | 'supabase' | 'demo';

interface AppStateContextValue {
  backendMode: BackendMode;
  isInitializing: boolean;
  syncError: string | null;
  currentUser: User | null;
  users: User[];
  categories: Category[];
  products: Product[];
  batches: ProductBatch[];
  suppliers: Supplier[];
  purchases: Purchase[];
  sales: Sale[];
  settings: StoreSettings;
  alerts: AlertItem[];
  notifications: DbNotification[];
  reorderSuggestions: ReorderSuggestion[];
  stockMovements: StockMovement[];
  refreshAllData: () => Promise<void>;
  login: (identifier: string, password: string) => Promise<LoginResult>;
  logout: () => Promise<void>;
  addCategory: (input: Omit<Category, 'categoryId'>) => Promise<ActionResult<Category>>;
  updateCategory: (
    categoryId: string,
    input: Omit<Category, 'categoryId'>,
  ) => Promise<ActionResult>;
  deleteCategory: (categoryId: string) => Promise<ActionResult>;
  addProduct: (input: Omit<Product, 'productId'>) => Promise<ActionResult<Product>>;
  updateProduct: (
    productId: string,
    input: Omit<Product, 'productId'>,
  ) => Promise<ActionResult>;
  deleteProduct: (productId: string) => Promise<ActionResult>;
  addSupplier: (input: Omit<Supplier, 'supplierId'>) => Promise<ActionResult<Supplier>>;
  updateSupplier: (
    supplierId: string,
    input: Omit<Supplier, 'supplierId'>,
  ) => Promise<ActionResult>;
  deleteSupplier: (supplierId: string) => Promise<ActionResult>;
  recordPurchase: (payload: CreatePurchasePayload) => Promise<ActionResult<Purchase>>;
  completeSale: (payload: CreateSalePayload) => Promise<ActionResult<Sale>>;
  markNotificationRead: (notificationId: string) => Promise<void>;
  addUser: (input: {
    name: string;
    username: string;
    email: string;
    password: string;
    role: UserRole;
  }) => Promise<ActionResult<User>>;
  updateUser: (
    userId: string,
    input: { name: string; username: string; email: string; role: UserRole },
  ) => Promise<ActionResult>;
  toggleUserStatus: (userId: string) => Promise<ActionResult>;
  updateSettings: (next: StoreSettings) => Promise<ActionResult>;
}

const AppStateContext = createContext<AppStateContextValue | null>(null);

function stripPassword(account: MockCredentialAccount): User {
  const { password: _pw, ...user } = account;
  return user;
}

function toErrorMessage(err: unknown, fallback: string): string {
  return err instanceof Error ? err.message : fallback;
}

export function AppStateProvider({ children }: { children: React.ReactNode }) {
  const backendMode: BackendMode = isMongoApiConfigured
    ? 'mongodb'
    : isSupabaseConfigured
      ? 'supabase'
      : 'demo';
  const isRemote = backendMode !== 'demo';

  const [isInitializing, setIsInitializing] = useState(isRemote);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [accounts, setAccounts] = useState<MockCredentialAccount[]>(INITIAL_USERS);
  const [demoUserId, setDemoUserId] = useState<string | null>(null);
  const [remoteUser, setRemoteUser] = useState<User | null>(null);
  const [remoteUsers, setRemoteUsers] = useState<User[]>([]);

  const [categories, setCategories] = useState<Category[]>(isRemote ? [] : INITIAL_CATEGORIES);
  const [products, setProducts] = useState<Product[]>(isRemote ? [] : INITIAL_PRODUCTS);
  const [batches, setBatches] = useState<ProductBatch[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>(isRemote ? [] : INITIAL_SUPPLIERS);
  const [purchases, setPurchases] = useState<Purchase[]>(isRemote ? [] : INITIAL_PURCHASES);
  const [sales, setSales] = useState<Sale[]>(isRemote ? [] : INITIAL_SALES);
  const [settings, setSettings] = useState<StoreSettings>(INITIAL_SETTINGS);
  const [remoteMovements, setRemoteMovements] = useState<StockMovement[]>([]);
  const [remoteNotifications, setRemoteNotifications] = useState<DbNotification[]>([]);
  const [remoteReorderSuggestions, setRemoteReorderSuggestions] = useState<ReorderSuggestion[]>([]);
  const [readMockNotificationIds, setReadMockNotificationIds] = useState<Set<string>>(
    () => new Set(),
  );

  const users = useMemo(
    () => (isRemote ? remoteUsers : accounts.map(stripPassword)),
    [isRemote, remoteUsers, accounts],
  );

  const currentUser = useMemo(
    () =>
      isRemote
        ? remoteUser
        : users.find((u) => u.userId === demoUserId) ?? null,
    [isRemote, remoteUser, users, demoUserId],
  );

  const loadRemoteData = useCallback(
    async (profile: User) => {
      setSyncError(null);
      try {
        const isAdmin = profile.role === 'admin';

        if (backendMode === 'mongodb') {
          const [
            cats,
            prods,
            activeBatches,
            salesList,
            movementsList,
            notifList,
            reorderList,
            storeCfg,
            sups,
            purs,
            usersList,
          ] = await Promise.all([
            mongoListCategories(),
            mongoListProducts(),
            mongoListBatches(),
            mongoListSales(),
            mongoListMovements(),
            mongoListNotifications(),
            mongoGetReorderSuggestions(),
            mongoGetSettings().catch(() => INITIAL_SETTINGS),
            isAdmin ? mongoListSuppliers() : Promise.resolve<Supplier[]>([]),
            isAdmin ? mongoListPurchases() : Promise.resolve<Purchase[]>([]),
            isAdmin ? mongoListUsers() : Promise.resolve<User[]>([profile]),
          ]);

          setCategories(cats);
          setProducts(prods);
          setBatches(activeBatches);
          setSales(salesList);
          setRemoteMovements(movementsList);
          setRemoteNotifications(notifList);
          setRemoteReorderSuggestions(reorderList);
          setSettings(storeCfg);
          setSuppliers(sups);
          setPurchases(purs);
          setRemoteUsers(usersList);
          return;
        }

        const [
          cats,
          prods,
          activeBatches,
          salesList,
          movementsList,
          notifList,
          reorderList,
          storeCfg,
          sups,
          purs,
          usersList,
        ] = await Promise.all([
          listCategories(),
          listProducts(),
          listActiveBatches(),
          listSales(),
          listStockMovements(),
          listActiveNotifications(),
          getReorderSuggestionsRpc(),
          fetchStoreSettings().catch(() => INITIAL_SETTINGS),
          isAdmin ? listSuppliers() : Promise.resolve<Supplier[]>([]),
          isAdmin ? listPurchases() : Promise.resolve<Purchase[]>([]),
          isAdmin ? listUsers() : Promise.resolve<User[]>([profile]),
        ]);

        setCategories(cats);
        setProducts(prods);
        setBatches(activeBatches);
        setSales(salesList);
        setRemoteMovements(movementsList);
        setRemoteNotifications(notifList);
        setRemoteReorderSuggestions(reorderList);
        setSettings(storeCfg);
        setSuppliers(sups);
        setPurchases(purs);
        setRemoteUsers(usersList);
      } catch (err) {
        setSyncError(toErrorMessage(err, 'Failed to sync data from backend.'));
      }
    },
    [backendMode],
  );

  const refreshAllData = useCallback(async () => {
    if (!isRemote || !remoteUser) return;
    await loadRemoteData(remoteUser);
  }, [isRemote, remoteUser, loadRemoteData]);

  useEffect(() => {
    if (backendMode === 'demo') {
      setIsInitializing(false);
      return;
    }

    let mounted = true;

    if (backendMode === 'mongodb') {
      const bootstrapMongo = async () => {
        try {
          const token = getStoredMongoToken();
          if (token) {
            const profile = await mongoGetMe();
            if (!mounted) return;
            setRemoteUser(profile);
            await loadRemoteData(profile);
          }
        } catch {
          setStoredMongoToken(null);
          if (mounted) setRemoteUser(null);
        } finally {
          if (mounted) setIsInitializing(false);
        }
      };
      bootstrapMongo();
      return () => {
        mounted = false;
      };
    }

    const supabase = getSupabaseClient();
    const bootstrapSession = async () => {
      try {
        const {
          data: { session },
        } = await supabase.auth.getSession();

        if (!mounted) return;
        if (session?.user) {
          const profile = await fetchCurrentProfile(session.user.id);
          if (profile && profile.isActive) {
            setRemoteUser(profile);
            await loadRemoteData(profile);
          } else {
            await supabase.auth.signOut();
            setRemoteUser(null);
          }
        }
      } finally {
        if (mounted) setIsInitializing(false);
      }
    };

    bootstrapSession();

    const { data: sub } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'SIGNED_OUT') {
        setRemoteUser(null);
      }
    });

    const channel = supabase
      .channel('stockflow-products-sync')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'products' },
        () => {
          listProducts()
            .then((prods) => {
              if (mounted) setProducts(prods);
            })
            .catch(() => {});
        },
      )
      .subscribe();

    return () => {
      mounted = false;
      sub.subscription.unsubscribe();
      supabase.removeChannel(channel);
    };
  }, [backendMode, loadRemoteData]);

  const alerts = useMemo(
    () => buildAlertsList(products, categories, settings.nearExpiryDays),
    [products, categories, settings.nearExpiryDays],
  );

  const notifications = useMemo<DbNotification[]>(() => {
    if (isRemote) return remoteNotifications;
    return alerts.map((a) => ({
      notificationId: a.id,
      productId: a.productId,
      productName: a.productName,
      alertType: a.type,
      severity: a.severity,
      message: `${a.productName}: ${a.recommendedAction}`,
      isRead: readMockNotificationIds.has(a.id),
      isResolved: false,
      createdAt: new Date().toISOString(),
    }));
  }, [isRemote, remoteNotifications, alerts, readMockNotificationIds]);

  const reorderSuggestions = useMemo(
    () =>
      isRemote
        ? remoteReorderSuggestions
        : buildReorderSuggestions(products, categories, sales),
    [isRemote, remoteReorderSuggestions, products, categories, sales],
  );

  const stockMovements = useMemo<StockMovement[]>(() => {
    if (isRemote) return remoteMovements;
    const list: StockMovement[] = [];
    for (const p of purchases) {
      for (const item of p.items) {
        list.push({
          id: `mv-pur-${item.purchaseItemId}`,
          date: p.purchaseDate,
          productId: item.productId,
          productName: item.productName,
          type: 'Purchase',
          reference: p.supplierName,
          quantityChange: item.quantity,
        });
      }
    }
    for (const s of sales) {
      for (const item of s.items) {
        list.push({
          id: `mv-sal-${item.saleItemId}`,
          date: s.saleDate,
          productId: item.productId,
          productName: item.productName,
          type: 'Sale',
          reference: s.billNumber,
          quantityChange: -item.quantity,
        });
      }
    }
    return list.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }, [isRemote, remoteMovements, purchases, sales]);

  const login = async (identifier: string, password: string): Promise<LoginResult> => {
    if (backendMode === 'mongodb') {
      try {
        const res = await mongoLogin(identifier, password);
        setRemoteUser(res.user);
        await loadRemoteData(res.user);
        return { ok: true, user: res.user };
      } catch (err) {
        return { ok: false, error: toErrorMessage(err, 'Authentication failed.') };
      }
    }

    if (backendMode === 'supabase') {
      try {
        const res = await signInWithIdentifier(identifier, password);
        if (!res.user) {
          return { ok: false, error: res.error ?? 'Unable to sign in.' };
        }
        setRemoteUser(res.user);
        await loadRemoteData(res.user);
        return { ok: true, user: res.user };
      } catch (err) {
        return { ok: false, error: toErrorMessage(err, 'Authentication failed.') };
      }
    }

    const normalized = identifier.trim().toLowerCase();
    const match = accounts.find(
      (a) => a.username.toLowerCase() === normalized || a.email.toLowerCase() === normalized,
    );
    if (!match || match.password !== password) {
      return { ok: false, error: 'Invalid username/email or password.' };
    }
    if (!match.isActive) {
      return {
        ok: false,
        error: 'This account has been disabled. Please contact your store administrator.',
      };
    }
    setDemoUserId(match.userId);
    return { ok: true, user: stripPassword(match) };
  };

  const logout = async () => {
    if (backendMode === 'mongodb') {
      setStoredMongoToken(null);
      setRemoteUser(null);
      return;
    }
    if (backendMode === 'supabase') {
      await signOutSession();
      setRemoteUser(null);
      return;
    }
    setDemoUserId(null);
  };

  const addCategory = async (
    input: Omit<Category, 'categoryId'>,
  ): Promise<ActionResult<Category>> => {
    const trimmed = input.categoryName.trim();
    if (!trimmed) return { ok: false, error: 'Category name is required.' };

    if (backendMode === 'mongodb') {
      try {
        const created = await mongoCreateCategory(input);
        setCategories((prev) => [...prev, created]);
        return { ok: true, data: created };
      } catch (err) {
        return { ok: false, error: toErrorMessage(err, 'Failed to create category.') };
      }
    }

    if (backendMode === 'supabase') {
      try {
        const created = await createCategory(input);
        setCategories((prev) => [...prev, created]);
        return { ok: true, data: created };
      } catch (err) {
        return { ok: false, error: toErrorMessage(err, 'Failed to create category.') };
      }
    }

    if (categories.some((c) => c.categoryName.toLowerCase() === trimmed.toLowerCase())) {
      return { ok: false, error: 'A category with this name already exists.' };
    }
    const created: Category = {
      categoryId: `cat-${Date.now()}`,
      categoryName: trimmed,
      description: input.description?.trim() ?? '',
    };
    setCategories((prev) => [...prev, created]);
    return { ok: true, data: created };
  };

  const updateCategoryAction = async (
    categoryId: string,
    input: Omit<Category, 'categoryId'>,
  ): Promise<ActionResult> => {
    const trimmed = input.categoryName.trim();
    if (!trimmed) return { ok: false, error: 'Category name is required.' };

    if (backendMode === 'mongodb') {
      try {
        const updated = await mongoUpdateCategory(categoryId, input);
        setCategories((prev) => prev.map((c) => (c.categoryId === categoryId ? updated : c)));
        return { ok: true };
      } catch (err) {
        return { ok: false, error: toErrorMessage(err, 'Failed to update category.') };
      }
    }

    if (backendMode === 'supabase') {
      try {
        const updated = await updateCategory(categoryId, input);
        setCategories((prev) => prev.map((c) => (c.categoryId === categoryId ? updated : c)));
        return { ok: true };
      } catch (err) {
        return { ok: false, error: toErrorMessage(err, 'Failed to update category.') };
      }
    }

    if (
      categories.some(
        (c) => c.categoryId !== categoryId && c.categoryName.toLowerCase() === trimmed.toLowerCase(),
      )
    ) {
      return { ok: false, error: 'Another category already uses this name.' };
    }
    setCategories((prev) =>
      prev.map((c) =>
        c.categoryId === categoryId
          ? { ...c, categoryName: trimmed, description: input.description?.trim() ?? '' }
          : c,
      ),
    );
    return { ok: true };
  };

  const deleteCategoryAction = async (categoryId: string): Promise<ActionResult> => {
    if (backendMode === 'mongodb') {
      try {
        await mongoDeleteCategory(categoryId);
        setCategories((prev) => prev.filter((c) => c.categoryId !== categoryId));
        return { ok: true };
      } catch (err) {
        return { ok: false, error: toErrorMessage(err, 'Failed to delete category.') };
      }
    }

    if (backendMode === 'supabase') {
      try {
        await deleteCategory(categoryId);
        setCategories((prev) => prev.filter((c) => c.categoryId !== categoryId));
        return { ok: true };
      } catch (err) {
        return { ok: false, error: toErrorMessage(err, 'Failed to delete category.') };
      }
    }

    if (products.some((p) => p.categoryId === categoryId)) {
      return {
        ok: false,
        error: 'Cannot delete a category that still has products assigned to it.',
      };
    }
    setCategories((prev) => prev.filter((c) => c.categoryId !== categoryId));
    return { ok: true };
  };

  const addProductAction = async (
    input: Omit<Product, 'productId'>,
  ): Promise<ActionResult<Product>> => {
    if (!input.productName.trim()) return { ok: false, error: 'Product name is required.' };
    if (input.price < 0 || input.costPrice < 0) {
      return { ok: false, error: 'Prices cannot be negative.' };
    }
    if (input.stockQty < 0 || input.minStockLevel < 0 || input.reorderQty < 0) {
      return { ok: false, error: 'Quantities cannot be negative.' };
    }

    if (backendMode === 'mongodb') {
      try {
        const created = await mongoCreateProduct(input);
        setProducts((prev) => [created, ...prev]);
        await refreshAllData();
        return { ok: true, data: created };
      } catch (err) {
        return { ok: false, error: toErrorMessage(err, 'Failed to add product.') };
      }
    }

    if (backendMode === 'supabase') {
      try {
        const created = await createProduct(input);
        setProducts((prev) => [created, ...prev]);
        await refreshAllData();
        return { ok: true, data: created };
      } catch (err) {
        return { ok: false, error: toErrorMessage(err, 'Failed to add product.') };
      }
    }

    const created: Product = {
      ...input,
      productId: `prod-${Date.now()}`,
      sku: input.sku.trim() || `SKU-${Math.floor(1000 + Math.random() * 9000)}`,
      productName: input.productName.trim(),
    };
    setProducts((prev) => [created, ...prev]);
    return { ok: true, data: created };
  };

  const updateProductAction = async (
    productId: string,
    input: Omit<Product, 'productId'>,
  ): Promise<ActionResult> => {
    if (!input.productName.trim()) return { ok: false, error: 'Product name is required.' };
    if (input.price < 0 || input.costPrice < 0 || input.stockQty < 0) {
      return { ok: false, error: 'Values cannot be negative.' };
    }

    if (backendMode === 'mongodb') {
      try {
        const updated = await mongoUpdateProduct(productId, input);
        setProducts((prev) => prev.map((p) => (p.productId === productId ? updated : p)));
        await refreshAllData();
        return { ok: true };
      } catch (err) {
        return { ok: false, error: toErrorMessage(err, 'Failed to update product.') };
      }
    }

    if (backendMode === 'supabase') {
      try {
        const updated = await updateProduct(productId, input);
        setProducts((prev) => prev.map((p) => (p.productId === productId ? updated : p)));
        await refreshAllData();
        return { ok: true };
      } catch (err) {
        return { ok: false, error: toErrorMessage(err, 'Failed to update product.') };
      }
    }

    setProducts((prev) =>
      prev.map((p) => (p.productId === productId ? { ...input, productId } : p)),
    );
    return { ok: true };
  };

  const deleteProductAction = async (productId: string): Promise<ActionResult> => {
    if (backendMode === 'mongodb') {
      try {
        await mongoDeleteProduct(productId);
        setProducts((prev) => prev.filter((p) => p.productId !== productId));
        return { ok: true };
      } catch (err) {
        return { ok: false, error: toErrorMessage(err, 'Failed to delete product.') };
      }
    }

    if (backendMode === 'supabase') {
      try {
        await deleteProduct(productId);
        setProducts((prev) => prev.filter((p) => p.productId !== productId));
        return { ok: true };
      } catch (err) {
        return { ok: false, error: toErrorMessage(err, 'Failed to delete product.') };
      }
    }

    const usedInSale = sales.some((s) => s.items.some((i) => i.productId === productId));
    const usedInPurchase = purchases.some((p) => p.items.some((i) => i.productId === productId));
    if (usedInSale || usedInPurchase) {
      return {
        ok: false,
        error: 'Cannot delete a product linked to existing sales or purchase records.',
      };
    }
    setProducts((prev) => prev.filter((p) => p.productId !== productId));
    return { ok: true };
  };

  const addSupplierAction = async (
    input: Omit<Supplier, 'supplierId'>,
  ): Promise<ActionResult<Supplier>> => {
    if (!input.supplierName.trim() || !input.phone.trim()) {
      return { ok: false, error: 'Supplier name and phone number are required.' };
    }

    if (backendMode === 'mongodb') {
      try {
        const created = await mongoCreateSupplier(input);
        setSuppliers((prev) => [created, ...prev]);
        return { ok: true, data: created };
      } catch (err) {
        return { ok: false, error: toErrorMessage(err, 'Failed to add supplier.') };
      }
    }

    if (backendMode === 'supabase') {
      try {
        const created = await createSupplier(input);
        setSuppliers((prev) => [created, ...prev]);
        return { ok: true, data: created };
      } catch (err) {
        return { ok: false, error: toErrorMessage(err, 'Failed to add supplier.') };
      }
    }

    const created: Supplier = {
      ...input,
      supplierId: `sup-${Date.now()}`,
      supplierName: input.supplierName.trim(),
      phone: input.phone.trim(),
      address: input.address.trim(),
      email: input.email?.trim(),
    };
    setSuppliers((prev) => [created, ...prev]);
    return { ok: true, data: created };
  };

  const updateSupplierAction = async (
    supplierId: string,
    input: Omit<Supplier, 'supplierId'>,
  ): Promise<ActionResult> => {
    if (!input.supplierName.trim() || !input.phone.trim()) {
      return { ok: false, error: 'Supplier name and phone number are required.' };
    }

    if (backendMode === 'mongodb') {
      try {
        const updated = await mongoUpdateSupplier(supplierId, input);
        setSuppliers((prev) => prev.map((s) => (s.supplierId === supplierId ? updated : s)));
        return { ok: true };
      } catch (err) {
        return { ok: false, error: toErrorMessage(err, 'Failed to update supplier.') };
      }
    }

    if (backendMode === 'supabase') {
      try {
        const updated = await updateSupplier(supplierId, input);
        setSuppliers((prev) => prev.map((s) => (s.supplierId === supplierId ? updated : s)));
        return { ok: true };
      } catch (err) {
        return { ok: false, error: toErrorMessage(err, 'Failed to update supplier.') };
      }
    }

    setSuppliers((prev) =>
      prev.map((s) => (s.supplierId === supplierId ? { ...input, supplierId } : s)),
    );
    return { ok: true };
  };

  const deleteSupplierAction = async (supplierId: string): Promise<ActionResult> => {
    if (backendMode === 'mongodb') {
      try {
        await mongoDeleteSupplier(supplierId);
        setSuppliers((prev) => prev.filter((s) => s.supplierId !== supplierId));
        return { ok: true };
      } catch (err) {
        return { ok: false, error: toErrorMessage(err, 'Failed to delete supplier.') };
      }
    }

    if (backendMode === 'supabase') {
      try {
        await deleteSupplier(supplierId);
        setSuppliers((prev) => prev.filter((s) => s.supplierId !== supplierId));
        return { ok: true };
      } catch (err) {
        return { ok: false, error: toErrorMessage(err, 'Failed to delete supplier.') };
      }
    }

    if (purchases.some((p) => p.supplierId === supplierId)) {
      return {
        ok: false,
        error: 'Cannot delete a supplier with recorded purchase history.',
      };
    }
    setSuppliers((prev) => prev.filter((s) => s.supplierId !== supplierId));
    return { ok: true };
  };

  const recordPurchase = async (
    payload: CreatePurchasePayload,
  ): Promise<ActionResult<Purchase>> => {
    if (backendMode === 'mongodb') {
      try {
        const created = await mongoRecordPurchase(payload);
        setPurchases((prev) => [created, ...prev]);
        await refreshAllData();
        return { ok: true, data: created };
      } catch (err) {
        return { ok: false, error: toErrorMessage(err, 'Failed to record purchase.') };
      }
    }

    if (backendMode === 'supabase') {
      try {
        const created = await recordPurchaseRpc(payload);
        setPurchases((prev) => [created, ...prev]);
        await refreshAllData();
        return { ok: true, data: created };
      } catch (err) {
        return { ok: false, error: toErrorMessage(err, 'Failed to record purchase.') };
      }
    }

    const supplier = suppliers.find((s) => s.supplierId === payload.supplierId);
    if (!supplier) return { ok: false, error: 'Please select a valid supplier.' };
    if (payload.items.length === 0) {
      return { ok: false, error: 'Add at least one product to record a purchase.' };
    }
    for (const line of payload.items) {
      if (!Number.isInteger(line.quantity) || line.quantity <= 0) {
        return { ok: false, error: 'Purchase quantity must be a positive whole number.' };
      }
      if (line.costPrice < 0) {
        return { ok: false, error: 'Cost price cannot be negative.' };
      }
    }

    const purchaseId = `pur-${Date.now()}`;
    const purchaseItems: PurchaseItem[] = payload.items.map((line, idx) => {
      const prod = products.find((p) => p.productId === line.productId);
      return {
        purchaseItemId: `pi-${Date.now()}-${idx}`,
        purchaseId,
        productId: line.productId,
        productName: prod?.productName ?? 'Unknown Product',
        quantity: line.quantity,
        costPrice: roundMoney(line.costPrice),
        expiryDate: line.expiryDate || null,
      };
    });

    const totalCost = roundMoney(
      purchaseItems.reduce((sum, item) => sum + item.quantity * item.costPrice, 0),
    );

    const created: Purchase = {
      purchaseId,
      supplierId: supplier.supplierId,
      supplierName: supplier.supplierName,
      purchaseDate: payload.purchaseDate,
      totalCost,
      items: purchaseItems,
    };

    setPurchases((prev) => [created, ...prev]);
    setProducts((prev) =>
      prev.map((prod) => {
        const matchingLines = purchaseItems.filter((i) => i.productId === prod.productId);
        if (matchingLines.length === 0) return prod;
        const addedQty = matchingLines.reduce((sum, l) => sum + l.quantity, 0);
        const latestLine = matchingLines[matchingLines.length - 1];
        const candidateExpiries = [
          prod.expiryDate,
          ...matchingLines.map((l) => l.expiryDate),
        ].filter((d): d is string => Boolean(d));
        candidateExpiries.sort();
        return {
          ...prod,
          stockQty: prod.stockQty + addedQty,
          costPrice: latestLine.costPrice,
          expiryDate: candidateExpiries[0] ?? prod.expiryDate,
        };
      }),
    );

    return { ok: true, data: created };
  };

  const completeSale = async (payload: CreateSalePayload): Promise<ActionResult<Sale>> => {
    if (!currentUser) return { ok: false, error: 'You must be logged in to complete a sale.' };
    if (payload.items.length === 0) {
      return { ok: false, error: 'Cart is empty. Add at least one product before checkout.' };
    }

    if (backendMode === 'mongodb') {
      try {
        const created = await mongoProcessSale(payload);
        setSales((prev) => [created, ...prev]);
        await refreshAllData();
        return { ok: true, data: created };
      } catch (err) {
        return { ok: false, error: toErrorMessage(err, 'Failed to complete sale.') };
      }
    }

    if (backendMode === 'supabase') {
      try {
        const created = await processSaleRpc(payload);
        setSales((prev) => [created, ...prev]);
        await refreshAllData();
        return { ok: true, data: created };
      } catch (err) {
        return { ok: false, error: toErrorMessage(err, 'Failed to complete sale.') };
      }
    }

    const saleItemsInput: { product: Product; quantity: number }[] = [];
    for (const line of payload.items) {
      const prod = products.find((p) => p.productId === line.productId);
      if (!prod) return { ok: false, error: 'Selected product no longer exists.' };
      if (!Number.isInteger(line.quantity) || line.quantity <= 0) {
        return { ok: false, error: `Invalid quantity for ${prod.productName}.` };
      }
      if (line.quantity > prod.stockQty) {
        return {
          ok: false,
          error: `Insufficient stock for ${prod.productName}. Available: ${prod.stockQty}.`,
        };
      }
      saleItemsInput.push({ product: prod, quantity: line.quantity });
    }

    const totals = calculateBillingTotals(
      saleItemsInput.map((s) => ({ quantity: s.quantity, unitPrice: s.product.price })),
      payload.discount,
      payload.taxPercent,
    );

    const saleId = `sale-${Date.now()}`;
    const billNumber = generateInvoiceNumber(sales.length);
    const saleItems: SaleItem[] = saleItemsInput.map((entry, idx) => ({
      saleItemId: `si-${Date.now()}-${idx}`,
      saleId,
      productId: entry.product.productId,
      productName: entry.product.productName,
      quantity: entry.quantity,
      unitPrice: entry.product.price,
      costPriceSnapshot: entry.product.costPrice,
    }));

    const created: Sale = {
      saleId,
      userId: currentUser.userId,
      staffName: currentUser.name,
      billNumber,
      saleDate: new Date().toISOString(),
      customerName: payload.customerName?.trim() || 'Walk-in Customer',
      customerPhone: payload.customerPhone?.trim() || undefined,
      paymentStatus: payload.paymentStatus,
      subtotal: totals.subtotal,
      discount: totals.discountAmount,
      tax: totals.taxAmount,
      totalAmount: totals.grandTotal,
      items: saleItems,
    };

    setSales((prev) => [created, ...prev]);
    setProducts((prev) =>
      prev.map((prod) => {
        const line = saleItemsInput.find((s) => s.product.productId === prod.productId);
        if (!line) return prod;
        return { ...prod, stockQty: Math.max(0, prod.stockQty - line.quantity) };
      }),
    );

    return { ok: true, data: created };
  };

  const markNotificationRead = async (notificationId: string) => {
    if (backendMode === 'mongodb') {
      await mongoMarkNotificationRead(notificationId);
      setRemoteNotifications((prev) =>
        prev.map((n) => (n.notificationId === notificationId ? { ...n, isRead: true } : n)),
      );
      return;
    }

    if (backendMode === 'supabase') {
      await markNotificationReadRpc(notificationId);
      setRemoteNotifications((prev) =>
        prev.map((n) => (n.notificationId === notificationId ? { ...n, isRead: true } : n)),
      );
      return;
    }

    setReadMockNotificationIds((prev) => {
      const next = new Set(prev);
      next.add(notificationId);
      return next;
    });
  };

  const addUser = async (input: {
    name: string;
    username: string;
    email: string;
    password: string;
    role: UserRole;
  }): Promise<ActionResult<User>> => {
    if (!input.name.trim() || !input.username.trim() || !input.email.trim()) {
      return { ok: false, error: 'Name, username, and email are required.' };
    }
    if (input.password.length < 6) {
      return { ok: false, error: 'Password must be at least 6 characters.' };
    }

    if (backendMode === 'mongodb') {
      try {
        const created = await mongoCreateUser(input);
        setRemoteUsers((prev) => [...prev, created]);
        return { ok: true, data: created };
      } catch (err) {
        return { ok: false, error: toErrorMessage(err, 'Failed to create user.') };
      }
    }

    if (backendMode === 'supabase') {
      try {
        const created = await createUserViaEdge(input);
        setRemoteUsers((prev) => [...prev, created]);
        return { ok: true, data: created };
      } catch (err) {
        return { ok: false, error: toErrorMessage(err, 'Failed to create user.') };
      }
    }

    if (
      accounts.some(
        (a) =>
          a.username.toLowerCase() === input.username.trim().toLowerCase() ||
          a.email.toLowerCase() === input.email.trim().toLowerCase(),
      )
    ) {
      return { ok: false, error: 'Username or email is already registered.' };
    }

    const created: MockCredentialAccount = {
      userId: `usr-${Date.now()}`,
      name: input.name.trim(),
      username: input.username.trim(),
      email: input.email.trim(),
      password: input.password,
      role: input.role,
      isActive: true,
      createdAt: new Date().toISOString(),
    };
    setAccounts((prev) => [...prev, created]);
    return { ok: true, data: stripPassword(created) };
  };

  const updateUserAction = async (
    userId: string,
    input: { name: string; username: string; email: string; role: UserRole },
  ): Promise<ActionResult> => {
    if (!input.name.trim() || !input.username.trim() || !input.email.trim()) {
      return { ok: false, error: 'Name, username, and email are required.' };
    }

    if (backendMode === 'mongodb') {
      try {
        const updated = await mongoUpdateUser(userId, input);
        setRemoteUsers((prev) => prev.map((u) => (u.userId === userId ? updated : u)));
        return { ok: true };
      } catch (err) {
        return { ok: false, error: toErrorMessage(err, 'Failed to update user.') };
      }
    }

    if (backendMode === 'supabase') {
      try {
        const updated = await updateUserViaEdge(userId, input);
        setRemoteUsers((prev) => prev.map((u) => (u.userId === userId ? updated : u)));
        return { ok: true };
      } catch (err) {
        return { ok: false, error: toErrorMessage(err, 'Failed to update user.') };
      }
    }

    setAccounts((prev) =>
      prev.map((a) =>
        a.userId === userId
          ? {
              ...a,
              name: input.name.trim(),
              username: input.username.trim(),
              email: input.email.trim(),
              role: input.role,
            }
          : a,
      ),
    );
    return { ok: true };
  };

  const toggleUserStatus = async (userId: string): Promise<ActionResult> => {
    if (userId === currentUser?.userId) {
      return { ok: false, error: 'You cannot disable your own active admin account.' };
    }

    if (backendMode === 'mongodb') {
      const target = remoteUsers.find((u) => u.userId === userId);
      if (!target) return { ok: false, error: 'User not found.' };
      try {
        const updated = await mongoToggleUserStatus(userId, !target.isActive);
        setRemoteUsers((prev) => prev.map((u) => (u.userId === userId ? updated : u)));
        return { ok: true };
      } catch (err) {
        return { ok: false, error: toErrorMessage(err, 'Failed to change user status.') };
      }
    }

    if (backendMode === 'supabase') {
      const target = remoteUsers.find((u) => u.userId === userId);
      if (!target) return { ok: false, error: 'User not found.' };
      try {
        const updated = await toggleUserStatusViaEdge(userId, !target.isActive);
        setRemoteUsers((prev) => prev.map((u) => (u.userId === userId ? updated : u)));
        return { ok: true };
      } catch (err) {
        return { ok: false, error: toErrorMessage(err, 'Failed to change user status.') };
      }
    }

    setAccounts((prev) =>
      prev.map((a) => (a.userId === userId ? { ...a, isActive: !a.isActive } : a)),
    );
    return { ok: true };
  };

  const updateSettingsAction = async (next: StoreSettings): Promise<ActionResult> => {
    if (!next.shopName.trim()) return { ok: false, error: 'Shop name is required.' };
    if (next.nearExpiryDays < 0 || next.defaultTaxPercent < 0) {
      return { ok: false, error: 'Threshold and tax values cannot be negative.' };
    }

    if (backendMode === 'mongodb') {
      try {
        const saved = await mongoSaveSettings(next);
        setSettings(saved);
        await refreshAllData();
        return { ok: true };
      } catch (err) {
        return { ok: false, error: toErrorMessage(err, 'Failed to save settings.') };
      }
    }

    if (backendMode === 'supabase') {
      try {
        const saved = await saveStoreSettings(next);
        setSettings(saved);
        return { ok: true };
      } catch (err) {
        return { ok: false, error: toErrorMessage(err, 'Failed to save settings.') };
      }
    }

    setSettings({ ...next, shopName: next.shopName.trim(), branchName: next.branchName.trim() });
    return { ok: true };
  };

  return (
    <AppStateContext.Provider
      value={{
        backendMode,
        isInitializing,
        syncError,
        currentUser,
        users,
        categories,
        products,
        batches,
        suppliers,
        purchases,
        sales,
        settings,
        alerts,
        notifications,
        reorderSuggestions,
        stockMovements,
        refreshAllData,
        login,
        logout,
        addCategory,
        updateCategory: updateCategoryAction,
        deleteCategory: deleteCategoryAction,
        addProduct: addProductAction,
        updateProduct: updateProductAction,
        deleteProduct: deleteProductAction,
        addSupplier: addSupplierAction,
        updateSupplier: updateSupplierAction,
        deleteSupplier: deleteSupplierAction,
        recordPurchase,
        completeSale,
        markNotificationRead,
        addUser,
        updateUser: updateUserAction,
        toggleUserStatus,
        updateSettings: updateSettingsAction,
      }}
    >
      {children}
    </AppStateContext.Provider>
  );
}

export function useAppState(): AppStateContextValue {
  const ctx = useContext(AppStateContext);
  if (!ctx) throw new Error('useAppState must be used within AppStateProvider');
  return ctx;
}

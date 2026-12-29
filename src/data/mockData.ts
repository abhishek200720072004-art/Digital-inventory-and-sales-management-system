import {
  Category,
  Product,
  Purchase,
  Sale,
  StoreSettings,
  Supplier,
  User,
} from '../types';

export interface MockCredentialAccount extends User {
  password: string;
}

export const INITIAL_SETTINGS: StoreSettings = {
  shopName: 'Sharma Supermart',
  branchName: 'Pune Main Branch',
  shopAddress: 'Shop 12, MG Road, Camp, Pune 411001',
  shopPhone: '+91 98230 45120',
  nearExpiryDays: 15,
  defaultTaxPercent: 5,
  currencySymbol: '₹',
};

export const INITIAL_USERS: MockCredentialAccount[] = [
  {
    userId: 'usr-admin-1',
    name: 'Rajesh Sharma',
    username: 'admin',
    email: 'admin@stockflow.in',
    password: 'password123',
    role: 'admin',
    isActive: true,
    createdAt: '2026-08-10T09:00:00Z',
  },
  {
    userId: 'usr-staff-1',
    name: 'Priya Nair',
    username: 'staff',
    email: 'staff@stockflow.in',
    password: 'password123',
    role: 'staff',
    isActive: true,
    createdAt: '2026-09-02T10:15:00Z',
  },
  {
    userId: 'usr-staff-2',
    name: 'Amit Kulkarni',
    username: 'amit.k',
    email: 'amit@stockflow.in',
    password: 'password123',
    role: 'staff',
    isActive: true,
    createdAt: '2026-10-14T11:30:00Z',
  },
  {
    userId: 'usr-staff-3',
    name: 'Neha Joshi',
    username: 'neha.j',
    email: 'neha@stockflow.in',
    password: 'password123',
    role: 'staff',
    isActive: false,
    createdAt: '2026-09-20T08:45:00Z',
  },
];

// Fresh store defaults: no pre-added categories, products, suppliers, purchases, or sales.
export const INITIAL_CATEGORIES: Category[] = [];

export const INITIAL_PRODUCTS: Product[] = [];

export const INITIAL_SUPPLIERS: Supplier[] = [];

export const INITIAL_PURCHASES: Purchase[] = [];

export const INITIAL_SALES: Sale[] = [];

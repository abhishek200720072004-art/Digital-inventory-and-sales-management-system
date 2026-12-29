-- ============================================================================
-- 004_seed_data.sql
-- Fresh Store Initialization (Store Settings only — no sample products added)
-- ============================================================================

INSERT INTO public.store_settings (
  id, shop_name, branch_name, shop_address, shop_phone,
  near_expiry_days, default_tax_percent, currency_symbol
)
VALUES (
  1,
  'Sharma Supermart',
  'Pune Main Branch',
  'Shop 12, MG Road, Camp, Pune 411001',
  '+91 98230 45120',
  15,
  5.00,
  '₹'
)
ON CONFLICT (id) DO NOTHING;

-- ============================================================================
-- Creating initial Admin & Staff users:
-- 1. Create auth users in Supabase Dashboard -> Authentication -> Users:
--      admin@stockflow.in / password123
--      staff@stockflow.in / password123
-- 2. Then run:
--      UPDATE public.users SET role = 'admin', username = 'admin', name = 'Rajesh Sharma' WHERE email = 'admin@stockflow.in';
--      UPDATE public.users SET role = 'staff', username = 'staff', name = 'Priya Nair' WHERE email = 'staff@stockflow.in';
-- ============================================================================

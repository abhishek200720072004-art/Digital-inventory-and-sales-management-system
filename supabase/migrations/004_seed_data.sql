-- ============================================================================
-- 004_seed_data.sql
-- Demo Retail Seed Data (Categories, Products, Suppliers, Settings, Batches)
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

INSERT INTO public.categories (category_name, description) VALUES
  ('Grocery & Staples', 'Flour, rice, pulses, salt, and daily staples'),
  ('Dairy & Chilled', 'Milk, curd, butter, paneer, and chilled beverages'),
  ('Cooking Oils', 'Refined, mustard, groundnut, and cold-pressed oils'),
  ('Snacks & Bakery', 'Biscuits, namkeen, bread, and bakery packs'),
  ('Beverages', 'Tea, coffee, juices, and health drinks'),
  ('Personal Care', 'Soaps, toothpaste, shampoo, and hygiene')
ON CONFLICT (category_name) DO NOTHING;

INSERT INTO public.products (
  sku, category_id, product_name, price, cost_price, stock_qty, min_stock_level, reorder_qty, expiry_date
)
SELECT v.sku, c.category_id, v.product_name, v.price, v.cost_price, v.stock_qty, v.min_stock_level, v.reorder_qty, v.expiry_date
FROM (
  VALUES
    ('SKU-1001', 'Grocery & Staples', 'Aashirvaad Shudh Chakki Atta 5kg', 245.00, 205.00, 48, 20, 40, DATE '2027-04-18'),
    ('SKU-1002', 'Grocery & Staples', 'Tata Salt Iodized 1kg', 28.00, 22.00, 6, 25, 50, DATE '2027-09-12'),
    ('SKU-1003', 'Dairy & Chilled', 'Amul Taaza Toned Milk 1L', 54.00, 46.00, 18, 15, 30, DATE '2026-12-14'),
    ('SKU-1004', 'Cooking Oils', 'Fortune Sunlite Refined Oil 1L', 142.00, 121.00, 12, 20, 36, DATE '2027-06-22'),
    ('SKU-1005', 'Snacks & Bakery', 'Britannia Good Day Cashew 200g', 40.00, 32.00, 0, 30, 60, DATE '2027-03-10'),
    ('SKU-1006', 'Dairy & Chilled', 'Mother Dairy Classic Curd 400g', 45.00, 36.00, 9, 10, 20, DATE '2026-12-09'),
    ('SKU-1007', 'Beverages', 'Red Label Natural Care Tea 500g', 285.00, 240.00, 34, 12, 25, DATE '2027-11-30'),
    ('SKU-1008', 'Grocery & Staples', 'India Gate Basmati Rice Classic 5kg', 620.00, 530.00, 22, 10, 20, DATE '2028-01-15'),
    ('SKU-1009', 'Personal Care', 'Colgate Strong Teeth 200g', 112.00, 91.00, 8, 15, 30, DATE '2027-08-05'),
    ('SKU-1010', 'Snacks & Bakery', 'Haldiram Aloo Bhujia 400g', 98.00, 78.00, 27, 12, 24, DATE '2026-12-20')
) AS v(sku, cat_name, product_name, price, cost_price, stock_qty, min_stock_level, reorder_qty, expiry_date)
JOIN public.categories c ON c.category_name = v.cat_name
ON CONFLICT (sku) DO NOTHING;

INSERT INTO public.suppliers (supplier_name, phone, address, email)
SELECT * FROM (
  VALUES
    ('Mahalaxmi Wholesale Traders', '+91 98220 11234', 'Plot 44, Market Yard, Gultekdi, Pune 411037', 'orders@mahalaxmitraders.in'),
    ('Sahyadri Dairy & Cold Chain', '+91 97654 88321', 'Survey 18, Katraj Dairy Road, Pune 411046', 'dispatch@sahyadridairy.in'),
    ('Deccan FMCG Distributors', '+91 99231 55410', 'Gate 7, Wagholi Logistics Park, Pune 412207', 'sales@deccanfmcg.com')
) AS s(supplier_name, phone, address, email)
WHERE NOT EXISTS (
  SELECT 1 FROM public.suppliers existing WHERE existing.supplier_name = s.supplier_name
);

-- Seed initial batch entries for stocked items that don't yet have batch records
INSERT INTO public.product_batches (product_id, initial_qty, remaining_qty, cost_price, expiry_date)
SELECT p.product_id, p.stock_qty, p.stock_qty, p.cost_price, p.expiry_date
FROM public.products p
WHERE p.stock_qty > 0
  AND NOT EXISTS (SELECT 1 FROM public.product_batches b WHERE b.product_id = p.product_id);

SELECT public.refresh_inventory_notifications();

-- ============================================================================
-- Creating initial Admin & Staff users:
-- 1. Create auth users in Supabase Dashboard -> Authentication -> Users:
--      admin@stockflow.in / password123
--      staff@stockflow.in / password123
-- 2. Then run:
--      UPDATE public.users SET role = 'admin', username = 'admin', name = 'Rajesh Sharma' WHERE email = 'admin@stockflow.in';
--      UPDATE public.users SET role = 'staff', username = 'staff', name = 'Priya Nair' WHERE email = 'staff@stockflow.in';
-- ============================================================================

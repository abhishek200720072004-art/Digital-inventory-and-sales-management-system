-- ============================================================================
-- 003_rpc_functions.sql
-- Transactional RPCs, Auth Helpers, Notifications, Reorder & Analytics Queries
-- ============================================================================

-- 1. Resolve username or email -> email for Supabase Auth signInWithPassword
CREATE OR REPLACE FUNCTION public.resolve_login_email(p_identifier TEXT)
RETURNS TEXT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_email TEXT;
  v_is_active BOOLEAN;
BEGIN
  SELECT email, is_active
  INTO v_email, v_is_active
  FROM public.users
  WHERE lower(username) = lower(trim(p_identifier))
     OR lower(email) = lower(trim(p_identifier))
  LIMIT 1;

  IF v_email IS NULL THEN
    RETURN NULL;
  END IF;

  IF v_is_active IS FALSE THEN
    RAISE EXCEPTION 'ACCOUNT_DISABLED';
  END IF;

  RETURN v_email;
END;
$$;

GRANT EXECUTE ON FUNCTION public.resolve_login_email(TEXT) TO anon, authenticated;

-- 2. Auto-create profile row when new auth.users entry is created externally
CREATE OR REPLACE FUNCTION public.handle_new_auth_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_username TEXT;
  v_name TEXT;
  v_role TEXT;
BEGIN
  v_username := COALESCE(
    NULLIF(trim(NEW.raw_user_meta_data->>'username'), ''),
    split_part(NEW.email, '@', 1) || '_' || substr(NEW.id::text, 1, 6)
  );
  v_name := COALESCE(NULLIF(trim(NEW.raw_user_meta_data->>'name'), ''), split_part(NEW.email, '@', 1));
  v_role := CASE WHEN NEW.raw_user_meta_data->>'role' IN ('admin', 'staff')
                 THEN NEW.raw_user_meta_data->>'role'
                 ELSE 'staff' END;

  INSERT INTO public.users (user_id, name, username, email, role, is_active)
  VALUES (NEW.id, v_name, v_username, NEW.email, v_role, TRUE)
  ON CONFLICT (user_id) DO NOTHING;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_auth_user();

-- 3. Sync product.expiry_date from earliest active batch if batches exist
CREATE OR REPLACE FUNCTION public.sync_product_expiry_from_batches(p_product_id UUID)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_has_batches BOOLEAN;
  v_earliest DATE;
BEGIN
  SELECT EXISTS (
    SELECT 1 FROM public.product_batches
    WHERE product_id = p_product_id AND remaining_qty > 0
  ) INTO v_has_batches;

  IF v_has_batches THEN
    SELECT MIN(expiry_date)
    INTO v_earliest
    FROM public.product_batches
    WHERE product_id = p_product_id
      AND remaining_qty > 0
      AND expiry_date IS NOT NULL;

    IF v_earliest IS NOT NULL THEN
      UPDATE public.products
      SET expiry_date = v_earliest
      WHERE product_id = p_product_id;
    END IF;
  END IF;
END;
$$;

-- 4. Refresh persistent notification records
CREATE OR REPLACE FUNCTION public.refresh_inventory_notifications()
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_near_days INTEGER;
BEGIN
  SELECT near_expiry_days INTO v_near_days FROM public.store_settings WHERE id = 1;
  v_near_days := COALESCE(v_near_days, 15);

  -- Resolve alerts that no longer match
  UPDATE public.notifications n
  SET is_resolved = TRUE, resolved_at = NOW()
  FROM public.products p
  WHERE n.product_id = p.product_id
    AND n.is_resolved = FALSE
    AND (
      (n.alert_type = 'Out of Stock' AND p.stock_qty > 0)
      OR (n.alert_type = 'Low Stock' AND (p.stock_qty = 0 OR p.stock_qty > p.min_stock_level))
      OR (n.alert_type = 'Expired' AND (p.stock_qty = 0 OR p.expiry_date IS NULL OR p.expiry_date >= CURRENT_DATE))
      OR (n.alert_type = 'Near Expiry' AND (p.stock_qty = 0 OR p.expiry_date IS NULL OR p.expiry_date < CURRENT_DATE OR p.expiry_date > CURRENT_DATE + v_near_days))
    );

  -- Insert Out of Stock
  INSERT INTO public.notifications (product_id, alert_type, severity, message)
  SELECT p.product_id, 'Out of Stock', 'danger',
         format('%s is out of stock (0 remaining). Reorder %s units.', p.product_name, p.reorder_qty)
  FROM public.products p
  WHERE p.stock_qty = 0
    AND NOT EXISTS (
      SELECT 1 FROM public.notifications n
      WHERE n.product_id = p.product_id AND n.alert_type = 'Out of Stock' AND n.is_resolved = FALSE
    );

  -- Insert Low Stock
  INSERT INTO public.notifications (product_id, alert_type, severity, message)
  SELECT p.product_id, 'Low Stock', 'warning',
         format('%s is low on stock (%s remaining, min %s).', p.product_name, p.stock_qty, p.min_stock_level)
  FROM public.products p
  WHERE p.stock_qty > 0 AND p.stock_qty <= p.min_stock_level
    AND NOT EXISTS (
      SELECT 1 FROM public.notifications n
      WHERE n.product_id = p.product_id AND n.alert_type = 'Low Stock' AND n.is_resolved = FALSE
    );

  -- Insert Expired
  INSERT INTO public.notifications (product_id, alert_type, severity, message)
  SELECT p.product_id, 'Expired', 'danger',
         format('%s expired on %s (%s units in hand).', p.product_name, p.expiry_date, p.stock_qty)
  FROM public.products p
  WHERE p.stock_qty > 0 AND p.expiry_date IS NOT NULL AND p.expiry_date < CURRENT_DATE
    AND NOT EXISTS (
      SELECT 1 FROM public.notifications n
      WHERE n.product_id = p.product_id AND n.alert_type = 'Expired' AND n.is_resolved = FALSE
    );

  -- Insert Near Expiry
  INSERT INTO public.notifications (product_id, alert_type, severity, message)
  SELECT p.product_id, 'Near Expiry', 'warning',
         format('%s expires on %s (%s units in hand).', p.product_name, p.expiry_date, p.stock_qty)
  FROM public.products p
  WHERE p.stock_qty > 0
    AND p.expiry_date IS NOT NULL
    AND p.expiry_date >= CURRENT_DATE
    AND p.expiry_date <= CURRENT_DATE + v_near_days
    AND NOT EXISTS (
      SELECT 1 FROM public.notifications n
      WHERE n.product_id = p.product_id AND n.alert_type = 'Near Expiry' AND n.is_resolved = FALSE
    );
END;
$$;

CREATE OR REPLACE FUNCTION public.trg_fn_sync_notifications()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  PERFORM public.refresh_inventory_notifications();
  RETURN NULL;
END;
$$;

DROP TRIGGER IF EXISTS trg_products_sync_notifications ON public.products;
CREATE TRIGGER trg_products_sync_notifications
  AFTER INSERT OR UPDATE OF stock_qty, min_stock_level, expiry_date ON public.products
  FOR EACH STATEMENT EXECUTE FUNCTION public.trg_fn_sync_notifications();

CREATE OR REPLACE FUNCTION public.mark_notification_read(p_notification_id UUID)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT public.is_active_user() THEN
    RAISE EXCEPTION 'Unauthorized';
  END IF;
  UPDATE public.notifications SET is_read = TRUE WHERE notification_id = p_notification_id;
END;
$$;

GRANT EXECUTE ON FUNCTION public.mark_notification_read(UUID) TO authenticated;

-- 5. Atomic Sales & Billing RPC
CREATE OR REPLACE FUNCTION public.process_sale(
  p_items JSONB,
  p_discount NUMERIC DEFAULT 0,
  p_tax_percent NUMERIC DEFAULT 0,
  p_customer_name TEXT DEFAULT 'Walk-in Customer',
  p_customer_phone TEXT DEFAULT NULL,
  p_payment_status TEXT DEFAULT 'Paid'
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id UUID := auth.uid();
  v_staff_name TEXT;
  v_sale_id UUID;
  v_sale_item_id UUID;
  v_bill_number TEXT;
  v_sale_date TIMESTAMPTZ := NOW();
  v_subtotal NUMERIC(12, 2) := 0;
  v_discount NUMERIC(12, 2);
  v_tax_amount NUMERIC(12, 2);
  v_total_amount NUMERIC(12, 2);
  v_line RECORD;
  v_prod public.products%ROWTYPE;
  v_batch RECORD;
  v_to_consume INTEGER;
  v_take INTEGER;
  v_items_json JSONB := '[]'::JSONB;
BEGIN
  IF v_user_id IS NULL OR NOT public.is_active_user() THEN
    RAISE EXCEPTION 'Unauthorized: active store user required.';
  END IF;

  IF p_items IS NULL OR jsonb_typeof(p_items) <> 'array' OR jsonb_array_length(p_items) = 0 THEN
    RAISE EXCEPTION 'Cart is empty. Add at least one product.';
  END IF;

  IF COALESCE(p_discount, 0) < 0 OR COALESCE(p_tax_percent, 0) < 0 THEN
    RAISE EXCEPTION 'Discount and tax cannot be negative.';
  END IF;

  IF p_payment_status NOT IN ('Paid', 'Pending', 'Partial') THEN
    RAISE EXCEPTION 'Invalid payment status.';
  END IF;

  SELECT name INTO v_staff_name FROM public.users WHERE user_id = v_user_id;

  -- Lock products in deterministic order and validate stock
  FOR v_line IN
    SELECT (x->>'product_id')::UUID AS product_id,
           SUM((x->>'quantity')::INTEGER)::INTEGER AS quantity
    FROM jsonb_array_elements(p_items) AS x
    GROUP BY (x->>'product_id')::UUID
    ORDER BY (x->>'product_id')::UUID
  LOOP
    IF v_line.quantity IS NULL OR v_line.quantity <= 0 THEN
      RAISE EXCEPTION 'Sale quantity must be a positive integer.';
    END IF;

    SELECT * INTO v_prod
    FROM public.products
    WHERE product_id = v_line.product_id
    FOR UPDATE;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'Product % not found.', v_line.product_id;
    END IF;

    IF v_prod.stock_qty < v_line.quantity THEN
      RAISE EXCEPTION 'Insufficient stock for % (available: %, requested: %).',
        v_prod.product_name, v_prod.stock_qty, v_line.quantity;
    END IF;

    v_subtotal := v_subtotal + ROUND((v_prod.price * v_line.quantity)::NUMERIC, 2);
  END LOOP;

  v_discount := LEAST(v_subtotal, ROUND(COALESCE(p_discount, 0)::NUMERIC, 2));
  v_tax_amount := ROUND((((v_subtotal - v_discount) * COALESCE(p_tax_percent, 0)) / 100.0)::NUMERIC, 2);
  v_total_amount := ROUND((v_subtotal - v_discount + v_tax_amount)::NUMERIC, 2);

  v_bill_number := 'INV-' || to_char(CURRENT_DATE, 'YYYYMMDD') || '-' ||
                   lpad(nextval('public.sale_bill_seq')::TEXT, 4, '0');

  INSERT INTO public.sales (
    user_id, bill_number, sale_date, customer_name, customer_phone,
    payment_status, subtotal, discount, tax, total_amount
  )
  VALUES (
    v_user_id,
    v_bill_number,
    v_sale_date,
    COALESCE(NULLIF(trim(p_customer_name), ''), 'Walk-in Customer'),
    NULLIF(trim(COALESCE(p_customer_phone, '')), ''),
    p_payment_status,
    v_subtotal,
    v_discount,
    v_tax_amount,
    v_total_amount
  )
  RETURNING sale_id INTO v_sale_id;

  -- Insert sale_items, deduct stock & FEFO batches, log stock movements
  FOR v_line IN
    SELECT (x->>'product_id')::UUID AS product_id,
           SUM((x->>'quantity')::INTEGER)::INTEGER AS quantity
    FROM jsonb_array_elements(p_items) AS x
    GROUP BY (x->>'product_id')::UUID
    ORDER BY (x->>'product_id')::UUID
  LOOP
    SELECT * INTO v_prod FROM public.products WHERE product_id = v_line.product_id;

    INSERT INTO public.sale_items (
      sale_id, product_id, quantity, unit_price, cost_price_snapshot
    )
    VALUES (
      v_sale_id, v_prod.product_id, v_line.quantity, v_prod.price, v_prod.cost_price
    )
    RETURNING sale_item_id INTO v_sale_item_id;

    UPDATE public.products
    SET stock_qty = stock_qty - v_line.quantity
    WHERE product_id = v_prod.product_id;

    -- FEFO batch deduction
    v_to_consume := v_line.quantity;
    FOR v_batch IN
      SELECT batch_id, remaining_qty
      FROM public.product_batches
      WHERE product_id = v_prod.product_id AND remaining_qty > 0
      ORDER BY expiry_date ASC NULLS LAST, received_at ASC
      FOR UPDATE
    LOOP
      EXIT WHEN v_to_consume <= 0;
      v_take := LEAST(v_batch.remaining_qty, v_to_consume);
      UPDATE public.product_batches
      SET remaining_qty = remaining_qty - v_take
      WHERE batch_id = v_batch.batch_id;
      v_to_consume := v_to_consume - v_take;
    END LOOP;

    PERFORM public.sync_product_expiry_from_batches(v_prod.product_id);

    INSERT INTO public.stock_movements (product_id, movement_type, reference, quantity_change, created_by)
    VALUES (v_prod.product_id, 'Sale', v_bill_number, -v_line.quantity, v_user_id);

    v_items_json := v_items_json || jsonb_build_array(
      jsonb_build_object(
        'sale_item_id', v_sale_item_id,
        'product_id', v_prod.product_id,
        'product_name', v_prod.product_name,
        'quantity', v_line.quantity,
        'unit_price', v_prod.price,
        'cost_price_snapshot', v_prod.cost_price
      )
    );
  END LOOP;

  PERFORM public.refresh_inventory_notifications();

  RETURN jsonb_build_object(
    'sale_id', v_sale_id,
    'user_id', v_user_id,
    'staff_name', v_staff_name,
    'bill_number', v_bill_number,
    'sale_date', v_sale_date,
    'customer_name', COALESCE(NULLIF(trim(p_customer_name), ''), 'Walk-in Customer'),
    'customer_phone', NULLIF(trim(COALESCE(p_customer_phone, '')), ''),
    'payment_status', p_payment_status,
    'subtotal', v_subtotal,
    'discount', v_discount,
    'tax', v_tax_amount,
    'total_amount', v_total_amount,
    'items', v_items_json
  );
END;
$$;

GRANT EXECUTE ON FUNCTION public.process_sale(JSONB, NUMERIC, NUMERIC, TEXT, TEXT, TEXT) TO authenticated;

-- 6. Atomic Purchase Entry RPC (Admin only)
CREATE OR REPLACE FUNCTION public.record_purchase(
  p_supplier_id UUID,
  p_purchase_date DATE DEFAULT CURRENT_DATE,
  p_items JSONB DEFAULT '[]'::JSONB
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id UUID := auth.uid();
  v_supplier_name TEXT;
  v_purchase_id UUID;
  v_purchase_item_id UUID;
  v_total_cost NUMERIC(12, 2) := 0;
  v_line RECORD;
  v_prod public.products%ROWTYPE;
  v_items_json JSONB := '[]'::JSONB;
BEGIN
  IF v_user_id IS NULL OR public.current_user_role() <> 'admin' THEN
    RAISE EXCEPTION 'Unauthorized: only administrators can record purchases.';
  END IF;

  SELECT supplier_name INTO v_supplier_name
  FROM public.suppliers
  WHERE supplier_id = p_supplier_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Selected supplier does not exist.';
  END IF;

  IF p_items IS NULL OR jsonb_typeof(p_items) <> 'array' OR jsonb_array_length(p_items) = 0 THEN
    RAISE EXCEPTION 'Add at least one product item to record a purchase.';
  END IF;

  FOR v_line IN
    SELECT (x->>'product_id')::UUID AS product_id,
           (x->>'quantity')::INTEGER AS quantity,
           (x->>'cost_price')::NUMERIC(12, 2) AS cost_price,
           NULLIF(x->>'expiry_date', '')::DATE AS expiry_date
    FROM jsonb_array_elements(p_items) AS x
  LOOP
    IF v_line.quantity IS NULL OR v_line.quantity <= 0 THEN
      RAISE EXCEPTION 'Purchase quantity must be a positive integer.';
    END IF;
    IF v_line.cost_price IS NULL OR v_line.cost_price < 0 THEN
      RAISE EXCEPTION 'Purchase cost price cannot be negative.';
    END IF;

    v_total_cost := v_total_cost + ROUND((v_line.quantity * v_line.cost_price)::NUMERIC, 2);
  END LOOP;

  INSERT INTO public.purchases (supplier_id, created_by, purchase_date, total_cost)
  VALUES (p_supplier_id, v_user_id, COALESCE(p_purchase_date, CURRENT_DATE), v_total_cost)
  RETURNING purchase_id INTO v_purchase_id;

  FOR v_line IN
    SELECT (x->>'product_id')::UUID AS product_id,
           (x->>'quantity')::INTEGER AS quantity,
           (x->>'cost_price')::NUMERIC(12, 2) AS cost_price,
           NULLIF(x->>'expiry_date', '')::DATE AS expiry_date
    FROM jsonb_array_elements(p_items) AS x
  LOOP
    SELECT * INTO v_prod
    FROM public.products
    WHERE product_id = v_line.product_id
    FOR UPDATE;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'Product % not found.', v_line.product_id;
    END IF;

    INSERT INTO public.purchase_items (purchase_id, product_id, quantity, cost_price, expiry_date)
    VALUES (v_purchase_id, v_prod.product_id, v_line.quantity, v_line.cost_price, v_line.expiry_date)
    RETURNING purchase_item_id INTO v_purchase_item_id;

    INSERT INTO public.product_batches (
      product_id, purchase_item_id, initial_qty, remaining_qty, cost_price, expiry_date
    )
    VALUES (
      v_prod.product_id, v_purchase_item_id, v_line.quantity, v_line.quantity, v_line.cost_price, v_line.expiry_date
    );

    UPDATE public.products
    SET stock_qty = stock_qty + v_line.quantity,
        cost_price = v_line.cost_price,
        expiry_date = CASE
          WHEN v_line.expiry_date IS NOT NULL AND (expiry_date IS NULL OR v_line.expiry_date < expiry_date)
            THEN v_line.expiry_date
          ELSE expiry_date
        END
    WHERE product_id = v_prod.product_id;

    PERFORM public.sync_product_expiry_from_batches(v_prod.product_id);

    INSERT INTO public.stock_movements (product_id, movement_type, reference, quantity_change, created_by)
    VALUES (v_prod.product_id, 'Purchase', v_supplier_name, v_line.quantity, v_user_id);

    v_items_json := v_items_json || jsonb_build_array(
      jsonb_build_object(
        'purchase_item_id', v_purchase_item_id,
        'product_id', v_prod.product_id,
        'product_name', v_prod.product_name,
        'quantity', v_line.quantity,
        'cost_price', v_line.cost_price,
        'expiry_date', v_line.expiry_date
      )
    );
  END LOOP;

  PERFORM public.refresh_inventory_notifications();

  RETURN jsonb_build_object(
    'purchase_id', v_purchase_id,
    'supplier_id', p_supplier_id,
    'supplier_name', v_supplier_name,
    'purchase_date', COALESCE(p_purchase_date, CURRENT_DATE),
    'total_cost', v_total_cost,
    'items', v_items_json
  );
END;
$$;

GRANT EXECUTE ON FUNCTION public.record_purchase(UUID, DATE, JSONB) TO authenticated;

-- 7. Automatic Reorder Suggestions RPC
CREATE OR REPLACE FUNCTION public.get_reorder_suggestions()
RETURNS TABLE (
  product_id UUID,
  product_name TEXT,
  category_name TEXT,
  current_stock INTEGER,
  min_stock_level INTEGER,
  configured_reorder_qty INTEGER,
  recent_units_sold BIGINT,
  suggested_reorder_qty INTEGER,
  last_cost_price NUMERIC(12, 2)
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    p.product_id,
    p.product_name,
    c.category_name,
    p.stock_qty AS current_stock,
    p.min_stock_level,
    p.reorder_qty AS configured_reorder_qty,
    COALESCE(SUM(si.quantity), 0) AS recent_units_sold,
    GREATEST(p.reorder_qty, GREATEST(0, p.min_stock_level - p.stock_qty) + p.reorder_qty) AS suggested_reorder_qty,
    p.cost_price AS last_cost_price
  FROM public.products p
  JOIN public.categories c ON c.category_id = p.category_id
  LEFT JOIN public.sale_items si ON si.product_id = p.product_id
  LEFT JOIN public.sales s ON s.sale_id = si.sale_id AND s.sale_date >= NOW() - INTERVAL '30 days'
  WHERE public.is_active_user()
    AND p.stock_qty <= p.min_stock_level
  GROUP BY p.product_id, p.product_name, c.category_name, p.stock_qty, p.min_stock_level, p.reorder_qty, p.cost_price
  ORDER BY p.stock_qty ASC, p.product_name ASC;
$$;

GRANT EXECUTE ON FUNCTION public.get_reorder_suggestions() TO authenticated;

-- 8. Reports & Analytics RPCs (Admin only)
CREATE OR REPLACE FUNCTION public.get_sales_summary(
  p_from DATE DEFAULT NULL,
  p_to DATE DEFAULT NULL
)
RETURNS TABLE (
  sale_day DATE,
  transactions BIGINT,
  revenue NUMERIC(12, 2),
  estimated_cost NUMERIC(12, 2),
  estimated_profit NUMERIC(12, 2)
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF public.current_user_role() <> 'admin' THEN
    RAISE EXCEPTION 'Unauthorized: admin access required.';
  END IF;

  RETURN QUERY
  WITH sale_costs AS (
    SELECT si.sale_id, SUM(si.quantity * si.cost_price_snapshot)::NUMERIC(12, 2) AS cogs
    FROM public.sale_items si
    GROUP BY si.sale_id
  )
  SELECT
    s.sale_date::DATE AS sale_day,
    COUNT(s.sale_id) AS transactions,
    COALESCE(SUM(s.total_amount), 0)::NUMERIC(12, 2) AS revenue,
    COALESCE(SUM(sc.cogs), 0)::NUMERIC(12, 2) AS estimated_cost,
    (COALESCE(SUM(s.total_amount), 0) - COALESCE(SUM(sc.cogs), 0))::NUMERIC(12, 2) AS estimated_profit
  FROM public.sales s
  LEFT JOIN sale_costs sc ON sc.sale_id = s.sale_id
  WHERE (p_from IS NULL OR s.sale_date::DATE >= p_from)
    AND (p_to IS NULL OR s.sale_date::DATE <= p_to)
  GROUP BY s.sale_date::DATE
  ORDER BY sale_day ASC;
END;
$$;

GRANT EXECUTE ON FUNCTION public.get_sales_summary(DATE, DATE) TO authenticated;

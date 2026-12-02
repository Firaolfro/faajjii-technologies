
-- =============================================================================
-- FAAJJI TECHNOLOGIES: HARDWARE PRODUCT CATALOG
--
-- REVIEW-ONLY MIGRATION.
-- DO NOT EXECUTE UNTIL EXPLICITLY APPROVED.
--
-- Creates a database-backed hardware catalog.
-- Does not insert sample products.
-- Preserves existing orders and historical inventory records.
-- =============================================================================

BEGIN;

-- =============================================================================
-- 1. HARDWARE PRODUCTS TABLE
-- =============================================================================

CREATE TABLE public.products (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),

  name text NOT NULL
    CHECK (char_length(btrim(name)) BETWEEN 2 AND 200),

  slug text NOT NULL UNIQUE
    CHECK (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),

  category text NOT NULL
    CHECK (category IN ('laptops', 'peripherals', 'networking', 'printers')),

  price numeric(12, 2) NOT NULL
    CHECK (price > 0),

  original_price numeric(12, 2)
    CHECK (original_price IS NULL OR original_price >= price),

  specs text NOT NULL DEFAULT ''
    CHECK (char_length(specs) <= 2000),

  warranty text NOT NULL DEFAULT ''
    CHECK (char_length(warranty) <= 300),

  stock_quantity integer NOT NULL DEFAULT 0
    CHECK (stock_quantity >= 0),

  image_url text
    CHECK (image_url IS NULL OR char_length(image_url) <= 2048),

  image_icon text NOT NULL DEFAULT 'package'
    CHECK (
      image_icon IN (
        'laptop',
        'printer',
        'wifi',
        'headphones',
        'package'
      )
    ),

  is_active boolean NOT NULL DEFAULT true,

  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX products_active_category_idx
  ON public.products (category, name)
  WHERE is_active = true;

CREATE INDEX products_active_name_idx
  ON public.products (name)
  WHERE is_active = true;

-- =============================================================================
-- 2. AUTOMATIC UPDATED_AT HANDLING
-- =============================================================================

CREATE OR REPLACE FUNCTION public.handle_product_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.handle_product_updated_at()
  FROM PUBLIC, anon, authenticated, service_role;

CREATE TRIGGER products_updated_at
BEFORE UPDATE ON public.products
FOR EACH ROW
EXECUTE FUNCTION public.handle_product_updated_at();

-- =============================================================================
-- 3. PRODUCT ROW LEVEL SECURITY AND PERMISSIONS
-- =============================================================================

ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products FORCE ROW LEVEL SECURITY;

CREATE POLICY products_public_read_active
  ON public.products
  FOR SELECT
  TO anon, authenticated
  USING (is_active = true);

-- Public clients cannot insert, update, or delete products.
-- Product writes must use protected server-side APIs.

REVOKE ALL ON TABLE public.products
  FROM PUBLIC, anon, authenticated, service_role;

GRANT SELECT ON TABLE public.products
  TO anon, authenticated;

GRANT ALL ON TABLE public.products
  TO service_role;

-- Verify the expected Supabase service-role configuration.
DO $$
DECLARE
  service_role_bypasses_rls boolean;
BEGIN
  SELECT rolbypassrls
    INTO service_role_bypasses_rls
    FROM pg_roles
   WHERE rolname = 'service_role';

  IF service_role_bypasses_rls IS DISTINCT FROM true THEN
    RAISE EXCEPTION
      'Expected service_role to have BYPASSRLS. Refusing to install product catalog permissions.';
  END IF;
END;
$$;

-- =============================================================================
-- 4. INVENTORY RESERVATION TRACKING
-- =============================================================================

-- Existing orders were created before inventory reservation.
-- Mark them false so cancelling historical orders never adds stock.

ALTER TABLE public.orders
  ADD COLUMN IF NOT EXISTS inventory_reserved boolean
  NOT NULL DEFAULT false;

-- =============================================================================
-- 5. ATOMIC CHECKOUT AND INVENTORY RESERVATION
-- =============================================================================

CREATE OR REPLACE FUNCTION public.place_hardware_order(
  p_order_number text,
  p_customer_name text,
  p_customer_phone text,
  p_delivery_subcity text,
  p_payment_method text,
  p_items jsonb
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $$
DECLARE
  v_input jsonb;
  v_product public.products%ROWTYPE;
  v_order_id uuid;
  v_order_items jsonb := '[]'::jsonb;
  v_total numeric(14, 2) := 0;
  v_quantity integer;
  v_item_count integer;
BEGIN

  -- -------------------------------------------------------------------------
  -- Validate customer and order information
  -- -------------------------------------------------------------------------

  IF p_order_number IS NULL
     OR char_length(btrim(p_order_number)) NOT BETWEEN 1 AND 100 THEN
    RAISE EXCEPTION 'Invalid order reference.';
  END IF;

  IF p_customer_name IS NULL
     OR char_length(btrim(p_customer_name)) NOT BETWEEN 2 AND 150 THEN
    RAISE EXCEPTION 'Invalid customer name.';
  END IF;

  IF p_customer_phone IS NULL
     OR char_length(btrim(p_customer_phone)) NOT BETWEEN 5 AND 30 THEN
    RAISE EXCEPTION 'Invalid customer phone number.';
  END IF;

  IF p_delivery_subcity IS NULL
     OR char_length(btrim(p_delivery_subcity)) NOT BETWEEN 2 AND 100 THEN
    RAISE EXCEPTION 'Invalid delivery location.';
  END IF;

  IF p_payment_method IS DISTINCT FROM 'Cash on Delivery' THEN
    RAISE EXCEPTION 'Unsupported payment method.';
  END IF;

  IF p_items IS NULL OR jsonb_typeof(p_items) <> 'array' THEN
    RAISE EXCEPTION 'Invalid order items.';
  END IF;

  v_item_count := jsonb_array_length(p_items);

  IF v_item_count < 1 OR v_item_count > 20 THEN
    RAISE EXCEPTION
      'An order must contain between 1 and 20 products.';
  END IF;

  -- -------------------------------------------------------------------------
  -- Validate product IDs and quantities
  -- -------------------------------------------------------------------------

  IF EXISTS (
    SELECT 1
    FROM jsonb_array_elements(p_items) AS item(value)
    WHERE jsonb_typeof(item.value) <> 'object'
       OR COALESCE(item.value->>'id', '') !~
          '^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$'
       OR COALESCE(item.value->>'quantity', '') !~ '^[0-9]+$'
       OR (item.value->>'quantity')::numeric NOT BETWEEN 1 AND 100
  ) THEN
    RAISE EXCEPTION 'One or more order items are invalid.';
  END IF;

  -- Reject duplicate product IDs.
  IF (
    SELECT count(*)
    FROM jsonb_array_elements(p_items)
  ) <> (
    SELECT count(DISTINCT lower(value->>'id'))
    FROM jsonb_array_elements(p_items)
  ) THEN
    RAISE EXCEPTION
      'Duplicate products are not allowed in an order.';
  END IF;

  -- -------------------------------------------------------------------------
  -- Lock and validate all products in a consistent order.
  -- This prevents concurrent checkouts from overselling stock.
  -- -------------------------------------------------------------------------

  FOR v_input IN
    SELECT value
    FROM jsonb_array_elements(p_items)
    ORDER BY lower(value->>'id')
  LOOP

    v_quantity := (v_input->>'quantity')::integer;

    SELECT *
      INTO v_product
      FROM public.products
     WHERE id = (v_input->>'id')::uuid
       AND is_active = true
     FOR UPDATE;

    IF NOT FOUND THEN
      RAISE EXCEPTION
        'A selected product is no longer available.';
    END IF;

    IF v_product.stock_quantity < v_quantity THEN
      RAISE EXCEPTION
        'Insufficient stock for product: %',
        v_product.name;
    END IF;

    -- Always use database prices, never client-supplied prices.
    v_total := v_total + (v_product.price * v_quantity);

    v_order_items := v_order_items || jsonb_build_array(
      jsonb_build_object(
        'id', v_product.id,
        'name', v_product.name,
        'price', v_product.price,
        'quantity', v_quantity
      )
    );

  END LOOP;

  -- -------------------------------------------------------------------------
  -- Reserve inventory
  -- -------------------------------------------------------------------------

  FOR v_input IN
    SELECT value
    FROM jsonb_array_elements(v_order_items)
  LOOP

    UPDATE public.products
       SET stock_quantity =
         stock_quantity - (v_input->>'quantity')::integer
     WHERE id = (v_input->>'id')::uuid;

  END LOOP;

  -- -------------------------------------------------------------------------
  -- Create the order
  -- Order insertion and stock reservation share one transaction.
  -- -------------------------------------------------------------------------

  INSERT INTO public.orders (
    order_number,
    customer_name,
    customer_phone,
    delivery_subcity,
    payment_method,
    items,
    total_amount,
    status,
    inventory_reserved
  )
  VALUES (
    btrim(p_order_number),
    btrim(p_customer_name),
    btrim(p_customer_phone),
    btrim(p_delivery_subcity),
    p_payment_method,
    v_order_items,
    v_total,
    'Pending',
    true
  )
  RETURNING id INTO v_order_id;

  RETURN jsonb_build_object(
    'id', v_order_id,
    'order_number', btrim(p_order_number),
    'total_amount', v_total,
    'status', 'Pending'
  );

END;
$$;

-- =============================================================================
-- 6. ORDER STATUS AND INVENTORY RESTORATION
-- =============================================================================

CREATE OR REPLACE FUNCTION public.set_order_status_and_inventory(
  p_order_id uuid,
  p_status text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $$
DECLARE
  v_order public.orders%ROWTYPE;
  v_restore record;
  v_stock integer;
BEGIN

  -- Validate the requested status.
  IF p_status IS NULL OR p_status NOT IN (
    'Pending',
    'Processing',
    'Out for Delivery',
    'Delivered',
    'Cancelled'
  ) THEN
    RAISE EXCEPTION 'Invalid order status.';
  END IF;

  -- Lock the order to prevent concurrent status changes.
  SELECT *
    INTO v_order
    FROM public.orders
   WHERE id = p_order_id
   FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Order not found.';
  END IF;

  -- Repeating the current status is safe.
  IF v_order.status = p_status THEN
    RETURN jsonb_build_object(
      'id', v_order.id,
      'status', v_order.status
    );
  END IF;

  -- Cancelled orders cannot be reopened.
  IF v_order.status = 'Cancelled' THEN
    RAISE EXCEPTION
      'Cancelled orders cannot be reopened.';
  END IF;

  -- -------------------------------------------------------------------------
  -- Restore inventory only for orders that reserved stock.
  -- Historical orders are excluded.
  -- -------------------------------------------------------------------------

  IF p_status = 'Cancelled' AND v_order.inventory_reserved THEN

    IF jsonb_typeof(v_order.items) <> 'array' THEN
      RAISE EXCEPTION 'Order inventory data is invalid.';
    END IF;

    -- Aggregate duplicate product IDs and lock in a consistent order.
    FOR v_restore IN
      SELECT
        (item.value->>'id')::uuid AS product_id,
        sum((item.value->>'quantity')::integer)::integer AS quantity
      FROM jsonb_array_elements(v_order.items) AS item(value)
      GROUP BY (item.value->>'id')::uuid
      ORDER BY (item.value->>'id')::uuid
    LOOP

      SELECT stock_quantity
        INTO v_stock
        FROM public.products
       WHERE id = v_restore.product_id
       FOR UPDATE;

      IF NOT FOUND THEN
        RAISE EXCEPTION
          'Cannot restore inventory: a product from this order no longer exists.';
      END IF;

      IF v_stock > 2147483647 - v_restore.quantity THEN
        RAISE EXCEPTION
          'Inventory quantity exceeds the supported limit.';
      END IF;

      UPDATE public.products
         SET stock_quantity = stock_quantity + v_restore.quantity
       WHERE id = v_restore.product_id;

    END LOOP;

  END IF;

  -- -------------------------------------------------------------------------
  -- Update status.
  -- Mark inventory as no longer reserved after cancellation.
  -- -------------------------------------------------------------------------

  UPDATE public.orders
     SET
       status = p_status,
       inventory_reserved = CASE
         WHEN p_status = 'Cancelled' THEN false
         ELSE inventory_reserved
       END
   WHERE id = p_order_id;

  RETURN jsonb_build_object(
    'id', p_order_id,
    'status', p_status
  );

END;
$$;

-- =============================================================================
-- 7. RESTRICT FUNCTION EXECUTION
-- =============================================================================

REVOKE ALL ON FUNCTION public.place_hardware_order(
  text,
  text,
  text,
  text,
  text,
  jsonb
) FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION public.place_hardware_order(
  text,
  text,
  text,
  text,
  text,
  jsonb
) TO service_role;

REVOKE ALL ON FUNCTION public.set_order_status_and_inventory(
  uuid,
  text
) FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION public.set_order_status_and_inventory(
  uuid,
  text
) TO service_role;

COMMIT;

-- =============================================================================
-- END OF REVIEW-ONLY MIGRATION
-- =============================================================================

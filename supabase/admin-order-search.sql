CREATE OR REPLACE FUNCTION public.search_admin_order_ids(
    search_term TEXT
)
RETURNS SETOF UUID
LANGUAGE SQL
STABLE
SECURITY INVOKER
SET search_path = ''
AS $$
    SELECT o.id
    FROM public.orders AS o
    WHERE
        o.order_number ILIKE '%' || search_term || '%'
        OR o.customer_name ILIKE '%' || search_term || '%'
        OR o.customer_phone ILIKE '%' || search_term || '%'
        OR o.delivery_subcity ILIKE '%' || search_term || '%'
        OR o.payment_method ILIKE '%' || search_term || '%'
        OR EXISTS (
            SELECT 1
            FROM jsonb_array_elements(o.items) AS item
            WHERE item->>'name' ILIKE '%' || search_term || '%'
        );
$$;

REVOKE ALL ON FUNCTION public.search_admin_order_ids(TEXT)
FROM PUBLIC;

REVOKE ALL ON FUNCTION public.search_admin_order_ids(TEXT)
FROM anon;

REVOKE ALL ON FUNCTION public.search_admin_order_ids(TEXT)
FROM authenticated;

GRANT EXECUTE ON FUNCTION public.search_admin_order_ids(TEXT)
TO service_role;
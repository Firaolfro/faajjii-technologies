
CREATE OR REPLACE FUNCTION public.get_admin_orders_search_page(
    p_search_term TEXT,
    p_page_number INTEGER,
    p_page_size INTEGER
)
RETURNS JSONB
LANGUAGE SQL
STABLE
SECURITY INVOKER
SET search_path = ''
AS $$
    WITH filtered_orders AS MATERIALIZED (
        SELECT
            o.id,
            o.order_number,
            o.customer_name,
            o.customer_phone,
            o.delivery_subcity,
            o.payment_method,
            o.items,
            o.total_amount,
            o.status,
            o.created_at
        FROM public.orders AS o
        WHERE
            COALESCE(p_search_term, '') = ''
            OR (
                o.order_number ILIKE '%' || p_search_term || '%'
                OR o.customer_name ILIKE '%' || p_search_term || '%'
                OR o.customer_phone ILIKE '%' || p_search_term || '%'
                OR o.delivery_subcity ILIKE '%' || p_search_term || '%'
                OR o.payment_method ILIKE '%' || p_search_term || '%'
                OR EXISTS (
                    SELECT 1
                    FROM jsonb_array_elements(o.items) AS item
                    WHERE item->>'name' ILIKE '%' || p_search_term || '%'
                )
            )
    ),
    order_counts AS (
        SELECT COUNT(*)::INTEGER AS total_count
        FROM filtered_orders
    ),
    pagination AS (
        SELECT
            total_count,
            GREATEST(
                1,
                CEIL(
                    total_count::NUMERIC /
                    GREATEST(COALESCE(p_page_size, 20), 1)
                )::INTEGER
            ) AS total_pages,
            GREATEST(COALESCE(p_page_size, 20), 1) AS page_size
        FROM order_counts
    ),
    page_info AS (
        SELECT
            total_count,
            total_pages,
            LEAST(
                GREATEST(COALESCE(p_page_number, 1), 1),
                total_pages
            ) AS current_page,
            page_size
        FROM pagination
    ),
    page_rows AS (
        SELECT f.*
        FROM filtered_orders AS f
        CROSS JOIN page_info AS p
        ORDER BY f.created_at DESC, f.id DESC
        LIMIT (SELECT page_size FROM page_info)
        OFFSET (
            SELECT (current_page - 1) * page_size
            FROM page_info
        )
    )
    SELECT jsonb_build_object(
        'totalCount', p.total_count,
        'totalPages', p.total_pages,
        'currentPage', p.current_page,
        'rows',
        COALESCE(
            (
                SELECT jsonb_agg(
                    to_jsonb(r)
                    ORDER BY r.created_at DESC, r.id DESC
                )
                FROM page_rows AS r
            ),
            '[]'::JSONB
        )
    )
    FROM page_info AS p;
$$;

REVOKE ALL ON FUNCTION public.get_admin_orders_search_page(TEXT, INTEGER, INTEGER)
FROM PUBLIC;

REVOKE ALL ON FUNCTION public.get_admin_orders_search_page(TEXT, INTEGER, INTEGER)
FROM anon;

REVOKE ALL ON FUNCTION public.get_admin_orders_search_page(TEXT, INTEGER, INTEGER)
FROM authenticated;

GRANT EXECUTE ON FUNCTION public.get_admin_orders_search_page(TEXT, INTEGER, INTEGER)
TO service_role;

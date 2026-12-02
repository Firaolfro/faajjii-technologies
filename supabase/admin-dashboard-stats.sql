CREATE OR REPLACE FUNCTION public.get_admin_dashboard_stats()
RETURNS JSON
LANGUAGE SQL
STABLE
SECURITY INVOKER
SET search_path = ''
AS $$
    SELECT json_build_object(
        'grossRevenue',
        COALESCE(
            (
                SELECT SUM(total_amount)
                FROM public.orders
                WHERE status <> 'Cancelled'
            ),
            0
        ),
        'pendingOrderCount',
        (SELECT COUNT(*) FROM public.orders WHERE status = 'Pending'),
        'totalOrders',
        (SELECT COUNT(*) FROM public.orders),
        'newInquiryCount',
        (SELECT COUNT(*) FROM public.inquiries WHERE status = 'New'),
        'totalInquiries',
        (SELECT COUNT(*) FROM public.inquiries),
        'totalApplications',
        (SELECT COUNT(*) FROM public.job_applications)
    );
$$;

REVOKE ALL ON FUNCTION public.get_admin_dashboard_stats() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.get_admin_dashboard_stats() FROM anon;
REVOKE ALL ON FUNCTION public.get_admin_dashboard_stats() FROM authenticated;
GRANT EXECUTE ON FUNCTION public.get_admin_dashboard_stats() TO service_role;

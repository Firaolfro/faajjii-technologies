-- =============================================================================
-- FAAJJI TECHNOLOGIES: ADMIN PRODUCT MANAGEMENT GRANT
-- Migration: 20261204184500_admin_products_insert_grant.sql
--
-- REVIEW-ONLY MIGRATION.
-- DO NOT EXECUTE UNTIL EXPLICITLY APPROVED.
--
-- Grants INSERT on public.products to service_role so authorized server-side
-- admin APIs can create products. Deactivation (is_active = false) is used
-- instead of DELETE to preserve order history.
-- =============================================================================

BEGIN;

GRANT INSERT ON TABLE public.products
  TO service_role;

COMMIT;

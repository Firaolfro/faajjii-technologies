-- =============================================================================
-- FAAJJI TECHNOLOGIES: WP3 MVP-3 INQUIRY QUOTATION & FOLLOW-UP FIELDS
-- Migration: 20261204205000_inquiry_quotation_fields.sql
--
-- REVIEW-ONLY MIGRATION.
-- DO NOT EXECUTE UNTIL EXPLICITLY APPROVED.
--
-- Adds private internal admin notes and customer-visible quotation/proposal
-- fields to public.inquiries while preserving existing RLS and privileges.
-- =============================================================================

BEGIN;

ALTER TABLE public.inquiries
  ADD COLUMN IF NOT EXISTS admin_notes TEXT
    CHECK (admin_notes IS NULL OR pg_catalog.char_length(admin_notes) <= 4000),
  ADD COLUMN IF NOT EXISTS proposal_summary TEXT
    CHECK (proposal_summary IS NULL OR pg_catalog.char_length(proposal_summary) <= 4000),
  ADD COLUMN IF NOT EXISTS quoted_amount_etb NUMERIC(14, 2)
    CHECK (quoted_amount_etb IS NULL OR quoted_amount_etb >= 0),
  ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT pg_catalog.now();

CREATE OR REPLACE FUNCTION public.handle_inquiry_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  NEW.updated_at := pg_catalog.now();
  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.handle_inquiry_updated_at()
  FROM PUBLIC, anon, authenticated, service_role;

DROP TRIGGER IF EXISTS tr_inquiries_updated_at ON public.inquiries;

CREATE TRIGGER tr_inquiries_updated_at
  BEFORE UPDATE ON public.inquiries
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_inquiry_updated_at();

COMMIT;

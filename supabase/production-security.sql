-- =============================================================================
-- FAAJJI TECHNOLOGIES
-- Initial Production Database Schema
-- =============================================================================

BEGIN;

-- 1. HARDWARE STORE ORDERS
CREATE TABLE public.orders (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    order_number TEXT UNIQUE NOT NULL,
    customer_name TEXT NOT NULL,
    customer_phone TEXT NOT NULL,
    delivery_subcity TEXT NOT NULL,
    payment_method TEXT NOT NULL,
    items JSONB NOT NULL,
    total_amount NUMERIC(12, 2) NOT NULL CHECK (total_amount > 0),
    status TEXT NOT NULL DEFAULT 'Pending'
        CHECK (status IN (
            'Pending',
            'Processing',
            'Out for Delivery',
            'Delivered',
            'Cancelled'
        )),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT orders_items_array
        CHECK (jsonb_typeof(items) = 'array'),

    CONSTRAINT orders_items_not_empty
        CHECK (jsonb_array_length(items) > 0)
);

-- 2. SOFTWARE SERVICES AND BUSINESS INQUIRIES
CREATE TABLE public.inquiries (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    email TEXT NOT NULL,
    phone TEXT NOT NULL,
    service_type TEXT NOT NULL,
    budget TEXT,
    details TEXT,
    status TEXT NOT NULL DEFAULT 'New'
        CHECK (status IN (
            'New',
            'Contacted',
            'Proposal Sent',
            'Closed'
        )),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. ETHIOGATEWAYJOBS APPLICATIONS
CREATE TABLE public.job_applications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    job_id TEXT NOT NULL,
    job_title TEXT NOT NULL,
    company TEXT NOT NULL,
    applicant_name TEXT NOT NULL,
    email TEXT NOT NULL,
    phone TEXT NOT NULL,
    cover_note TEXT,
    status TEXT NOT NULL DEFAULT 'Under Review'
        CHECK (status IN (
            'Under Review',
            'Shortlisted',
            'Interviewing',
            'Rejected'
        )),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. INDEXES
CREATE INDEX orders_created_at_idx
    ON public.orders (created_at DESC);

CREATE INDEX inquiries_created_at_idx
    ON public.inquiries (created_at DESC);

CREATE INDEX job_applications_created_at_idx
    ON public.job_applications (created_at DESC);

CREATE INDEX job_applications_job_id_idx
    ON public.job_applications (job_id);

-- 5. ENABLE ROW LEVEL SECURITY
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.inquiries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.job_applications ENABLE ROW LEVEL SECURITY;

-- Intentionally create NO public or authenticated policies.
-- The Next.js server will access these tables through a server-only
-- service-role client after validating the request and admin identity.

COMMIT;

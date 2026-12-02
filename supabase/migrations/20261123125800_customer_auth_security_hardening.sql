-- =============================================================================
-- FAAJJI TECHNOLOGIES
-- UNIFIED CUSTOMER AUTHENTICATION & SECURITY HARDENING
-- Migration: 20261123125800_customer_auth_security_hardening.sql
--
-- STATUS: PROPOSED MIGRATION ONLY
-- DO NOT EXECUTE until separately reviewed and explicitly authorized.
--
-- Guarantees:
--   * Historical guest records are never linked by email.
--   * Customer access is restricted by RLS.
--   * Business-record reads are served through trusted server APIs until
--     table columns have been reviewed for safe column-level client access.
--   * Customers can read approved profile columns and update only permitted
--     profile columns.
--   * Existing functions, triggers, and RLS policies are not silently replaced.
--   * Recovery state transitions are atomic.
--   * Uncertain password-update outcomes are never silently reassigned.
--   * Business-table service_role privileges are explicitly restricted.
--
-- IMPORTANT:
--   * This migration does not provision or promote an administrator.
--   * Existing confirmed auth.users are not automatically backfilled into
--     public.profiles.
--   * Application-side authentication and authorization changes are separate.
-- =============================================================================

BEGIN;

-- =============================================================================
-- 0. FAIL-CLOSED PRECONDITION CHECKS
-- =============================================================================

DO $$
DECLARE
    v_table TEXT;
    v_count BIGINT;
BEGIN
    -- Required Supabase roles must exist.
    IF NOT EXISTS (
        SELECT 1 FROM pg_catalog.pg_roles WHERE rolname = 'anon'
    )
    OR NOT EXISTS (
        SELECT 1 FROM pg_catalog.pg_roles WHERE rolname = 'authenticated'
    )
    OR NOT EXISTS (
        SELECT 1 FROM pg_catalog.pg_roles WHERE rolname = 'service_role'
    ) THEN
        RAISE EXCEPTION
            'Precondition failed: required Supabase roles are missing.';
    END IF;

    -- FORCE ROW LEVEL SECURITY is used below. The server-only Supabase
    -- service_role must therefore have BYPASSRLS, or trusted server operations
    -- and existing SECURITY INVOKER admin RPCs may stop working.
    IF NOT EXISTS (
        SELECT 1
        FROM pg_catalog.pg_roles
        WHERE rolname = 'service_role'
          AND rolbypassrls
    ) THEN
        RAISE EXCEPTION
            'Precondition failed: service_role must have BYPASSRLS before this migration.';
    END IF;

    -- Required business tables must exist.
    FOREACH v_table IN ARRAY ARRAY[
        'orders',
        'inquiries',
        'job_applications'
    ]
    LOOP
        IF pg_catalog.to_regclass(
            pg_catalog.format('public.%I', v_table)
        ) IS NULL THEN
            RAISE EXCEPTION
                'Precondition failed: public.% does not exist.',
                v_table;
        END IF;
    END LOOP;

    IF pg_catalog.to_regclass('auth.users') IS NULL THEN
        RAISE EXCEPTION
            'Precondition failed: auth.users does not exist.';
    END IF;

    -- Do not reuse potentially incompatible security tables.
    IF pg_catalog.to_regclass('public.profiles') IS NOT NULL
       OR pg_catalog.to_regclass('public.auth_recovery_states') IS NOT NULL
       OR pg_catalog.to_regclass('public.auth_recovery_tickets') IS NOT NULL
       OR pg_catalog.to_regclass('public.admin_security_settings') IS NOT NULL
       OR pg_catalog.to_regclass('public.admin_revoked_sessions') IS NOT NULL
    THEN
        RAISE EXCEPTION
            'Precondition failed: one or more proposed security tables already exist. Inspect their complete definitions first.';
    END IF;

    -- Do not silently reuse an existing ownership column.
    IF EXISTS (
        SELECT 1
        FROM information_schema.columns
        WHERE table_schema = 'public'
          AND table_name IN (
              'orders',
              'inquiries',
              'job_applications'
          )
          AND column_name = 'user_id'
    ) THEN
        RAISE EXCEPTION
            'Precondition failed: a business table already has user_id. Inspect its type, foreign key, and delete behavior.';
    END IF;

    -- Fail closed if ANY explicit column-level grants exist on these
    -- business tables. Table-level REVOKE does not reliably remove
    -- separately granted column privileges.
    --
    -- This includes PUBLIC, anon, authenticated, service_role, and any
    -- other role. Review and reconcile such grants before this migration.
    IF EXISTS (
        SELECT 1
        FROM pg_catalog.pg_attribute a
        JOIN pg_catalog.pg_class c
          ON c.oid = a.attrelid
        JOIN pg_catalog.pg_namespace n
          ON n.oid = c.relnamespace
        CROSS JOIN LATERAL pg_catalog.aclexplode(a.attacl) acl
        WHERE n.nspname = 'public'
          AND c.relname IN (
              'orders',
              'inquiries',
              'job_applications'
          )
          AND a.attnum > 0
          AND NOT a.attisdropped
    ) THEN
        RAISE EXCEPTION
            'Precondition failed: explicit column-level grants exist on a business table. Inspect and reconcile them before proceeding.';
    END IF;

    -- Do not silently leave table-level grants to unknown application roles.
    -- PUBLIC grants are allowed here because they are explicitly revoked below.
    -- Grants to anon, authenticated, and service_role are also reconciled below.
    IF EXISTS (
        SELECT 1
        FROM pg_catalog.pg_class c
        JOIN pg_catalog.pg_namespace n
          ON n.oid = c.relnamespace
        CROSS JOIN LATERAL pg_catalog.aclexplode(
            COALESCE(
                c.relacl,
                pg_catalog.acldefault('r', c.relowner)
            )
        ) acl
        LEFT JOIN pg_catalog.pg_roles gr
          ON gr.oid = acl.grantee
        WHERE n.nspname = 'public'
          AND c.relname IN ('orders', 'inquiries', 'job_applications')
          AND acl.grantee <> c.relowner
          AND acl.grantee <> 0
          AND COALESCE(gr.rolname, '') NOT IN (
              'anon',
              'authenticated',
              'service_role'
          )
    ) THEN
        RAISE EXCEPTION
            'Precondition failed: unexpected table-level grants exist on a business table. Inspect the ACLs before proceeding.';
    END IF;

    -- Existing business-table policies must be reviewed, not replaced.
    SELECT COUNT(*)
    INTO v_count
    FROM pg_catalog.pg_policies
    WHERE schemaname = 'public'
      AND tablename IN (
          'orders',
          'inquiries',
          'job_applications'
      );

    IF v_count > 0 THEN
        RAISE EXCEPTION
            'Precondition failed: existing business-table RLS policies were found. Inspect their definitions first.';
    END IF;

    -- Do not reuse existing function signatures.
    IF pg_catalog.to_regprocedure(
           'public.handle_profile_updated_at()'
       ) IS NOT NULL
       OR pg_catalog.to_regprocedure(
           'public.handle_new_user()'
       ) IS NOT NULL
       OR pg_catalog.to_regprocedure(
           'public.consume_state_and_create_ticket(text,text,text,uuid,text,integer)'
       ) IS NOT NULL
       OR pg_catalog.to_regprocedure(
           'public.acquire_recovery_lease(text,uuid,uuid)'
       ) IS NOT NULL
       OR pg_catalog.to_regprocedure(
           'public.commit_ticket_consumption(uuid,uuid)'
       ) IS NOT NULL
       OR pg_catalog.to_regprocedure(
           'public.mark_ticket_uncertain(uuid,uuid)'
       ) IS NOT NULL
       OR pg_catalog.to_regprocedure(
           'public.release_recovery_lease(uuid,uuid)'
       ) IS NOT NULL
       OR pg_catalog.to_regprocedure(
           'public.check_admin_revocation(bigint,uuid)'
       ) IS NOT NULL
    THEN
        RAISE EXCEPTION
            'Precondition failed: one or more proposed function signatures already exist. Inspect them before proceeding.';
    END IF;

    -- Prevent trigger-name collisions.
    IF EXISTS (
        SELECT 1
        FROM pg_catalog.pg_trigger t
        JOIN pg_catalog.pg_class c
          ON c.oid = t.tgrelid
        JOIN pg_catalog.pg_namespace n
          ON n.oid = c.relnamespace
        WHERE NOT t.tgisinternal
          AND (
              (
                  n.nspname = 'auth'
                  AND c.relname = 'users'
                  AND t.tgname = 'trg_faajji_profile_provision'
              )
              OR
              (
                  n.nspname = 'public'
                  AND c.relname = 'profiles'
                  AND t.tgname = 'tr_profiles_updated_at'
              )
          )
    ) THEN
        RAISE EXCEPTION
            'Precondition failed: a proposed trigger name already exists.';
    END IF;
END;
$$;


-- =============================================================================
-- 1. CUSTOMER PROFILES
-- =============================================================================

CREATE TABLE public.profiles (
    id UUID PRIMARY KEY
        REFERENCES auth.users(id)
        ON DELETE CASCADE,

    email TEXT NOT NULL
        CONSTRAINT profiles_email_not_empty
        CHECK (pg_catalog.length(pg_catalog.btrim(email)) > 0),

    full_name TEXT,
    phone TEXT,

    role TEXT NOT NULL DEFAULT 'customer'
        CONSTRAINT profiles_role_valid
        CHECK (role IN ('customer', 'admin')),

    created_at TIMESTAMPTZ NOT NULL DEFAULT pg_catalog.now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT pg_catalog.now()
);

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles FORCE ROW LEVEL SECURITY;


-- Keep the profile ID, role, and creation timestamp immutable through
-- ordinary profile updates. Email synchronization is reserved for the
-- SECURITY DEFINER Auth trigger; authenticated customers receive UPDATE
-- privileges only on full_name and phone later in this migration.

CREATE FUNCTION public.handle_profile_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
    NEW.id := OLD.id;
    -- Do not freeze email: the trusted Auth trigger must synchronize verified
    -- Auth email changes. Customers have no UPDATE privilege on email.
    NEW.role := OLD.role;
    NEW.created_at := OLD.created_at;
    NEW.updated_at := pg_catalog.now();

    RETURN NEW;
END;
$$;

ALTER FUNCTION public.handle_profile_updated_at()
OWNER TO postgres;

REVOKE ALL ON FUNCTION public.handle_profile_updated_at()
FROM PUBLIC, anon, authenticated;

CREATE TRIGGER tr_profiles_updated_at
BEFORE UPDATE ON public.profiles
FOR EACH ROW
EXECUTE FUNCTION public.handle_profile_updated_at();


-- =============================================================================
-- 2. AUTH USER PROFILE PROVISIONING
-- =============================================================================

CREATE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    v_email TEXT;
    v_full_name TEXT;
    v_phone TEXT;
BEGIN
    -- Do not provision a profile until the auth email is confirmed.
    IF NEW.email IS NULL
       OR pg_catalog.btrim(NEW.email) = ''
       OR NEW.email_confirmed_at IS NULL
    THEN
        RETURN NEW;
    END IF;

    v_email := pg_catalog.lower(pg_catalog.btrim(NEW.email));

    v_full_name := NULLIF(
        pg_catalog.btrim(
            COALESCE(
                NEW.raw_user_meta_data ->> 'full_name',
                NEW.raw_user_meta_data ->> 'name',
                ''
            )
        ),
        ''
    );

    v_phone := NULLIF(
        pg_catalog.btrim(
            COALESCE(
                NEW.raw_user_meta_data ->> 'phone',
                NEW.phone,
                ''
            )
        ),
        ''
    );

    INSERT INTO public.profiles (
        id,
        email,
        full_name,
        phone,
        role
    )
    VALUES (
        NEW.id,
        v_email,
        v_full_name,
        v_phone,
        'customer'
    )
    ON CONFLICT (id) DO UPDATE
    SET email = EXCLUDED.email,
        updated_at = pg_catalog.now();

    RETURN NEW;
END;
$$;

ALTER FUNCTION public.handle_new_user()
OWNER TO postgres;

REVOKE ALL ON FUNCTION public.handle_new_user()
FROM PUBLIC, anon, authenticated;

-- Preserve all existing auth.users triggers.
-- This adds a separate profile-provisioning trigger.
CREATE TRIGGER trg_faajji_profile_provision
AFTER INSERT OR UPDATE OF email, email_confirmed_at
ON auth.users
FOR EACH ROW
EXECUTE FUNCTION public.handle_new_user();


-- =============================================================================
-- 3. PASSWORD RECOVERY TABLES
-- =============================================================================

CREATE TABLE public.auth_recovery_states (
    id UUID PRIMARY KEY DEFAULT pg_catalog.gen_random_uuid(),

    state_hash TEXT NOT NULL UNIQUE
        CHECK (state_hash ~ '^[0-9a-f]{64}$'),

    intended_flow TEXT NOT NULL
        CHECK (
            intended_flow IN (
                'admin_recovery',
                'customer_recovery'
            )
        ),

    target_email TEXT NOT NULL
        CHECK (pg_catalog.btrim(target_email) <> ''),

    expires_at TIMESTAMPTZ NOT NULL,
    consumed_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT pg_catalog.now()
);

ALTER TABLE public.auth_recovery_states ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.auth_recovery_states FORCE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.auth_recovery_states
FROM PUBLIC, anon, authenticated;

GRANT SELECT, INSERT, UPDATE
ON TABLE public.auth_recovery_states
TO service_role;

CREATE INDEX auth_recovery_states_lookup_idx
ON public.auth_recovery_states (state_hash)
WHERE consumed_at IS NULL;


CREATE TABLE public.auth_recovery_tickets (
    id UUID PRIMARY KEY DEFAULT pg_catalog.gen_random_uuid(),

    ticket_hash TEXT NOT NULL UNIQUE
        CHECK (ticket_hash ~ '^[0-9a-f]{64}$'),

    lease_id UUID,

    user_id UUID NOT NULL
        REFERENCES auth.users(id)
        ON DELETE CASCADE,

    email TEXT NOT NULL
        CHECK (pg_catalog.btrim(email) <> ''),

    flow TEXT NOT NULL
        CHECK (
            flow IN (
                'admin_recovery',
                'customer_recovery'
            )
        ),

    status TEXT NOT NULL DEFAULT 'active'
        CHECK (
            status IN (
                'active',
                'leased',
                'consumed',
                'exhausted',
                'outcome_uncertain',
                'expired'
            )
        ),

    attempt_count INT NOT NULL DEFAULT 0
        CHECK (attempt_count >= 0),

    max_attempts INT NOT NULL DEFAULT 3
        CHECK (max_attempts > 0),

    lease_expires_at TIMESTAMPTZ,
    expires_at TIMESTAMPTZ NOT NULL,
    consumed_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT pg_catalog.now(),

    CONSTRAINT recovery_attempt_count_valid
        CHECK (attempt_count <= max_attempts),

    CONSTRAINT recovery_lease_state_valid
        CHECK (
            (
                status = 'leased'
                AND lease_id IS NOT NULL
                AND lease_expires_at IS NOT NULL
            )
            OR
            (
                status <> 'leased'
                AND lease_id IS NULL
                AND lease_expires_at IS NULL
            )
        )
);

ALTER TABLE public.auth_recovery_tickets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.auth_recovery_tickets FORCE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.auth_recovery_tickets
FROM PUBLIC, anon, authenticated;

GRANT SELECT, INSERT, UPDATE
ON TABLE public.auth_recovery_tickets
TO service_role;

CREATE INDEX auth_recovery_tickets_lookup_idx
ON public.auth_recovery_tickets (ticket_hash)
WHERE status IN ('active', 'leased');

CREATE UNIQUE INDEX auth_recovery_tickets_lease_id_idx
ON public.auth_recovery_tickets (lease_id)
WHERE lease_id IS NOT NULL;


-- =============================================================================
-- 4A. CONSUME RECOVERY STATE AND CREATE TICKET
-- =============================================================================

CREATE FUNCTION public.consume_state_and_create_ticket(
    p_state_hash TEXT,
    p_expected_flow TEXT,
    p_verified_email TEXT,
    p_user_id UUID,
    p_ticket_hash TEXT,
    p_ticket_ttl_minutes INT DEFAULT 10
)
RETURNS TABLE (
    ticket_id UUID,
    issued_flow TEXT,
    expires_at TIMESTAMPTZ
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    v_state RECORD;
    v_auth_email TEXT;
    v_confirmed_at TIMESTAMPTZ;
    v_banned_until TIMESTAMPTZ;
    v_ticket_id UUID;
    v_ticket_expiry TIMESTAMPTZ;
    v_ttl INT;
    v_verified_email TEXT;
    v_auth_normalized_email TEXT;
    v_authorized_admin_email TEXT;
BEGIN
    IF p_state_hash IS NULL
       OR p_state_hash !~ '^[0-9a-f]{64}$'
    THEN
        RAISE EXCEPTION 'INVALID_STATE_HASH';
    END IF;

    IF p_ticket_hash IS NULL
       OR p_ticket_hash !~ '^[0-9a-f]{64}$'
    THEN
        RAISE EXCEPTION 'INVALID_TICKET_HASH';
    END IF;

    IF p_user_id IS NULL THEN
        RAISE EXCEPTION 'INVALID_USER_ID';
    END IF;

    IF p_expected_flow IS NULL
       OR p_expected_flow NOT IN (
           'customer_recovery',
           'admin_recovery'
       )
    THEN
        RAISE EXCEPTION 'INVALID_RECOVERY_FLOW';
    END IF;

    IF p_verified_email IS NULL
       OR pg_catalog.btrim(p_verified_email) = ''
    THEN
        RAISE EXCEPTION 'INVALID_VERIFIED_EMAIL';
    END IF;

    v_ttl := GREATEST(
        1,
        LEAST(COALESCE(p_ticket_ttl_minutes, 10), 15)
    );

    v_verified_email :=
        pg_catalog.lower(pg_catalog.btrim(p_verified_email));

    SELECT
        u.email,
        u.email_confirmed_at,
        u.banned_until
    INTO
        v_auth_email,
        v_confirmed_at,
        v_banned_until
    FROM auth.users u
    WHERE u.id = p_user_id;

    IF v_auth_email IS NULL THEN
        RAISE EXCEPTION 'USER_NOT_FOUND';
    END IF;

    IF v_confirmed_at IS NULL THEN
        RAISE EXCEPTION 'EMAIL_NOT_CONFIRMED';
    END IF;

    IF v_banned_until IS NOT NULL
       AND v_banned_until > pg_catalog.now()
    THEN
        RAISE EXCEPTION 'USER_BANNED';
    END IF;

    v_auth_normalized_email :=
        pg_catalog.lower(pg_catalog.btrim(v_auth_email));

    IF v_auth_normalized_email <> v_verified_email THEN
        RAISE EXCEPTION 'IDENTITY_MISMATCH';
    END IF;

    IF p_expected_flow = 'admin_recovery' THEN
        IF NOT EXISTS (
            SELECT 1
            FROM public.profiles p
            WHERE p.id = p_user_id
              AND p.role = 'admin'
        ) THEN
            RAISE EXCEPTION 'FORBIDDEN_ADMIN_RECOVERY';
        END IF;

        SELECT
            pg_catalog.lower(
                pg_catalog.btrim(s.authorized_admin_email)
            )
        INTO v_authorized_admin_email
        FROM public.admin_security_settings s
        WHERE s.id = 1;

        IF v_authorized_admin_email IS NULL
           OR v_authorized_admin_email <> v_auth_normalized_email
        THEN
            RAISE EXCEPTION 'ADMIN_EMAIL_NOT_AUTHORIZED';
        END IF;
    END IF;

    SELECT
        s.id,
        s.target_email,
        s.intended_flow,
        s.expires_at,
        s.consumed_at
    INTO v_state
    FROM public.auth_recovery_states s
    WHERE s.state_hash = p_state_hash
    FOR UPDATE;

    IF v_state.id IS NULL THEN
        RAISE EXCEPTION 'STATE_NOT_FOUND';
    END IF;

    IF v_state.consumed_at IS NOT NULL THEN
        RAISE EXCEPTION 'STATE_ALREADY_CONSUMED';
    END IF;

    IF v_state.expires_at <= pg_catalog.now() THEN
        RAISE EXCEPTION 'STATE_EXPIRED';
    END IF;

    IF v_state.intended_flow <> p_expected_flow THEN
        RAISE EXCEPTION 'FLOW_MISMATCH';
    END IF;

    IF pg_catalog.lower(pg_catalog.btrim(v_state.target_email))
       <> v_verified_email
    THEN
        RAISE EXCEPTION 'STATE_EMAIL_MISMATCH';
    END IF;

    UPDATE public.auth_recovery_states
    SET consumed_at = pg_catalog.now()
    WHERE id = v_state.id
      AND consumed_at IS NULL;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'STATE_CONSUMPTION_FAILED';
    END IF;

    v_ticket_expiry :=
        pg_catalog.now()
        + pg_catalog.make_interval(mins => v_ttl);

    INSERT INTO public.auth_recovery_tickets (
        ticket_hash,
        user_id,
        email,
        flow,
        status,
        attempt_count,
        max_attempts,
        expires_at
    )
    VALUES (
        p_ticket_hash,
        p_user_id,
        v_verified_email,
        p_expected_flow,
        'active',
        0,
        3,
        v_ticket_expiry
    )
    RETURNING id INTO v_ticket_id;

    RETURN QUERY
    SELECT
        v_ticket_id,
        p_expected_flow,
        v_ticket_expiry;
END;
$$;

ALTER FUNCTION public.consume_state_and_create_ticket(
    TEXT, TEXT, TEXT, UUID, TEXT, INT
) OWNER TO postgres;

REVOKE ALL ON FUNCTION public.consume_state_and_create_ticket(
    TEXT, TEXT, TEXT, UUID, TEXT, INT
)
FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION public.consume_state_and_create_ticket(
    TEXT, TEXT, TEXT, UUID, TEXT, INT
)
TO service_role;


-- =============================================================================
-- 4B. ATOMIC RECOVERY LEASE ACQUISITION
-- =============================================================================
--
-- Status meanings:
--   leased            This request owns the lease, or retried its own lease.
--   busy              Another request owns a valid lease.
--   outcome_uncertain The previous lease expired during a possible external
--                     password operation. Never automatically reassign it.
--   expired           The ticket expired before a lease was acquired.
--   exhausted         The attempt limit has been reached.
--
-- The application MUST NOT call the Auth password update for "busy",
-- "outcome_uncertain", "expired", or "exhausted".

CREATE FUNCTION public.acquire_recovery_lease(
    p_ticket_hash TEXT,
    p_lease_id UUID,
    p_user_id UUID
)
RETURNS TABLE (
    id UUID,
    attempt_count INT,
    max_attempts INT,
    ticket_status TEXT
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    v_ticket RECORD;
BEGIN
    IF p_ticket_hash IS NULL
       OR p_ticket_hash !~ '^[0-9a-f]{64}$'
       OR p_lease_id IS NULL
       OR p_user_id IS NULL
    THEN
        RETURN;
    END IF;

    SELECT *
    INTO v_ticket
    FROM public.auth_recovery_tickets
    WHERE ticket_hash = p_ticket_hash
      AND user_id = p_user_id
    FOR UPDATE;

    IF v_ticket.id IS NULL THEN
        RETURN;
    END IF;

    -- An expired lease may have been executing an external Auth operation.
    -- Do not return the ticket to active or assign a new lease.
    IF v_ticket.status = 'leased' THEN
        IF v_ticket.lease_expires_at IS NULL
           OR v_ticket.lease_expires_at <= pg_catalog.now()
           OR v_ticket.expires_at <= pg_catalog.now()
        THEN
            UPDATE public.auth_recovery_tickets
            SET status = 'outcome_uncertain',
                lease_id = NULL,
                lease_expires_at = NULL
            WHERE public.auth_recovery_tickets.id = v_ticket.id
              AND status = 'leased';

            RETURN QUERY
            SELECT
                v_ticket.id,
                v_ticket.attempt_count,
                v_ticket.max_attempts,
                'outcome_uncertain'::TEXT;
            RETURN;
        END IF;

        -- Idempotent retry by the same request.
        IF v_ticket.lease_id = p_lease_id THEN
            RETURN QUERY
            SELECT
                v_ticket.id,
                v_ticket.attempt_count,
                v_ticket.max_attempts,
                'leased'::TEXT;
            RETURN;
        END IF;

        -- Another request owns this currently valid lease.
        RETURN QUERY
        SELECT
            v_ticket.id,
            v_ticket.attempt_count,
            v_ticket.max_attempts,
            'busy'::TEXT;
        RETURN;
    END IF;

    IF v_ticket.status = 'active'
       AND v_ticket.expires_at <= pg_catalog.now()
    THEN
        UPDATE public.auth_recovery_tickets
        SET status = 'expired'
        WHERE public.auth_recovery_tickets.id = v_ticket.id
          AND status = 'active';

        RETURN QUERY
        SELECT
            v_ticket.id,
            v_ticket.attempt_count,
            v_ticket.max_attempts,
            'expired'::TEXT;
        RETURN;
    END IF;

    IF v_ticket.status = 'active'
       AND v_ticket.attempt_count >= v_ticket.max_attempts
    THEN
        UPDATE public.auth_recovery_tickets
        SET status = 'exhausted'
        WHERE public.auth_recovery_tickets.id = v_ticket.id
          AND status = 'active';

        RETURN QUERY
        SELECT
            v_ticket.id,
            v_ticket.attempt_count,
            v_ticket.max_attempts,
            'exhausted'::TEXT;
        RETURN;
    END IF;

    IF v_ticket.status = 'active' THEN
        UPDATE public.auth_recovery_tickets
        SET status = 'leased',
            lease_id = p_lease_id,
            attempt_count = attempt_count + 1,
            lease_expires_at =
                pg_catalog.now() + INTERVAL '45 seconds'
        WHERE public.auth_recovery_tickets.id = v_ticket.id
          AND status = 'active'
          AND attempt_count < max_attempts
          AND expires_at > pg_catalog.now();

        IF FOUND THEN
            RETURN QUERY
            SELECT
                v_ticket.id,
                v_ticket.attempt_count + 1,
                v_ticket.max_attempts,
                'leased'::TEXT;
            RETURN;
        END IF;
    END IF;

    RETURN QUERY
    SELECT
        v_ticket.id,
        v_ticket.attempt_count,
        v_ticket.max_attempts,
        v_ticket.status;
END;
$$;

ALTER FUNCTION public.acquire_recovery_lease(TEXT, UUID, UUID)
OWNER TO postgres;

REVOKE ALL ON FUNCTION public.acquire_recovery_lease(TEXT, UUID, UUID)
FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION public.acquire_recovery_lease(TEXT, UUID, UUID)
TO service_role;


-- =============================================================================
-- 4C. COMMIT TICKET CONSUMPTION
-- =============================================================================

CREATE FUNCTION public.commit_ticket_consumption(
    p_ticket_id UUID,
    p_lease_id UUID
)
RETURNS TABLE (affected_rows INT)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    v_count INT;
BEGIN
    IF p_ticket_id IS NULL OR p_lease_id IS NULL THEN
        RETURN QUERY SELECT 0;
        RETURN;
    END IF;

    UPDATE public.auth_recovery_tickets
    SET status = 'consumed',
        consumed_at = pg_catalog.now(),
        lease_id = NULL,
        lease_expires_at = NULL
    WHERE id = p_ticket_id
      AND lease_id = p_lease_id
      AND status = 'leased'
      AND lease_expires_at > pg_catalog.now()
      AND expires_at > pg_catalog.now();

    GET DIAGNOSTICS v_count = ROW_COUNT;

    RETURN QUERY SELECT v_count;
END;
$$;

ALTER FUNCTION public.commit_ticket_consumption(UUID, UUID)
OWNER TO postgres;

REVOKE ALL ON FUNCTION public.commit_ticket_consumption(UUID, UUID)
FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION public.commit_ticket_consumption(UUID, UUID)
TO service_role;


-- =============================================================================
-- 4D. MARK OUTCOME UNCERTAIN
-- =============================================================================

CREATE FUNCTION public.mark_ticket_uncertain(
    p_ticket_id UUID,
    p_lease_id UUID
)
RETURNS TABLE (affected_rows INT)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    v_count INT;
BEGIN
    IF p_ticket_id IS NULL OR p_lease_id IS NULL THEN
        RETURN QUERY SELECT 0;
        RETURN;
    END IF;

    UPDATE public.auth_recovery_tickets
    SET status = 'outcome_uncertain',
        lease_id = NULL,
        lease_expires_at = NULL
    WHERE id = p_ticket_id
      AND lease_id = p_lease_id
      AND status = 'leased';

    GET DIAGNOSTICS v_count = ROW_COUNT;

    RETURN QUERY SELECT v_count;
END;
$$;

ALTER FUNCTION public.mark_ticket_uncertain(UUID, UUID)
OWNER TO postgres;

REVOKE ALL ON FUNCTION public.mark_ticket_uncertain(UUID, UUID)
FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION public.mark_ticket_uncertain(UUID, UUID)
TO service_role;


-- =============================================================================
-- 4E. RELEASE LEASE AFTER KNOWN VALIDATION FAILURE
-- =============================================================================
--
-- Call ONLY when the application knows the external password update did
-- not occur. Never call after an uncertain external Auth response.

CREATE FUNCTION public.release_recovery_lease(
    p_ticket_id UUID,
    p_lease_id UUID
)
RETURNS TABLE (
    affected_rows INT,
    new_status TEXT
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    v_ticket RECORD;
    v_status TEXT;
    v_count INT;
BEGIN
    IF p_ticket_id IS NULL OR p_lease_id IS NULL THEN
        RETURN QUERY SELECT 0, NULL::TEXT;
        RETURN;
    END IF;

    SELECT
        id,
        attempt_count,
        max_attempts,
        lease_expires_at,
        expires_at
    INTO v_ticket
    FROM public.auth_recovery_tickets
    WHERE id = p_ticket_id
      AND lease_id = p_lease_id
      AND status = 'leased'
    FOR UPDATE;

    IF v_ticket.id IS NULL THEN
        RETURN QUERY SELECT 0, NULL::TEXT;
        RETURN;
    END IF;

    IF v_ticket.lease_expires_at IS NULL
       OR v_ticket.lease_expires_at <= pg_catalog.now()
    THEN
        v_status := 'outcome_uncertain';
    ELSIF v_ticket.expires_at <= pg_catalog.now() THEN
        v_status := 'expired';
    ELSIF v_ticket.attempt_count >= v_ticket.max_attempts THEN
        v_status := 'exhausted';
    ELSE
        v_status := 'active';
    END IF;

    UPDATE public.auth_recovery_tickets
    SET status = v_status,
        lease_id = NULL,
        lease_expires_at = NULL
    WHERE id = v_ticket.id
      AND status = 'leased'
      AND lease_id = p_lease_id;

    GET DIAGNOSTICS v_count = ROW_COUNT;

    RETURN QUERY SELECT v_count, v_status;
END;
$$;

ALTER FUNCTION public.release_recovery_lease(UUID, UUID)
OWNER TO postgres;

REVOKE ALL ON FUNCTION public.release_recovery_lease(UUID, UUID)
FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION public.release_recovery_lease(UUID, UUID)
TO service_role;


-- =============================================================================
-- 5. ADMIN SESSION SECURITY
-- =============================================================================

CREATE TABLE public.admin_security_settings (
    id INT PRIMARY KEY DEFAULT 1
        CHECK (id = 1),

    admin_sessions_revoked_at TIMESTAMPTZ NOT NULL
        DEFAULT pg_catalog.to_timestamp(0),

    authorized_admin_email TEXT
);

ALTER TABLE public.admin_security_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_security_settings FORCE ROW LEVEL SECURITY;

INSERT INTO public.admin_security_settings (
    id,
    admin_sessions_revoked_at
)
VALUES (
    1,
    pg_catalog.to_timestamp(0)
);


CREATE TABLE public.admin_revoked_sessions (
    session_id UUID PRIMARY KEY,

    revoked_at TIMESTAMPTZ NOT NULL
        DEFAULT pg_catalog.now(),

    expires_at TIMESTAMPTZ NOT NULL,

    CONSTRAINT revoked_session_expiry_valid
        CHECK (expires_at > revoked_at)
);

ALTER TABLE public.admin_revoked_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_revoked_sessions FORCE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.admin_security_settings
FROM PUBLIC, anon, authenticated;

REVOKE ALL ON TABLE public.admin_revoked_sessions
FROM PUBLIC, anon, authenticated;

GRANT SELECT, UPDATE
ON TABLE public.admin_security_settings
TO service_role;

GRANT SELECT, INSERT, DELETE
ON TABLE public.admin_revoked_sessions
TO service_role;


-- No administrator is automatically promoted by this migration.
-- Configure authorized_admin_email and the verified administrator profile
-- through a separately reviewed, explicitly authorized provisioning step.


CREATE FUNCTION public.check_admin_revocation(
    p_iat_seconds BIGINT,
    p_session_id UUID
)
RETURNS TABLE (is_revoked BOOLEAN)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    v_global_revoked BOOLEAN;
    v_session_revoked BOOLEAN;
BEGIN
    IF p_iat_seconds IS NULL
       OR p_iat_seconds < 1700000000
       OR p_iat_seconds >
          (EXTRACT(EPOCH FROM pg_catalog.now()) + 60)
       OR p_session_id IS NULL
    THEN
        RETURN QUERY SELECT TRUE;
        RETURN;
    END IF;

    SELECT COALESCE(
        (
            SELECT
                pg_catalog.to_timestamp(p_iat_seconds)
                <= s.admin_sessions_revoked_at
            FROM public.admin_security_settings s
            WHERE s.id = 1
        ),
        TRUE
    )
    INTO v_global_revoked;

    SELECT EXISTS (
        SELECT 1
        FROM public.admin_revoked_sessions r
        WHERE r.session_id = p_session_id
          AND r.expires_at > pg_catalog.now()
    )
    INTO v_session_revoked;

    RETURN QUERY
    SELECT (v_global_revoked OR v_session_revoked);
END;
$$;

ALTER FUNCTION public.check_admin_revocation(BIGINT, UUID)
OWNER TO postgres;

REVOKE ALL ON FUNCTION public.check_admin_revocation(BIGINT, UUID)
FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION public.check_admin_revocation(BIGINT, UUID)
TO service_role;


-- =============================================================================
-- 6. CUSTOMER OWNERSHIP COLUMNS
-- =============================================================================
--
-- Existing rows remain NULL.
-- No historical guest record is linked by email.

ALTER TABLE public.orders
ADD COLUMN user_id UUID
REFERENCES auth.users(id)
ON DELETE SET NULL;

ALTER TABLE public.inquiries
ADD COLUMN user_id UUID
REFERENCES auth.users(id)
ON DELETE SET NULL;

ALTER TABLE public.job_applications
ADD COLUMN user_id UUID
REFERENCES auth.users(id)
ON DELETE SET NULL;

CREATE INDEX orders_user_id_idx
ON public.orders (user_id)
WHERE user_id IS NOT NULL;

CREATE INDEX inquiries_user_id_idx
ON public.inquiries (user_id)
WHERE user_id IS NOT NULL;

CREATE INDEX job_applications_user_id_idx
ON public.job_applications (user_id)
WHERE user_id IS NOT NULL;


-- =============================================================================
-- 7. ROW LEVEL SECURITY AND LEAST-PRIVILEGE GRANTS
-- =============================================================================

ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders FORCE ROW LEVEL SECURITY;

ALTER TABLE public.inquiries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.inquiries FORCE ROW LEVEL SECURITY;

ALTER TABLE public.job_applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.job_applications FORCE ROW LEVEL SECURITY;


-- -----------------------------------------------------------------------------
-- 7A. ORDERS
-- -----------------------------------------------------------------------------

REVOKE ALL ON TABLE public.orders
FROM PUBLIC, anon, authenticated, service_role;

-- No direct authenticated table SELECT is granted here.
-- Customer reads must use a server API that derives user_id from the verified
-- session. Revisit column-level grants only after reviewing this table's schema.

GRANT SELECT, INSERT, UPDATE ON TABLE public.orders
TO service_role;

CREATE POLICY authenticated_select_own_orders
ON public.orders
FOR SELECT
TO authenticated
USING (auth.uid() = user_id);


-- -----------------------------------------------------------------------------
-- 7B. INQUIRIES
-- -----------------------------------------------------------------------------

REVOKE ALL ON TABLE public.inquiries
FROM PUBLIC, anon, authenticated, service_role;

-- No direct authenticated table SELECT is granted here.
-- Customer reads must use a server API that derives user_id from the verified
-- session. Revisit column-level grants only after reviewing this table's schema.

GRANT SELECT, INSERT, UPDATE ON TABLE public.inquiries
TO service_role;

CREATE POLICY authenticated_select_own_inquiries
ON public.inquiries
FOR SELECT
TO authenticated
USING (auth.uid() = user_id);


-- -----------------------------------------------------------------------------
-- 7C. JOB APPLICATIONS
-- -----------------------------------------------------------------------------

REVOKE ALL ON TABLE public.job_applications
FROM PUBLIC, anon, authenticated, service_role;

-- No direct authenticated table SELECT is granted here.
-- Customer reads must use a server API that derives user_id from the verified
-- session. Revisit column-level grants only after reviewing this table's schema.

GRANT SELECT, INSERT, UPDATE ON TABLE public.job_applications
TO service_role;

CREATE POLICY authenticated_select_own_job_applications
ON public.job_applications
FOR SELECT
TO authenticated
USING (auth.uid() = user_id);


-- -----------------------------------------------------------------------------
-- 7D. PROFILES
-- -----------------------------------------------------------------------------

REVOKE ALL ON TABLE public.profiles
FROM PUBLIC, anon, authenticated, service_role;

GRANT SELECT (
    id,
    email,
    full_name,
    phone,
    role,
    created_at,
    updated_at
)
ON TABLE public.profiles
TO authenticated;

GRANT UPDATE (full_name, phone)
ON TABLE public.profiles
TO authenticated;

GRANT SELECT, INSERT, UPDATE
ON TABLE public.profiles
TO service_role;

CREATE POLICY profiles_select_own
ON public.profiles
FOR SELECT
TO authenticated
USING (auth.uid() = id);

CREATE POLICY profiles_update_own
ON public.profiles
FOR UPDATE
TO authenticated
USING (auth.uid() = id)
WITH CHECK (auth.uid() = id);


-- =============================================================================
-- 8. FINAL SAFETY ASSERTIONS
-- =============================================================================

DO $$
DECLARE
    v_table TEXT;
BEGIN
    -- Historical guest records must remain unlinked.
    IF EXISTS (
        SELECT 1
        FROM public.orders
        WHERE user_id IS NOT NULL
    )
    OR EXISTS (
        SELECT 1
        FROM public.inquiries
        WHERE user_id IS NOT NULL
    )
    OR EXISTS (
        SELECT 1
        FROM public.job_applications
        WHERE user_id IS NOT NULL
    ) THEN
        RAISE EXCEPTION
            'Guest-record preservation assertion failed.';
    END IF;

    -- Verify RLS is enabled and forced on the customer-facing tables.
    FOREACH v_table IN ARRAY ARRAY[
        'orders',
        'inquiries',
        'job_applications',
        'profiles'
    ]
    LOOP
        IF NOT EXISTS (
            SELECT 1
            FROM pg_catalog.pg_class c
            JOIN pg_catalog.pg_namespace n
              ON n.oid = c.relnamespace
            WHERE n.nspname = 'public'
              AND c.relname = v_table
              AND c.relrowsecurity
              AND c.relforcerowsecurity
        ) THEN
            RAISE EXCEPTION
                'Final RLS verification failed for public.%.',
                v_table;
        END IF;
    END LOOP;

    -- Verify service_role does not retain direct DELETE or TRUNCATE
    -- table privileges on business records or profiles.
    IF pg_catalog.has_table_privilege(
           'service_role', 'public.orders', 'DELETE'
       )
       OR pg_catalog.has_table_privilege(
           'service_role', 'public.orders', 'TRUNCATE'
       )
       OR pg_catalog.has_table_privilege(
           'service_role', 'public.inquiries', 'DELETE'
       )
       OR pg_catalog.has_table_privilege(
           'service_role', 'public.inquiries', 'TRUNCATE'
       )
       OR pg_catalog.has_table_privilege(
           'service_role', 'public.job_applications', 'DELETE'
       )
       OR pg_catalog.has_table_privilege(
           'service_role', 'public.job_applications', 'TRUNCATE'
       )
       OR pg_catalog.has_table_privilege(
           'service_role', 'public.profiles', 'DELETE'
       )
       OR pg_catalog.has_table_privilege(
           'service_role', 'public.profiles', 'TRUNCATE'
       )
    THEN
        RAISE EXCEPTION
            'Least-privilege assertion failed: service_role has unexpected DELETE or TRUNCATE privileges.';
    END IF;

    -- Neither anon nor authenticated receives direct table-level SELECT on
    -- business records. Customer reads are served by trusted server APIs.
    IF pg_catalog.has_table_privilege(
           'anon', 'public.orders', 'SELECT'
       )
       OR pg_catalog.has_table_privilege(
           'anon', 'public.inquiries', 'SELECT'
       )
       OR pg_catalog.has_table_privilege(
           'anon', 'public.job_applications', 'SELECT'
       )
       OR pg_catalog.has_table_privilege(
           'anon', 'public.profiles', 'SELECT'
       )
       OR pg_catalog.has_table_privilege(
           'authenticated', 'public.orders', 'SELECT'
       )
       OR pg_catalog.has_table_privilege(
           'authenticated', 'public.inquiries', 'SELECT'
       )
       OR pg_catalog.has_table_privilege(
           'authenticated', 'public.job_applications', 'SELECT'
       )
    THEN
        RAISE EXCEPTION
            'Direct-access assertion failed: anon/authenticated has unexpected table-level SELECT privileges.';
    END IF;

    -- Authenticated users may read only the explicitly approved profile
    -- columns, and may update only full_name and phone.
    IF NOT pg_catalog.has_column_privilege(
           'authenticated', 'public.profiles', 'id', 'SELECT'
       )
       OR NOT pg_catalog.has_column_privilege(
           'authenticated', 'public.profiles', 'email', 'SELECT'
       )
       OR NOT pg_catalog.has_column_privilege(
           'authenticated', 'public.profiles', 'full_name', 'SELECT'
       )
       OR NOT pg_catalog.has_column_privilege(
           'authenticated', 'public.profiles', 'phone', 'SELECT'
       )
       OR NOT pg_catalog.has_column_privilege(
           'authenticated', 'public.profiles', 'role', 'SELECT'
       )
       OR pg_catalog.has_column_privilege(
           'authenticated', 'public.profiles', 'role', 'UPDATE'
       )
       OR pg_catalog.has_column_privilege(
           'authenticated', 'public.profiles', 'email', 'UPDATE'
       )
    THEN
        RAISE EXCEPTION
            'Profile privilege assertion failed: unexpected or missing column privileges.';
    END IF;
END;
$$;

COMMIT;

-- =============================================================================
-- END OF PROPOSED MIGRATION
-- =============================================================================

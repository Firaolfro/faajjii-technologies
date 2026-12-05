# Faajjii Technologies — Pre-Implementation Migration Safety Review

**Review Date:** 2026-12-03  
**Mode:** Strictly Read-Only (no SQL executed, no files modified, no DB/env/Git/deployment changes).

---

## Executive Verdicts

| Migration File | Verdict | Summary |
|---|---|---|
| `supabase/migrations/20261123125800_customer_auth_security_hardening.sql` | **READY** | Safe, atomic (`BEGIN`/`COMMIT`), fail-closed preconditions, 1:1 compatible with `admin-auth.ts` & `customer-auth.ts`. Requires separate post-migration admin provisioning SQL. |
| `supabase/migrations/20261123190000_hardware_product_catalog.sql` | **READY** | Safe, atomic (`BEGIN`/`COMMIT`), 1:1 compatible with `/api/products`, `/api/orders`, and `/api/admin/status`. Creates an empty `products` table (no sample rows). |

---

## 1. Review of `20261123125800_customer_auth_security_hardening.sql`

### Objects Created / Modified
- **Tables Created:** `public.profiles`, `public.auth_recovery_states`, `public.auth_recovery_tickets`, `public.admin_security_settings` (1 singleton row `id = 1`), `public.admin_revoked_sessions`.
- **Columns Added:** `user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL` on `public.orders`, `public.inquiries`, `public.job_applications` (with partial indexes `WHERE user_id IS NOT NULL`).
- **Triggers:** `tr_profiles_updated_at` (`BEFORE UPDATE` on `public.profiles`), `trg_faajji_profile_provision` (`AFTER INSERT OR UPDATE OF email, email_confirmed_at` on `auth.users` — preserves existing `auth.users` triggers).
- **Functions / RPCs (`SET search_path = ''`, `SECURITY DEFINER`, `service_role`-only):**
  - `handle_profile_updated_at()`, `handle_new_user()`
  - `consume_state_and_create_ticket(...)`, `acquire_recovery_lease(...)`, `commit_ticket_consumption(...)`, `mark_ticket_uncertain(...)`, `release_recovery_lease(...)`
  - `check_admin_revocation(p_iat_seconds BIGINT, p_session_id UUID)`
- **RLS & Privileges:** Enables + forces RLS on `orders`, `inquiries`, `job_applications`, `profiles`, recovery tables, and admin tables. Revokes `anon`/`authenticated` table-level `SELECT` on business tables; grants `SELECT, INSERT, UPDATE` (no `DELETE`/`TRUNCATE`) to `service_role`.

### Compatibility & Safety Checks
- **Existing Data / Guest Records:** Safe. `user_id` is nullable and never backfilled by email. Section 8 asserts all existing rows remain `user_id IS NULL`.
- **App Compatibility:**
  - `src/lib/admin-auth.ts` (`isAdminRequest()`) calls `supabaseAdmin.rpc("check_admin_revocation", { p_iat_seconds: payload.iat, p_session_id: payload.sid })` and checks `is_revoked === false` — exact parameter, role, and return-shape match.
  - `src/lib/customer-auth.ts` queries `public.profiles` and `user_id`-scoped `orders`, `inquiries`, `job_applications` via `supabaseAdmin` — exact match.
  - `POST /api/orders`, `POST /api/inquiries`, `POST /api/job-applications` use `supabaseAdmin` and omit `user_id` (`NULL`), so guest submissions continue working unchanged.
- **Idempotency / Partial Failure:** Wrapped in `BEGIN; ... COMMIT;`. Any failure rolls back atomically. Section 0 aborts before DDL if any proposed table, `user_id` column, or function signature already exists (not re-runnable after success by design).
- **No Destructive Operations:** No `DROP TABLE`, `DROP TRIGGER`, `DELETE`, or `TRUNCATE`.

---

## 2. Review of `20261123190000_hardware_product_catalog.sql`

### Objects Created / Modified
- **Table Created:** `public.products` (with `CHECK` constraints on `category`, `price > 0`, `original_price >= price`, `stock_quantity >= 0`, `image_icon`, `slug` format) + 2 partial indexes (`products_active_category_idx`, `products_active_name_idx`).
- **Column Added:** `public.orders.inventory_reserved boolean NOT NULL DEFAULT false`.
- **Trigger & Function:** `products_updated_at` → `public.handle_product_updated_at()`.
- **RPCs (`SECURITY INVOKER`, `SET search_path = ''`, `service_role`-only):**
  - `public.place_hardware_order(p_order_number, p_customer_name, p_customer_phone, p_delivery_subcity, p_payment_method, p_items)`
  - `public.set_order_status_and_inventory(p_order_id, p_status)`
- **RLS & Privileges:** Enables + forces RLS on `public.products`; `products_public_read_active` policy allows `SELECT` where `is_active = true` for `anon, authenticated`; `ALL` to `service_role`.

### Compatibility & Safety Checks
- **App Compatibility:**
  - `GET /api/products` (`src/app/api/products/route.ts`) selects exact columns from `public.products` where `is_active = true`.
  - `POST /api/orders` (`src/app/api/orders/route.ts`) calls `supabaseAdmin.rpc("place_hardware_order", ...)` with matching parameter names and handles its exact exception messages.
  - `PATCH /api/admin/status` (`src/app/api/admin/status/route.ts`) calls `supabaseAdmin.rpc("set_order_status_and_inventory", { p_order_id: id, p_status: status })` and handles its exact exception messages.
- **Inventory & Guest Checkout Consistency:**
  - `place_hardware_order` locks product rows `FOR UPDATE` in deterministic UUID order, calculates `total_amount` from DB prices, decrements `stock_quantity`, inserts `orders` with `inventory_reserved = true` and `user_id = NULL` (guest checkout preserved).
  - `set_order_status_and_inventory` locks the order `FOR UPDATE`, prevents reopening `Cancelled` orders, and restores stock **only** when `v_order.inventory_reserved` is `true` (historical orders have `inventory_reserved = false` and are never restored).
- **Idempotency / Partial Failure:** Wrapped in `BEGIN; ... COMMIT;`. Atomic rollback on error.
- **Note:** No sample products are seeded; `HardwareView` will display `"No hardware products are currently available."` until real products are inserted.

---

## 3. Execution Order & Dependencies

1. **First:** `supabase/migrations/20261123125800_customer_auth_security_hardening.sql`
2. **Second:** `supabase/migrations/20261123190000_hardware_product_catalog.sql`
3. **Third (Admin Provisioning):** Configure `admin_security_settings.authorized_admin_email` and upsert the verified admin row in `public.profiles` (`role = 'admin'`).

---

## 4. Pre-Execution & Post-Execution Verification

### Pre-Execution
- Confirm a Supabase database backup/snapshot is available in Supabase Dashboard.
- Confirm `ADMIN_EMAIL` and `ADMIN_SESSION_SECRET` are set in `.env.local` and Vercel.

### Post-Execution Verification
1. Confirm tables exist: `public.profiles`, `public.products`, `public.auth_recovery_states`, `public.auth_recovery_tickets`, `public.admin_security_settings`, `public.admin_revoked_sessions`.
2. Confirm RPCs exist in PostgREST/DB: `check_admin_revocation`, `place_hardware_order`, `set_order_status_and_inventory`.
3. Confirm historical `orders`, `inquiries`, `job_applications` still have `user_id IS NULL` and `orders.inventory_reserved = false`.
4. Test `/admin/login` → `/admin` dashboard load, `GET /api/products` (`200`), and `POST /api/orders` guest checkout (after adding at least one product).

---

## 5. Risks Requiring Explicit User Decision

1. **Authorization to execute** both migrations in Supabase SQL Editor.
2. **Admin provisioning SQL** (`authorized_admin_email` + `profiles.role = 'admin'`) — must be authorized separately after migration 1 succeeds.
3. **Initial product seeding** — `public.products` starts empty until real supplier-verified products are added.

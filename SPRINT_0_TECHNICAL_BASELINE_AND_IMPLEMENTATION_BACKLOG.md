# Faajjii Technologies — Sprint 0: Technical Baseline & Implementation Backlog

**Assessment Date:** 2026-12-03  
**Repository:** `C:\Users\F\.gemini\antigravity\scratch\faajji-technologies` (Git branch: `preview/production-update`)  
**Scope:** Strict read-only baseline assessment aligned with *Implementation & Launch-Readiness Plan (Proposed Version 1.2)*. No source files, database objects, environment variables, Git state, or deployments were modified.

---

## 1. Executive Summary

Faajjii Technologies is a Next.js 15.5.29 (App Router, React 18, TypeScript) application combining three business divisions—**Software Development & Digital Solutions**, **Technology Hardware & IT Infrastructure**, and **EthioGatewayJobs**—under one codebase backed by Supabase PostgreSQL, Supabase Auth (`@supabase/ssr`), and Upstash Redis rate limiting.

- **What works today:** Public marketing/service/contact views, `POST /api/inquiries`, `POST /api/job-applications`, Upstash rate limiting, customer/admin auth route separation (`/login`, `/register`, `/forgot-password`, `/account`, `/admin/login`, `/admin`), password recovery gating (`/auth/callback`, `/auth/update-password`), and production build/typecheck/lint.
- **Primary blocker:** Two prepared SQL migrations (`supabase/migrations/20261123125800_customer_auth_security_hardening.sql` and `supabase/migrations/20261123190000_hardware_product_catalog.sql`) have **not been executed** in Supabase. As a result, `/admin` dashboard access (`check_admin_revocation` missing), `/account` profile/record sync (`profiles` & `user_id` columns missing), and the Hardware Store catalog/checkout (`products` table & `place_hardware_order` / `set_order_status_and_inventory` RPCs missing) are currently blocked at runtime.
- **Secondary blocker:** Outbound auth emails (signup confirmation & password reset) are constrained by Supabase's default built-in SMTP rate limit until custom SMTP is configured.

---

## 2. Actual Repository and Architecture Baseline

- **Framework & Core Packages (`package.json`):**
  - `next`: `^15.5.29`, `react` / `react-dom`: `^18`, `typescript`: `^5.9.3`
  - `@supabase/ssr`: `^0.12.7`, `@supabase/supabase-js`: `^2.119.0`
  - `@upstash/ratelimit`: `^2.2.1`, `@upstash/redis`: `^1.41.0`
  - `tailwindcss`: `^3.4.1`, `lucide-react`: `^1.73.0`, `clsx`, `tailwind-merge`
- **App Router Structure (`src/app/`):**
  - `/` (`src/app/page.tsx`): Client-side tab shell (`home`, `services`, `hardware`, `digital-ethiopia`, `about`, `contact`) with `#skip-navigation`, `?tab=` sync, and auth-aware header/portal links.
  - **Customer Auth:** `/login`, `/register`, `/forgot-password`, `/account` (`src/app/account/page.tsx` + `AccountClient.tsx`).
  - **Admin Auth & Portal:** `/admin/login` (public), `/admin` (`src/app/admin/(protected)/layout.tsx` + `page.tsx`).
  - **Shared Auth:** `/auth/callback`, `/auth/update-password` (+ `POST /auth/update-password/complete`), `POST /logout`.
  - **API Routes:** `POST /api/admin/auth/login`, `GET /api/admin/data`, `PATCH /api/admin/status`, `GET /api/products`, `POST /api/orders`, `POST /api/inquiries`, `POST /api/job-applications`.
- **Middleware (`src/middleware.ts`):** Refreshes Supabase SSR session cookies via `supabase.auth.getUser()` on non-static routes. Route authorization is enforced in server layouts and API handlers.

---

## 3. Existing Functionality That Works

1. **Public Views & Navigation:** `TopHeader.tsx`, `MobileMenu.tsx`, `BottomNav.tsx`, `Footer.tsx`, `HomeView.tsx`, `ServicesView.tsx`, `AboutView.tsx`, `ContactView.tsx` render cleanly and switch tabs/routes without console errors.
2. **Public Lead & Application Submissions:**
   - `POST /api/inquiries` (`src/app/api/inquiries/route.ts`) validates input, enforces Upstash rate limiting (`10 / 10m`) and 1 MiB body limit (`request-size-guard.ts`), and inserts into `public.inquiries` via `supabaseAdmin`.
   - `POST /api/job-applications` (`src/app/api/job-applications/route.ts`) validates input against `sampleJobs` and inserts into `public.job_applications` via `supabaseAdmin`.
3. **Authentication Separation & Recovery Gate:**
   - `/admin` redirects unauthenticated requests to `/admin/login`; `/account` redirects to `/login?next=/account`; `/auth/update-password` requires both `faajjii_password_recovery` cookie and `getUser()`.
   - `POST /api/admin/auth/login` enforces `Origin`, Upstash rate limit (`5 / 15m`), `ADMIN_EMAIL`, `getClaims()`, and `httpOnly` HMAC-SHA256 `faajjii_admin_session`.
   - `GET /auth/callback` handles `error`/`error_code` (`otp_expired` → `reset_link_expired`) and PKCE recovery detection.
4. **Lazy Admin Client Initialization:** `src/lib/supabase-admin.ts` uses `getSupabaseAdmin()` + `Proxy<SupabaseClient>` so `next build` succeeds without build-time `SUPABASE_SERVICE_ROLE_KEY`.

---

## 4. Incomplete or Nonfunctional Features

1. **Hardware Catalog & Checkout (`HardwareView.tsx`, `GET /api/products`, `POST /api/orders`):** Fails at runtime (`HTTP 500`) because `public.products` and `place_hardware_order` do not exist in the connected DB yet.
2. **Admin Dashboard Data & Status Updates (`/admin`, `GET /api/admin/data`, `PATCH /api/admin/status`):** `/admin` redirects to `/admin/login` because `check_admin_revocation` RPC is not deployed; order status updates depend on `set_order_status_and_inventory` RPC (not deployed).
3. **Customer Account Profile & Linked History (`/account`, `src/lib/customer-auth.ts`):** Displays verified auth identity and a `"migration pending"` notice because `public.profiles` and `user_id` columns on `orders`/`inquiries`/`job_applications` are not deployed.
4. **Outbound Auth Emails (`/register`, `/forgot-password`):** Constrained by Supabase's default SMTP rate limit (no custom SMTP configured).
5. **EthioGatewayJobs Dynamic Platform:** Currently uses hardcoded `sampleJobs` (`src/lib/jobs.ts`), a client-side keyword-matching AI simulator (`JobsView.tsx`), and non-clickable event/course cards. No employer onboarding, verification, vacancy CRUD, or general-industry catalog exists yet.

---

## 5. Database and Supabase Assessment

- **Supabase Clients:**
  - `src/lib/supabase-browser.ts` (`createBrowserClient`, cookie-backed singleton)
  - `src/lib/supabase-server.ts` (`createServerClient` + Next.js `cookies()`)
  - `src/lib/supabase-admin.ts` (`createClient` with `SUPABASE_SERVICE_ROLE_KEY`, lazy `Proxy`, `server-only`)
- **Required Environment Variable Names (`.env.example`):** `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `ADMIN_EMAIL`, `ADMIN_SESSION_SECRET`, `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` (optional: `NEXT_PUBLIC_CHAPA_PUBLIC_KEY`).
- **Live Connected DB State (Verified via read-only PostgREST OpenAPI `GET /rest/v1/`):**
  - **Present:** `/orders`, `/inquiries`, `/job_applications`, `/rpc/get_admin_dashboard_stats`, `/rpc/search_admin_order_ids`, `/rpc/get_admin_orders_search_page`, `/rpc/rls_auto_enable`.
  - **Missing (Pending Migrations):** `/products`, `/profiles`, `/rpc/check_admin_revocation`, `/rpc/place_hardware_order`, `/rpc/set_order_status_and_inventory`, plus `auth_recovery_states`, `auth_recovery_tickets`, `admin_security_settings`, `admin_revoked_sessions`, and `user_id` ownership columns.

---

## 6. Authentication and Security Assessment

- **Strengths:**
  - Strict customer/admin separation (`faajjii_admin_session` HMAC-SHA256 cookie only minted by `POST /api/admin/auth/login` after `ADMIN_EMAIL` + `getClaims()` verification).
  - Fail-closed `isAdminRequest()` (`src/lib/admin-auth.ts`) and `getCustomerSessionContext()` (`src/lib/customer-auth.ts`).
  - `Origin` CSRF checks on `POST /api/admin/auth/login`, `POST /logout`, `PATCH /api/admin/status`, and `POST /auth/update-password/complete`.
  - Open-redirect protection (`sanitizeNextPath`, `resolveSafeCustomerNext`, `resolveSafeRedirectTarget`) rejecting `//`, `\`, `://`, `/admin`, and `/auth/update-password`.
  - 1 MiB request-size guard (`src/lib/request-size-guard.ts`) and Upstash rate limiting (`src/lib/rate-limit.ts`).
- **Remaining Security / Hardening Items:**
  1. `20261123125800_customer_auth_security_hardening.sql` must be executed (and `admin_security_settings.authorized_admin_email` + admin profile provisioned) before `/admin` and RLS hardening are active.
  2. Google OAuth is not yet configured (Phase 6).
  3. Custom SMTP is not yet configured, leaving recovery/signup emails subject to Supabase default rate limits.

---

## 7. Findings for Each of the Three Divisions

### 7.1 Software Development & Digital Solutions
- **Implemented:** `ServicesView.tsx` (service pillars, 7 ERP modules, `ErpDemoModal.tsx` interactive demo, RFP form → `POST /api/inquiries`), `ContactView.tsx` (validated inquiry form → `POST /api/inquiries`).
- **Gaps:** No database-backed service catalog/portfolio, no quotation/proposal workflow, no project milestone tracking, and no client communication/status updates beyond admin `PATCH /api/admin/status`.

### 7.2 Technology Hardware & IT Infrastructure
- **Implemented:** `HardwareView.tsx` (category filters, search, cart drawer, Cash on Delivery guest checkout UI), `GET /api/products`, `POST /api/orders` (server-side price/stock calculation via `place_hardware_order`), `PATCH /api/admin/status` (`set_order_status_and_inventory`).
- **Gaps:** Blocked on `20261123190000_hardware_product_catalog.sql` execution and initial product seeding; no admin product CRUD UI; no digital payment gateway integration (only Cash on Delivery); no supplier/procurement records or return/warranty tracking.

### 7.3 EthioGatewayJobs
- **Implemented:** `JobsView.tsx` (4 hardcoded `sampleJobs`, client-side keyword-matching AI Interview Coach, browser `window.print()` ATS CV Builder, static Career Fairs & Courses cards, application modal → `POST /api/job-applications`).
- **Gaps:** Hardcoded `sampleJobs` (`src/lib/jobs.ts`) is tech/student-focused rather than supporting **all industries, occupations, and skill levels**. Missing: database-backed `jobs` and `employers` tables, employer registration/verification, vacancy publishing/expiration, general-industry search/filtering, candidate profiles/CV persistence, and employer application review dashboard.

---

## 8. Shared Platform Gaps

- **Database:** Pending execution of both prepared migrations.
- **Notifications & Email:** No custom SMTP / transactional email notifications for orders, inquiries, or applications.
- **File Uploads:** No CV/resume or product image upload pipeline (Supabase Storage not configured).
- **Monitoring & Audit:** Console logging only; no structured audit log table or error monitoring.
- **Cleanup:** Unused backup/candidate files remain in `src/` (`AdminView.rebuild-candidate.tsx`, `route.before-product-search.ts`, `route.before-rpc-search.ts`, `HardwareView.backup.bak`, `HomeView.tsx.bak`).

---

## 9. Mock Data and Prototype Functionality Inventory

| File | Location / Symbol | Description |
|---|---|---|
| `src/lib/jobs.ts` | `sampleJobs` | 4 hardcoded tech/internship job listings used by `JobsView.tsx` and `POST /api/job-applications`. |
| `src/components/views/JobsView.tsx` | `interviewQuestions`, `handleEvaluateAnswer` | Hardcoded 2-role Q&A and keyword-based mock AI scorer (`setTimeout`). |
| `src/components/views/JobsView.tsx` | `activeSubTab === "events"` | Static Career Fair & Courses cards with non-clickable `"Register Attendance →"` / `"Start Learning →"` spans. |
| `src/components/views/ErpDemoModal.tsx` | `inventoryItems`, `employees`, `invoice*` | Intentional interactive ERP product demo with hardcoded sample data. |
| `src/app/api/admin/data/route.before-*.ts`, `AdminView.rebuild-candidate.tsx`, `*.bak` | Backup files | Unused historical backup/candidate files. |

---

## 10. Build, Lint, TypeScript and Test Results

Executed on `2026-12-03`:
- `npx tsc --noEmit`: **Passed (0 errors)**
- `npm run lint`: **Passed (0 errors; 1 pre-existing `@next/next/no-img-element` warning at `src/components/views/HardwareView.tsx:372`)**
- `npm run build`: **Passed (exit code 0; 20/20 static pages generated, all dynamic routes compiled)**
- **Automated Test Suite:** None configured in `package.json`.

---

## 11. Prioritized Integrated Development Backlog

| ID | WP | Description | Business Purpose | Existing Files | Deps | Priority | Acceptance Criteria | Testing Req | DB/Mig? | External/Ops? |
|---|---|---|---|---|---|---|---|---|---|---|
| **WP0-1** | WP0 | Review & authorize execution of `20261123125800_customer_auth_security_hardening.sql` + admin provisioning SQL | Unblock `/admin`, `profiles`, recovery tables, and RLS | `supabase/migrations/20261123125800_*.sql`, `src/lib/admin-auth.ts` | None | **Critical** | Migration runs cleanly; `check_admin_revocation` & `profiles` exist; admin login enters `/admin` | Verify `/admin` login, `/account` profile, guest records `user_id IS NULL` | **Yes** | No |
| **WP0-2** | WP0 | Review & authorize execution of `20261123190000_hardware_product_catalog.sql` | Unblock Hardware Store catalog, checkout, and inventory | `supabase/migrations/20261123190000_*.sql`, `src/app/api/products/route.ts`, `src/app/api/orders/route.ts` | None | **Critical** | `products` table & RPCs exist; `GET /api/products` returns `200` | Test catalog load, guest checkout, order cancel inventory restore | **Yes** | No |
| **WP1-1** | WP1 | Configure custom SMTP provider in Supabase Auth | Enable reliable signup & password-reset email delivery | `src/app/register/page.tsx`, `src/app/forgot-password/page.tsx` | WP0-1 | **High** | Signup & recovery emails deliver without default SMTP rate-limit | End-to-end signup verification & password reset test | No | **Yes (SMTP)** |
| **WP1-2** | WP1 | Link authenticated customer `user_id` on `POST /api/orders`, `POST /api/inquiries`, `POST /api/job-applications` while preserving guest checkout | Let logged-in customers see their own history in `/account` | `src/app/api/orders/route.ts`, `inquiries/route.ts`, `job-applications/route.ts`, `src/lib/customer-auth.ts` | WP0-1 | **High** | Logged-in submissions set `user_id`; guest submissions keep `user_id = NULL` | Test both guest and authenticated submissions | No | No |
| **WP1-3** | WP1 | Configure Google OAuth (Phase 6) | Enable Google sign-in for customers | `src/app/login/page.tsx`, `src/app/auth/callback/route.ts` | WP0-1 | **Medium** | Google OAuth signs in customer → `/account`, never `/admin` | Test OAuth callback & `/admin` rejection | No | **Yes (Google Cloud)** |
| **WP2-1** | WP2 | Add Admin Inquiry & Quotation workflow notes/responses | Support real software client tracking | `src/components/views/AdminView.tsx`, `src/app/api/admin/status/route.ts` | WP0-1 | **Medium** | Admin can record inquiry notes/proposal status | Test status/note updates in `/admin` | **Yes** | **Yes (Ops)** |
| **WP3-1** | WP3 | Build Admin Hardware Product CRUD & initial real catalog seeding | Manage real products, prices, and stock without SQL edits | `src/components/views/AdminView.tsx`, `src/app/api/products/route.ts` | WP0-2 | **High** | Admin can create/edit/deactivate products; `HardwareView` reflects changes | Test product create/update & out-of-stock behavior | No | **Yes (Suppliers)** |
| **WP3-2** | WP3 | Integrate approved digital payment (e.g., Chapa) alongside Cash on Delivery | Support online payment for hardware orders | `src/app/api/orders/route.ts`, `src/components/views/HardwareView.tsx` | WP0-2, WP3-1 | **Medium** | Payment webhook/verification updates order payment status securely | Test sandbox payment & failure rollback | **Yes** | **Yes (Chapa/Legal)** |
| **WP4-1** | WP4 | Replace `sampleJobs` with DB-backed `jobs` & `employers` tables supporting all industries/skill levels | Fulfill EthioGatewayJobs general-market scope | `src/lib/jobs.ts`, `src/components/views/JobsView.tsx`, `src/app/api/job-applications/route.ts` | WP0-1 | **High** | Jobs span all sectors/skill levels; search & filter query real DB | Test job listing, filtering, and application persistence | **Yes** | **Yes (Employers)** |
| **WP4-2** | WP4 | Implement Employer onboarding/verification & vacancy management | Allow verified employers to post/manage jobs | New `/employer` routes & APIs | WP4-1 | **Medium** | Verified employers post vacancies; unverified employers cannot publish | Test role isolation & vacancy lifecycle | **Yes** | **Yes (Ops)** |
| **WP4-3** | WP4 | Upgrade Candidate CV & Events/Courses modules (persist CV or remove static mock CTAs) | Eliminate non-functional spans in `JobsView.tsx` | `src/components/views/JobsView.tsx` | WP0-1, WP4-1 | **Low** | No dead CTAs; candidate profile/CV or resources work as advertised | UI & persistence test | **Yes** | **Yes (Content)** |
| **WP5-1** | WP5 | Clean up unused backup files (`*.bak`, `before-*`, `rebuild-candidate`) | Keep codebase maintainable | `src/app/api/admin/data/route.before-*`, `src/components/views/*` | None | **Low** | No unused backup files; `tsc`, `lint`, `build` pass | Run `tsc`, `lint`, `build` | No | No |
| **WP6-1** | WP6 | Add automated smoke/integration tests & pre-pilot security/legal checklist | Verify release readiness before pilot | `package.json` | WP0–WP5 | **Medium** | Core auth, checkout, and RLS checks automated | Run full test suite & pilot checklist | No | **Yes (Legal)** |

---

## 12. Dependencies and Parallel Implementation Opportunities

- **Critical Path:** `WP0-1` & `WP0-2` (database migrations) unblock runtime verification of `/admin`, `/account`, and `HardwareView`.
- **Parallelizable After WP0-1/WP0-2:**
  - **Track A (Shared + Software):** `WP1-2` (`user_id` linking) + `WP2-1` (inquiry workflow).
  - **Track B (Hardware):** `WP3-1` (admin product management) → `WP3-2` (payment integration).
  - **Track C (EthioGatewayJobs):** `WP4-1` (general-industry `jobs` DB) → `WP4-2` (employer portal).
  - **Independent:** `WP5-1` (backup file cleanup) can run anytime.

---

## 13. Critical Risks and Blockers

1. **Unapplied Migrations:** `/admin`, `/account` data, and Hardware Store are non-functional until `WP0-1` and `WP0-2` are authorized and executed.
2. **Default SMTP Rate Limit:** Blocks repeatable signup/recovery email testing until custom SMTP (`WP1-1`) is configured.
3. **EthioGatewayJobs Scope Gap:** Current hardcoded `sampleJobs` is tech/student-only; launching as-is would misrepresent the general-market platform.
4. **Operational/Legal Readiness:** Supplier agreements, warranty/return terms, and Ethiopian data-protection review are required before commercial pilot.

---

## 14. Recommended First Implementation Work Package

**Start with `WP0-1` and `WP0-2`** (authorizing execution of the two already-reviewed SQL migrations + admin provisioning step), followed immediately by **`WP1-2`** (`user_id` linking on orders/inquiries/applications) and **`WP3-1`** (admin product catalog management).

---

## 15. Explicit List of Matters Requiring Authorization Before Implementation

1. Executing `supabase/migrations/20261123125800_customer_auth_security_hardening.sql` and admin provisioning SQL in Supabase.
2. Executing `supabase/migrations/20261123190000_hardware_product_catalog.sql` in Supabase.
3. Configuring custom SMTP and Google OAuth credentials in Supabase Dashboard / `.env.local`.
4. Approving new database schema changes for `WP2-1` / `WP4-1` / `WP4-2`.
5. Any Git commits/pushes or Vercel production deployments.

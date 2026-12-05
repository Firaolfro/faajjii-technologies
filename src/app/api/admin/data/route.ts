import { NextRequest, NextResponse } from "next/server";
import { isAdminRequest } from "@/lib/admin-auth";
import { supabaseAdmin } from "@/lib/supabase-admin";
import type {
  OrderRow,
  AdminInquiryRow,
  ApplicationRow,
} from "@/lib/database.types";

const PAGE_SIZE = 20;
const MAX_ALLOWED_PAGE = 10000;

const NO_STORE_HEADERS = {
  "Cache-Control": "no-store, no-cache, must-revalidate, proxy-revalidate",
  Pragma: "no-cache",
  Expires: "0",
};

type Tab = "orders" | "inquiries" | "applications";

function jsonResponse(data: unknown, init?: { status?: number }) {
  return NextResponse.json(data, {
    status: init?.status ?? 200,
    headers: NO_STORE_HEADERS,
  });
}

function parseStrictPositiveInt(value: string | null): {
  valid: boolean;
  page: number;
} {
  if (value === null) {
    return { valid: true, page: 1 };
  }

  const trimmed = value.trim();

  // Strictly positive integer: no leading sign, decimals, or trailing characters.
  if (!/^[1-9]\d*$/.test(trimmed)) {
    return { valid: false, page: 1 };
  }

  const num = Number(trimmed);

  if (!Number.isSafeInteger(num) || num <= 0 || num > MAX_ALLOWED_PAGE) {
    return { valid: false, page: 1 };
  }

  return { valid: true, page: num };
}

function sanitizeSearch(input: string): string {
  // Strip PostgREST filter delimiters, operators, quotes, and wildcards.
  return input
    .replace(/[,()":\.\\%_*]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function extractMeta(
  statsRaw: unknown,
  totalCount: number,
  totalPages: number,
  currentPage: number,
) {
  const stats =
    (typeof statsRaw === "string" ? JSON.parse(statsRaw) : statsRaw) || {};

  return {
    totalCount,
    totalPages,
    currentPage,
    pageSize: PAGE_SIZE,
    grossRevenue: Number(stats.grossRevenue ?? 0),
    pendingOrderCount: Number(stats.pendingOrderCount ?? 0),
    totalOrders: Number(stats.totalOrders ?? 0),
    newInquiryCount: Number(stats.newInquiryCount ?? 0),
    totalInquiries: Number(stats.totalInquiries ?? 0),
    totalApplications: Number(stats.totalApplications ?? 0),
  };
}

export async function GET(request: NextRequest) {
  try {
    // 1. Authorization check before any database operation.
    if (!(await isAdminRequest())) {
      return jsonResponse({ error: "Unauthorized." }, { status: 403 });
    }

    const { searchParams } = new URL(request.url);

    // 2. Validate tab parameter.
    const tabParam = searchParams.get("tab") ?? "orders";

    if (
      tabParam !== "orders" &&
      tabParam !== "inquiries" &&
      tabParam !== "applications"
    ) {
      return jsonResponse(
        {
          error:
            "Invalid tab parameter. Must be 'orders', 'inquiries', or 'applications'.",
        },
        { status: 400 },
      );
    }

    const tab: Tab = tabParam;

    // 3. Strict positive-integer page validation.
    const pageParsed = parseStrictPositiveInt(searchParams.get("page"));

    if (!pageParsed.valid) {
      return jsonResponse(
        {
          error: `Invalid page parameter. Must be a strictly positive integer up to ${MAX_ALLOWED_PAGE}.`,
        },
        { status: 400 },
      );
    }

    const requestedPage = pageParsed.page;

    // 4. Validate and sanitize search input (maximum 100 characters).
    const rawSearch = searchParams.get("search");

    if (rawSearch && rawSearch.length > 100) {
      return jsonResponse(
        { error: "Search query exceeds maximum length of 100 characters." },
        { status: 400 },
      );
    }

    const sanitizedSearch = rawSearch ? sanitizeSearch(rawSearch) : "";

    // 5. Query global dashboard statistics independently via RPC.
    const statsPromise = supabaseAdmin.rpc("get_admin_dashboard_stats");

    // 6. Branch per active tab.
    if (tab === "orders") {
      const [pageRes, statsRes] = await Promise.all([
        supabaseAdmin.rpc("get_admin_orders_search_page", {
          p_search_term: sanitizedSearch,
          p_page_number: requestedPage,
          p_page_size: PAGE_SIZE,
        }),
        statsPromise,
      ]);

      if (pageRes.error) {
        console.error("Admin orders search RPC error:", pageRes.error);

        return jsonResponse(
          { error: "Failed to fetch orders data." },
          { status: 500 },
        );
      }

      if (statsRes.error) {
        console.error("Admin dashboard stats RPC error:", statsRes.error);

        return jsonResponse(
          { error: "Failed to fetch dashboard statistics." },
          { status: 500 },
        );
      }

      const pageData = pageRes.data as {
        rows?: OrderRow[];
        totalCount?: number;
        totalPages?: number;
        currentPage?: number;
      } | null;

      if (!pageData || !Array.isArray(pageData.rows)) {
        console.error("Admin orders search RPC returned invalid data.");

        return jsonResponse(
          { error: "Invalid orders data response." },
          { status: 500 },
        );
      }

      const rows = pageData.rows;
      const totalCount = Number(pageData.totalCount ?? 0);
      const totalPages = Number(pageData.totalPages ?? 1);
      const currentPage = Number(pageData.currentPage ?? 1);

      const meta = extractMeta(
        statsRes.data,
        totalCount,
        totalPages,
        currentPage,
      );

      const orders = rows.map((o) => ({
        id: o.id,
        orderNumber: o.order_number,
        customerName: o.customer_name,
        customerPhone: o.customer_phone,
        deliverySubcity: o.delivery_subcity,
        paymentMethod: o.payment_method,
        items: Array.isArray(o.items)
          ? o.items
          : typeof o.items === "string"
            ? JSON.parse(o.items)
            : [],
        totalAmount: Number(o.total_amount),
        status: o.status,
        createdAt: o.created_at ? new Date(o.created_at).toLocaleString() : "",
      }));

      return jsonResponse({
        orders,
        records: orders,
        inquiries: [],
        applications: [],
        meta,
      });
    }

    if (tab === "inquiries") {
      const INQUIRY_FULL_COLS =
        "id, name, email, phone, service_type, budget, details, status, admin_notes, proposal_summary, quoted_amount_etb, created_at, updated_at";
      const INQUIRY_BASE_COLS =
        "id, name, email, phone, service_type, budget, details, status, created_at";

      const buildInquiriesQuery = (cols: string) => {
        let q = supabaseAdmin
          .from("inquiries")
          .select(cols)
          .order("created_at", { ascending: false });

        if (sanitizedSearch) {
          q = q.or(
            `name.ilike.%${sanitizedSearch}%,service_type.ilike.%${sanitizedSearch}%`,
          );
        }

        return q;
      };

      let rows: AdminInquiryRow[] = [];
      let totalCount = 0;
      let totalPages = 1;
      let currentPage = requestedPage;
      let statsRaw: unknown = null;

      if (requestedPage === 1) {
        const buildPageOne = (cols: string) => {
          let q = supabaseAdmin
            .from("inquiries")
            .select(cols, { count: "exact" })
            .order("created_at", { ascending: false });

          if (sanitizedSearch) {
            q = q.or(
              `name.ilike.%${sanitizedSearch}%,service_type.ilike.%${sanitizedSearch}%`,
            );
          }

          return q.range(0, PAGE_SIZE - 1);
        };

        const [initialDataRes, statsRes] = await Promise.all([
          buildPageOne(INQUIRY_FULL_COLS),
          statsPromise,
        ]);

        let dataRes = initialDataRes;

        if (
          dataRes.error &&
          (dataRes.error.code === "42703" ||
            dataRes.error.message?.includes("schema cache"))
        ) {
          dataRes = await buildPageOne(INQUIRY_BASE_COLS);
        }

        if (dataRes.error) {
          console.error("Admin inquiries fetch error:", dataRes.error);

          return jsonResponse(
            { error: "Failed to fetch inquiries data." },
            { status: 500 },
          );
        }

        if (statsRes.error) {
          console.error("Admin dashboard stats RPC error:", statsRes.error);

          return jsonResponse(
            { error: "Failed to fetch dashboard statistics." },
            { status: 500 },
          );
        }

        totalCount = dataRes.count ?? 0;
        totalPages = totalCount > 0 ? Math.ceil(totalCount / PAGE_SIZE) : 1;
        currentPage = 1;
        rows = (dataRes.data as unknown as AdminInquiryRow[]) ?? [];
        statsRaw = statsRes.data;
      } else {
        let countQ = supabaseAdmin
          .from("inquiries")
          .select("id", { count: "exact", head: true });

        if (sanitizedSearch) {
          countQ = countQ.or(
            `name.ilike.%${sanitizedSearch}%,service_type.ilike.%${sanitizedSearch}%`,
          );
        }

        const [countRes, statsRes] = await Promise.all([countQ, statsPromise]);

        if (countRes.error) {
          console.error("Admin inquiries count error:", countRes.error);

          return jsonResponse(
            { error: "Failed to fetch inquiries count." },
            { status: 500 },
          );
        }

        if (statsRes.error) {
          console.error("Admin dashboard stats RPC error:", statsRes.error);

          return jsonResponse(
            { error: "Failed to fetch dashboard statistics." },
            { status: 500 },
          );
        }

        totalCount = countRes.count ?? 0;
        totalPages = totalCount > 0 ? Math.ceil(totalCount / PAGE_SIZE) : 1;
        currentPage = Math.min(requestedPage, totalPages);
        statsRaw = statsRes.data;

        if (totalCount > 0) {
          const from = (currentPage - 1) * PAGE_SIZE;
          const to = from + PAGE_SIZE - 1;

          let dataRes = await buildInquiriesQuery(INQUIRY_FULL_COLS).range(
            from,
            to,
          );

          if (
            dataRes.error &&
            (dataRes.error.code === "42703" ||
              dataRes.error.message?.includes("schema cache"))
          ) {
            dataRes = await buildInquiriesQuery(INQUIRY_BASE_COLS).range(
              from,
              to,
            );
          }

          if (dataRes.error) {
            console.error(
              "Admin inquiries clamped page query error:",
              dataRes.error,
            );

            return jsonResponse(
              { error: "Failed to fetch inquiries data." },
              { status: 500 },
            );
          }

          rows = (dataRes.data as unknown as AdminInquiryRow[]) ?? [];
        }
      }

      const meta = extractMeta(statsRaw, totalCount, totalPages, currentPage);

      const inquiries = rows.map((i) => ({
        id: i.id,
        name: i.name,
        email: i.email,
        phone: i.phone,
        serviceType: i.service_type,
        budget: i.budget ?? "",
        details: i.details ?? "",
        status: i.status,
        adminNotes: i.admin_notes ?? "",
        proposalSummary: i.proposal_summary ?? "",
        quotedAmountEtb:
          i.quoted_amount_etb !== undefined && i.quoted_amount_etb !== null
            ? Number(i.quoted_amount_etb)
            : null,
        createdAt: i.created_at ? new Date(i.created_at).toLocaleString() : "",
        updatedAt: i.updated_at
          ? new Date(i.updated_at).toLocaleString()
          : undefined,
      }));

      return jsonResponse({
        orders: [],
        inquiries,
        records: inquiries,
        applications: [],
        meta,
      });
    }

    // tab === "applications"
    const buildApplicationsQuery = () => {
      let q = supabaseAdmin
        .from("job_applications")
        .select(
          "id, job_id, job_title, company, applicant_name, email, phone, cover_note, status, created_at",
        )
        .order("created_at", { ascending: false });

      if (sanitizedSearch) {
        q = q.or(
          `applicant_name.ilike.%${sanitizedSearch}%,job_title.ilike.%${sanitizedSearch}%`,
        );
      }

      return q;
    };

    let rows: ApplicationRow[] = [];
    let totalCount = 0;
    let totalPages = 1;
    let currentPage = requestedPage;
    let statsRaw: unknown = null;

    if (requestedPage === 1) {
      let q = supabaseAdmin
        .from("job_applications")
        .select(
          "id, job_id, job_title, company, applicant_name, email, phone, cover_note, status, created_at",
          { count: "exact" },
        )
        .order("created_at", { ascending: false });

      if (sanitizedSearch) {
        q = q.or(
          `applicant_name.ilike.%${sanitizedSearch}%,job_title.ilike.%${sanitizedSearch}%`,
        );
      }

      const [dataRes, statsRes] = await Promise.all([
        q.range(0, PAGE_SIZE - 1),
        statsPromise,
      ]);

      if (dataRes.error) {
        console.error("Admin applications fetch error:", dataRes.error);

        return jsonResponse(
          { error: "Failed to fetch applications data." },
          { status: 500 },
        );
      }

      if (statsRes.error) {
        console.error("Admin dashboard stats RPC error:", statsRes.error);

        return jsonResponse(
          { error: "Failed to fetch dashboard statistics." },
          { status: 500 },
        );
      }

      totalCount = dataRes.count ?? 0;
      totalPages = totalCount > 0 ? Math.ceil(totalCount / PAGE_SIZE) : 1;
      currentPage = 1;
      rows = (dataRes.data as unknown as ApplicationRow[]) ?? [];
      statsRaw = statsRes.data;
    } else {
      let countQ = supabaseAdmin
        .from("job_applications")
        .select("id", { count: "exact", head: true });

      if (sanitizedSearch) {
        countQ = countQ.or(
          `applicant_name.ilike.%${sanitizedSearch}%,job_title.ilike.%${sanitizedSearch}%`,
        );
      }

      const [countRes, statsRes] = await Promise.all([countQ, statsPromise]);

      if (countRes.error) {
        console.error("Admin applications count error:", countRes.error);

        return jsonResponse(
          { error: "Failed to fetch applications count." },
          { status: 500 },
        );
      }

      if (statsRes.error) {
        console.error("Admin dashboard stats RPC error:", statsRes.error);

        return jsonResponse(
          { error: "Failed to fetch dashboard statistics." },
          { status: 500 },
        );
      }

      totalCount = countRes.count ?? 0;
      totalPages = totalCount > 0 ? Math.ceil(totalCount / PAGE_SIZE) : 1;
      currentPage = Math.min(requestedPage, totalPages);
      statsRaw = statsRes.data;

      if (totalCount > 0) {
        const from = (currentPage - 1) * PAGE_SIZE;
        const to = from + PAGE_SIZE - 1;

        const dataRes = await buildApplicationsQuery().range(from, to);

        if (dataRes.error) {
          console.error(
            "Admin applications clamped page query error:",
            dataRes.error,
          );

          return jsonResponse(
            { error: "Failed to fetch applications data." },
            { status: 500 },
          );
        }

        rows = (dataRes.data as unknown as ApplicationRow[]) ?? [];
      }
    }

    const meta = extractMeta(statsRaw, totalCount, totalPages, currentPage);

    const applications = rows.map((a) => ({
      id: a.id,
      jobId: a.job_id,
      jobTitle: a.job_title,
      company: a.company,
      applicantName: a.applicant_name,
      email: a.email,
      phone: a.phone,
      coverNote: a.cover_note ?? "",
      status: a.status,
      createdAt: a.created_at ? new Date(a.created_at).toLocaleString() : "",
    }));

    return jsonResponse({
      orders: [],
      inquiries: [],
      applications,
      records: applications,
      meta,
    });
  } catch (err) {
    console.error("Admin data route unhandled error:", err);

    return jsonResponse(
      { error: "An unexpected error occurred." },
      { status: 500 },
    );
  }
}

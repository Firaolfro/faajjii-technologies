import { NextRequest, NextResponse } from "next/server";
import { isAdminRequest } from "@/lib/admin-auth";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { isChapaConfigured } from "@/lib/payments";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const NO_STORE_HEADERS = {
  "Cache-Control": "no-store, no-cache, must-revalidate",
};

const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

function isValidCalendarDate(value: string): boolean {
  if (!DATE_REGEX.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().startsWith(value);
}

function isMissingTable(error: { code?: string } | null): boolean {
  return error?.code === "PGRST205" || error?.code === "42P01";
}

export async function GET(req: NextRequest) {
  if (!(await isAdminRequest())) {
    return NextResponse.json(
      { error: "Unauthorized" },
      { status: 401, headers: NO_STORE_HEADERS },
    );
  }

  const { searchParams } = new URL(req.url);
  const from = (searchParams.get("from") ?? "").trim();
  const to = (searchParams.get("to") ?? "").trim();

  if (from && !isValidCalendarDate(from)) {
    return NextResponse.json(
      { error: "Invalid 'from' calendar date. Use YYYY-MM-DD." },
      { status: 400, headers: NO_STORE_HEADERS },
    );
  }
  if (to && !isValidCalendarDate(to)) {
    return NextResponse.json(
      { error: "Invalid 'to' calendar date. Use YYYY-MM-DD." },
      { status: 400, headers: NO_STORE_HEADERS },
    );
  }
  if (from && to && from > to) {
    return NextResponse.json(
      { error: "'from' date cannot be later than 'to' date." },
      { status: 400, headers: NO_STORE_HEADERS },
    );
  }

  const fromIso = from ? `${from}T00:00:00.000Z` : null;
  const toIso = to ? `${to}T23:59:59.999Z` : null;

  const applyRange = <T extends { gte: (c: string, v: string) => T; lte: (c: string, v: string) => T }>(
    query: T,
  ): T => {
    let q = query;
    if (fromIso) q = q.gte("created_at", fromIso);
    if (toIso) q = q.lte("created_at", toIso);
    return q;
  };

  const [
    ordersRes,
    inquiriesRes,
    employersRes,
    jobsRes,
    appsRes,
    ticketsRes,
    paymentsRes,
  ] = await Promise.all([
    applyRange(
      supabaseAdmin.from("store_orders").select("id, status, total_etb"),
    ),
    applyRange(
      supabaseAdmin
        .from("inquiries")
        .select("id, status, quoted_amount_etb"),
    ),
    applyRange(
      supabaseAdmin.from("employers").select("id, verification_status"),
    ),
    applyRange(
      supabaseAdmin.from("jobs").select("id, status, moderation_status"),
    ),
    applyRange(supabaseAdmin.from("job_applications").select("id, status")),
    applyRange(
      supabaseAdmin
        .from("support_tickets")
        .select("id, status, priority, division"),
    ),
    applyRange(
      supabaseAdmin
        .from("payments")
        .select(
          "id, division, provider, tx_ref, amount_etb, status, customer_name, created_at",
        )
        .order("created_at", { ascending: false }),
    ),
  ]);

  const orders = ordersRes.data ?? [];
  const inquiries = inquiriesRes.data ?? [];
  const employers = isMissingTable(employersRes.error)
    ? []
    : (employersRes.data ?? []);
  const jobs = isMissingTable(jobsRes.error) ? [] : (jobsRes.data ?? []);
  const applications = appsRes.data ?? [];
  const tickets = isMissingTable(ticketsRes.error)
    ? []
    : (ticketsRes.data ?? []);
  const payments = isMissingTable(paymentsRes.error)
    ? []
    : (paymentsRes.data ?? []);

  // Hardware: exclude Pending and Cancelled orders from confirmed revenue
  const orderStatusCounts: Record<string, number> = {};
  let recognizedRevenueEtb = 0;
  for (const o of orders) {
    const st = String(o.status ?? "Pending");
    orderStatusCounts[st] = (orderStatusCounts[st] ?? 0) + 1;
    if (st !== "Cancelled" && st !== "Pending") {
      recognizedRevenueEtb += Number(o.total_etb ?? 0);
    }
  }

  // Software Inquiries & Quotation pipeline
  const inquiryStatusCounts: Record<string, number> = {};
  let quotedPipelineEtb = 0;
  for (const inq of inquiries) {
    const st = String(inq.status ?? "New");
    inquiryStatusCounts[st] = (inquiryStatusCounts[st] ?? 0) + 1;
    if (inq.quoted_amount_etb !== null && st !== "Closed") {
      quotedPipelineEtb += Number(inq.quoted_amount_etb ?? 0);
    }
  }

  // Payments: clearly distinguish confirmed vs pending
  let confirmedPaymentsEtb = 0;
  let pendingPaymentsEtb = 0;
  const paymentStatusCounts: Record<string, number> = {};
  for (const p of payments) {
    const st = String(p.status ?? "pending");
    paymentStatusCounts[st] = (paymentStatusCounts[st] ?? 0) + 1;
    if (st === "successful") {
      confirmedPaymentsEtb += Number(p.amount_etb ?? 0);
    } else if (st === "pending") {
      pendingPaymentsEtb += Number(p.amount_etb ?? 0);
    }
  }

  // Support
  const supportStatusCounts: Record<string, number> = {};
  for (const t of tickets) {
    const st = String(t.status ?? "open");
    supportStatusCounts[st] = (supportStatusCounts[st] ?? 0) + 1;
  }

  return NextResponse.json(
    {
      success: true,
      chapaConfigured: isChapaConfigured(),
      migrationPending: {
        jobs: isMissingTable(jobsRes.error),
        payments: isMissingTable(paymentsRes.error),
        support: isMissingTable(ticketsRes.error),
      },
      hardware: {
        totalOrders: orders.length,
        recognizedRevenueEtb,
        statusCounts: orderStatusCounts,
      },
      software: {
        totalInquiries: inquiries.length,
        quotedPipelineEtb,
        statusCounts: inquiryStatusCounts,
      },
      jobsMarketplace: {
        totalEmployers: employers.length,
        verifiedEmployers: employers.filter(
          (e) => e.verification_status === "verified",
        ).length,
        totalJobs: jobs.length,
        publishedJobs: jobs.filter((j) => j.status === "published").length,
        totalApplications: applications.length,
      },
      support: {
        totalTickets: tickets.length,
        openTickets: tickets.filter(
          (t) => t.status === "open" || t.status === "in_progress",
        ).length,
        resolvedTickets: tickets.filter(
          (t) => t.status === "resolved" || t.status === "closed",
        ).length,
        statusCounts: supportStatusCounts,
      },
      payments: {
        totalTransactions: payments.length,
        confirmedEtb: confirmedPaymentsEtb,
        pendingEtb: pendingPaymentsEtb,
        statusCounts: paymentStatusCounts,
        recent: payments.slice(0, 15).map((p) => ({
          id: p.id,
          division: p.division,
          provider: p.provider,
          txRef: p.tx_ref,
          amountEtb: p.amount_etb,
          status: p.status,
          customerName: p.customer_name,
          createdAt: p.created_at,
        })),
      },
    },
    { headers: NO_STORE_HEADERS },
  );
}

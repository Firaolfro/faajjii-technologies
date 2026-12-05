import "server-only";

import type { User } from "@supabase/supabase-js";
import { createSupabaseServerClient } from "@/lib/supabase-server";
import { supabaseAdmin } from "@/lib/supabase-admin";
import type {
  StoreOrder,
  ServiceInquiry,
  JobApplication,
} from "@/lib/types";
import type {
  OrderRow,
  InquiryRow,
  ApplicationRow,
} from "@/lib/database.types";

export interface CustomerProfile {
  id: string;
  email: string;
  fullName: string | null;
  phone: string | null;
  role: "customer" | "admin";
  createdAt: string | null;
}

export type CustomerSessionContext =
  | { authenticated: false }
  | {
      authenticated: true;
      emailVerified: false;
      user: { id: string; email: string | null };
    }
  | {
      authenticated: true;
      emailVerified: true;
      user: {
        id: string;
        email: string;
        fullName: string | null;
      };
      profile: CustomerProfile | null;
      profileMigrationPending: boolean;
      recordsMigrationPending: boolean;
      orders: StoreOrder[];
      inquiries: ServiceInquiry[];
      applications: JobApplication[];
    };

function isMissingSchemaObjectError(error: {
  code?: string;
  message?: string;
} | null): boolean {
  if (!error) return false;
  const msg = (error.message ?? "").toLowerCase();
  return (
    error.code === "PGRST205" ||
    error.code === "42P01" ||
    error.code === "42703" ||
    msg.includes("does not exist") ||
    msg.includes("could not find the table") ||
    msg.includes("schema cache")
  );
}

function getMetadataFullName(user: User): string | null {
  const meta = user.user_metadata;
  if (!meta || typeof meta !== "object") return null;
  const candidate =
    typeof meta.full_name === "string"
      ? meta.full_name
      : typeof meta.name === "string"
        ? meta.name
        : null;
  const trimmed = candidate?.trim();
  return trimmed ? trimmed : null;
}

/**
 * Returns the verified, email-confirmed user ID from the server-side
 * Supabase session, or null for guests / unverified sessions.
 */
export async function getOptionalVerifiedUserId(): Promise<string | null> {
  try {
    const supabase = await createSupabaseServerClient();
    const {
      data: { user },
      error,
    } = await supabase.auth.getUser();

    if (
      error ||
      !user ||
      !user.email ||
      !(user.email_confirmed_at || user.confirmed_at)
    ) {
      return null;
    }

    return user.id;
  } catch {
    return null;
  }
}

export async function getCustomerSessionContext(): Promise<CustomerSessionContext> {
  const supabase = await createSupabaseServerClient();

  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError || !user) {
    return { authenticated: false };
  }

  const email = user.email?.trim().toLowerCase() ?? null;
  const emailVerified = Boolean(
    email && (user.email_confirmed_at || user.confirmed_at),
  );

  if (!email || !emailVerified) {
    return {
      authenticated: true,
      emailVerified: false,
      user: { id: user.id, email },
    };
  }

  let profile: CustomerProfile | null = null;
  let profileMigrationPending = false;

  const { data: profileRow, error: profileError } = await supabase
    .from("profiles")
    .select("id, email, full_name, phone, role, created_at")
    .eq("id", user.id)
    .maybeSingle();

  if (profileError) {
    if (isMissingSchemaObjectError(profileError)) {
      profileMigrationPending = true;
    } else {
      console.error("Customer profile query error:", profileError.message);
    }
  } else if (profileRow) {
    profile = {
      id: profileRow.id,
      email: profileRow.email,
      fullName: profileRow.full_name,
      phone: profileRow.phone,
      role: profileRow.role === "admin" ? "admin" : "customer",
      createdAt: profileRow.created_at,
    };
  }

  // Query customer-owned records strictly scoped by verified user.id.
  // Historical guest records (user_id IS NULL) are never returned.
  // Never select admin_notes in customer queries.
  const queryCustomerInquiries = async () => {
    const primary = await supabaseAdmin
      .from("inquiries")
      .select(
        "id, name, email, phone, service_type, budget, details, status, proposal_summary, quoted_amount_etb, created_at, updated_at",
      )
      .eq("user_id", user.id)
      .order("created_at", { ascending: false });

    if (primary.error && isMissingSchemaObjectError(primary.error)) {
      return supabaseAdmin
        .from("inquiries")
        .select(
          "id, name, email, phone, service_type, budget, details, status, created_at",
        )
        .eq("user_id", user.id)
        .order("created_at", { ascending: false });
    }

    return primary;
  };

  const [ordersRes, inquiriesRes, applicationsRes] = await Promise.all([
    supabaseAdmin
      .from("orders")
      .select(
        "id, order_number, customer_name, customer_phone, delivery_subcity, payment_method, items, total_amount, status, created_at",
      )
      .eq("user_id", user.id)
      .order("created_at", { ascending: false }),
    queryCustomerInquiries(),
    supabaseAdmin
      .from("job_applications")
      .select(
        "id, job_id, job_title, company, applicant_name, email, phone, cover_note, status, created_at",
      )
      .eq("user_id", user.id)
      .order("created_at", { ascending: false }),
  ]);

  const recordsMigrationPending =
    isMissingSchemaObjectError(ordersRes.error) ||
    isMissingSchemaObjectError(inquiriesRes.error) ||
    isMissingSchemaObjectError(applicationsRes.error);

  const orders: StoreOrder[] =
    ordersRes.error || !ordersRes.data
      ? []
      : (ordersRes.data as unknown as OrderRow[]).map((o) => ({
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
          createdAt: o.created_at
            ? new Date(o.created_at).toLocaleString()
            : "",
        }));

  const inquiries: ServiceInquiry[] =
    inquiriesRes.error || !inquiriesRes.data
      ? []
      : (inquiriesRes.data as unknown as InquiryRow[]).map((i) => ({
          id: i.id,
          name: i.name,
          email: i.email,
          phone: i.phone,
          serviceType: i.service_type,
          budget: i.budget ?? "",
          details: i.details ?? "",
          status: i.status,
          proposalSummary: i.proposal_summary ?? "",
          quotedAmountEtb:
            i.quoted_amount_etb !== undefined && i.quoted_amount_etb !== null
              ? Number(i.quoted_amount_etb)
              : null,
          createdAt: i.created_at
            ? new Date(i.created_at).toLocaleString()
            : "",
          updatedAt: i.updated_at
            ? new Date(i.updated_at).toLocaleString()
            : undefined,
        }));

  const applications: JobApplication[] =
    applicationsRes.error || !applicationsRes.data
      ? []
      : (applicationsRes.data as unknown as ApplicationRow[]).map((a) => ({
          id: a.id,
          jobId: a.job_id,
          jobTitle: a.job_title,
          company: a.company,
          applicantName: a.applicant_name,
          email: a.email,
          phone: a.phone,
          coverNote: a.cover_note ?? "",
          status: a.status,
          createdAt: a.created_at
            ? new Date(a.created_at).toLocaleString()
            : "",
        }));

  return {
    authenticated: true,
    emailVerified: true,
    user: {
      id: user.id,
      email,
      fullName: profile?.fullName ?? getMetadataFullName(user),
    },
    profile,
    profileMigrationPending,
    recordsMigrationPending,
    orders,
    inquiries,
    applications,
  };
}

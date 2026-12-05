import { NextRequest, NextResponse } from "next/server";
import { isAdminRequest } from "@/lib/admin-auth";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { parseJsonWithSizeLimit } from "@/lib/request-size-guard";
import {
  SUPPORT_PRIORITIES,
  SUPPORT_STATUSES,
  type AdminSupportTicket,
  type SupportDivision,
  type SupportPriority,
  type SupportStatus,
} from "@/lib/payments";

export const runtime = "nodejs";

const NO_STORE_HEADERS = {
  "Cache-Control": "no-store, no-cache, must-revalidate",
};

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function isValidOrigin(req: NextRequest): boolean {
  const requestUrl = new URL(req.url);
  const origin = req.headers.get("origin");
  return Boolean(origin && origin === requestUrl.origin);
}

function mapAdminTicket(row: Record<string, unknown>): AdminSupportTicket {
  return {
    id: String(row.id ?? ""),
    userId: typeof row.user_id === "string" ? row.user_id : null,
    division: row.division as SupportDivision,
    category: String(row.category ?? "General Inquiry"),
    priority: row.priority as SupportPriority,
    status: row.status as SupportStatus,
    subject: String(row.subject ?? ""),
    description: String(row.description ?? ""),
    contactName: String(row.contact_name ?? ""),
    contactEmail: String(row.contact_email ?? ""),
    contactPhone:
      typeof row.contact_phone === "string" ? row.contact_phone : null,
    relatedReference:
      typeof row.related_reference === "string" ? row.related_reference : null,
    attachmentNote:
      typeof row.attachment_note === "string" ? row.attachment_note : null,
    customerResponse:
      typeof row.customer_response === "string" ? row.customer_response : "",
    internalNotes:
      typeof row.internal_notes === "string" ? row.internal_notes : "",
    respondedAt:
      typeof row.responded_at === "string" ? row.responded_at : null,
    createdAt: String(row.created_at ?? ""),
    updatedAt: String(row.updated_at ?? ""),
  };
}

export async function GET() {
  if (!(await isAdminRequest())) {
    return NextResponse.json(
      { error: "Unauthorized" },
      { status: 401, headers: NO_STORE_HEADERS },
    );
  }

  const { data, error } = await supabaseAdmin
    .from("support_tickets")
    .select(
      "id, user_id, division, category, priority, status, subject, description, contact_name, contact_email, contact_phone, related_reference, attachment_note, customer_response, internal_notes, responded_at, created_at, updated_at",
    )
    .order("created_at", { ascending: false });

  if (error) {
    if (error.code === "PGRST205" || error.code === "42P01") {
      return NextResponse.json(
        { success: true, tickets: [], migrationPending: true },
        { headers: NO_STORE_HEADERS },
      );
    }
    return NextResponse.json(
      { error: "Failed to load support tickets." },
      { status: 500, headers: NO_STORE_HEADERS },
    );
  }

  return NextResponse.json(
    {
      success: true,
      tickets: (data ?? []).map((r) =>
        mapAdminTicket(r as Record<string, unknown>),
      ),
    },
    { headers: NO_STORE_HEADERS },
  );
}

export async function PATCH(req: NextRequest) {
  if (!isValidOrigin(req)) {
    return NextResponse.json(
      { error: "Forbidden: Invalid request origin." },
      { status: 403, headers: NO_STORE_HEADERS },
    );
  }

  if (!(await isAdminRequest())) {
    return NextResponse.json(
      { error: "Unauthorized" },
      { status: 401, headers: NO_STORE_HEADERS },
    );
  }

  const parsed = await parseJsonWithSizeLimit(req);
  if (parsed.error) return parsed.error;

  const body = (parsed.data ?? {}) as Record<string, unknown>;
  const id = typeof body.id === "string" ? body.id.trim() : "";
  if (!UUID_REGEX.test(id)) {
    return NextResponse.json(
      { error: "Valid ticket id is required." },
      { status: 400, headers: NO_STORE_HEADERS },
    );
  }

  const updates: Record<string, unknown> = {};

  if (typeof body.category === "string") {
    const val = body.category.trim();
    if (val.length < 2 || val.length > 80) {
      return NextResponse.json(
        { error: "Category must be between 2 and 80 characters." },
        { status: 400, headers: NO_STORE_HEADERS },
      );
    }
    updates.category = val;
  }

  if (typeof body.priority === "string") {
    const val = body.priority.trim();
    if (!SUPPORT_PRIORITIES.includes(val as SupportPriority)) {
      return NextResponse.json(
        { error: "Invalid priority." },
        { status: 400, headers: NO_STORE_HEADERS },
      );
    }
    updates.priority = val;
  }

  if (typeof body.status === "string") {
    const val = body.status.trim();
    if (!SUPPORT_STATUSES.includes(val as SupportStatus)) {
      return NextResponse.json(
        { error: "Invalid status." },
        { status: 400, headers: NO_STORE_HEADERS },
      );
    }
    updates.status = val;
  }

  if (typeof body.internalNotes === "string") {
    if (body.internalNotes.length > 4000) {
      return NextResponse.json(
        { error: "Internal notes must be 4000 characters or fewer." },
        { status: 400, headers: NO_STORE_HEADERS },
      );
    }
    updates.internal_notes = body.internalNotes.trim();
  }

  if (typeof body.customerResponse === "string") {
    if (body.customerResponse.length > 4000) {
      return NextResponse.json(
        { error: "Customer response must be 4000 characters or fewer." },
        { status: 400, headers: NO_STORE_HEADERS },
      );
    }
    updates.customer_response = body.customerResponse.trim();
    updates.responded_at = updates.customer_response
      ? new Date().toISOString()
      : null;
  }

  if (Object.keys(updates).length === 0) {
    return NextResponse.json(
      { error: "No valid fields provided." },
      { status: 400, headers: NO_STORE_HEADERS },
    );
  }

  const { data, error } = await supabaseAdmin
    .from("support_tickets")
    .update(updates)
    .eq("id", id)
    .select(
      "id, user_id, division, category, priority, status, subject, description, contact_name, contact_email, contact_phone, related_reference, attachment_note, customer_response, internal_notes, responded_at, created_at, updated_at",
    )
    .maybeSingle();

  if (error) {
    return NextResponse.json(
      { error: "Failed to update support ticket." },
      { status: 500, headers: NO_STORE_HEADERS },
    );
  }
  if (!data) {
    return NextResponse.json(
      { error: "Support ticket not found." },
      { status: 404, headers: NO_STORE_HEADERS },
    );
  }

  return NextResponse.json(
    {
      success: true,
      ticket: mapAdminTicket(data as Record<string, unknown>),
    },
    { headers: NO_STORE_HEADERS },
  );
}

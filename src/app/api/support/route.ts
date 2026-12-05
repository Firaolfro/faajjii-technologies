import { NextRequest, NextResponse } from "next/server";
import { getOptionalVerifiedUserId } from "@/lib/customer-auth";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { parseJsonWithSizeLimit } from "@/lib/request-size-guard";
import {
  SUPPORT_DIVISIONS,
  type CustomerSupportTicket,
  type SupportDivision,
  type SupportPriority,
  type SupportStatus,
} from "@/lib/payments";

export const runtime = "nodejs";

const NO_STORE_HEADERS = {
  "Cache-Control": "no-store, no-cache, must-revalidate",
};

function isValidOrigin(req: NextRequest): boolean {
  const requestUrl = new URL(req.url);
  const origin = req.headers.get("origin");
  return Boolean(origin && origin === requestUrl.origin);
}

function mapCustomerTicket(
  row: Record<string, unknown>,
): CustomerSupportTicket {
  return {
    id: String(row.id ?? ""),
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
    respondedAt:
      typeof row.responded_at === "string" ? row.responded_at : null,
    createdAt: String(row.created_at ?? ""),
  };
}

export async function GET() {
  const userId = await getOptionalVerifiedUserId();
  if (!userId) {
    return NextResponse.json(
      { error: "Authentication required." },
      { status: 401, headers: NO_STORE_HEADERS },
    );
  }

  // Never select internal_notes for customer-facing responses
  const { data, error } = await supabaseAdmin
    .from("support_tickets")
    .select(
      "id, division, category, priority, status, subject, description, contact_name, contact_email, contact_phone, related_reference, attachment_note, customer_response, responded_at, created_at",
    )
    .eq("user_id", userId)
    .order("created_at", { ascending: false });

  if (error) {
    if (error.code === "PGRST205" || error.code === "42P01") {
      return NextResponse.json(
        { success: true, tickets: [], migrationPending: true },
        { headers: NO_STORE_HEADERS },
      );
    }
    return NextResponse.json(
      { error: "Failed to load support requests." },
      { status: 500, headers: NO_STORE_HEADERS },
    );
  }

  return NextResponse.json(
    {
      success: true,
      tickets: (data ?? []).map((r) =>
        mapCustomerTicket(r as Record<string, unknown>),
      ),
    },
    { headers: NO_STORE_HEADERS },
  );
}

export async function POST(req: NextRequest) {
  if (!isValidOrigin(req)) {
    return NextResponse.json(
      { error: "Forbidden: Invalid request origin." },
      { status: 403, headers: NO_STORE_HEADERS },
    );
  }

  const parsed = await parseJsonWithSizeLimit(req);
  if (parsed.error) return parsed.error;

  const body = (parsed.data ?? {}) as Record<string, unknown>;
  const userId = await getOptionalVerifiedUserId();

  const division =
    typeof body.division === "string" ? body.division.trim() : "";
  const subject = typeof body.subject === "string" ? body.subject.trim() : "";
  const description =
    typeof body.description === "string" ? body.description.trim() : "";
  const contactName =
    typeof body.contactName === "string" ? body.contactName.trim() : "";
  const contactEmail =
    typeof body.contactEmail === "string"
      ? body.contactEmail.trim().toLowerCase()
      : "";
  const contactPhone =
    typeof body.contactPhone === "string" ? body.contactPhone.trim() : "";
  const relatedReference =
    typeof body.relatedReference === "string"
      ? body.relatedReference.trim()
      : "";
  const attachmentNote =
    typeof body.attachmentNote === "string" ? body.attachmentNote.trim() : "";

  if (!SUPPORT_DIVISIONS.includes(division as SupportDivision)) {
    return NextResponse.json(
      { error: "Please select a valid business division." },
      { status: 400, headers: NO_STORE_HEADERS },
    );
  }
  if (subject.length < 3 || subject.length > 180) {
    return NextResponse.json(
      { error: "Subject must be between 3 and 180 characters." },
      { status: 400, headers: NO_STORE_HEADERS },
    );
  }
  if (description.length < 10 || description.length > 4000) {
    return NextResponse.json(
      { error: "Description must be between 10 and 4000 characters." },
      { status: 400, headers: NO_STORE_HEADERS },
    );
  }
  if (contactName.length < 2 || contactName.length > 120) {
    return NextResponse.json(
      { error: "Contact name must be between 2 and 120 characters." },
      { status: 400, headers: NO_STORE_HEADERS },
    );
  }
  if (
    contactEmail.length < 3 ||
    contactEmail.length > 254 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contactEmail)
  ) {
    return NextResponse.json(
      { error: "Please provide a valid contact email." },
      { status: 400, headers: NO_STORE_HEADERS },
    );
  }

  const { data, error } = await supabaseAdmin
    .from("support_tickets")
    .insert({
      user_id: userId,
      division,
      category: "General Inquiry",
      priority: "normal",
      status: "open",
      subject,
      description,
      contact_name: contactName,
      contact_email: contactEmail,
      contact_phone: contactPhone ? contactPhone.slice(0, 30) : null,
      related_reference: relatedReference
        ? relatedReference.slice(0, 120)
        : null,
      attachment_note: attachmentNote ? attachmentNote.slice(0, 1000) : null,
    })
    .select(
      "id, division, category, priority, status, subject, description, contact_name, contact_email, contact_phone, related_reference, attachment_note, customer_response, responded_at, created_at",
    )
    .single();

  if (error || !data) {
    if (error?.code === "PGRST205" || error?.code === "42P01") {
      return NextResponse.json(
        {
          error:
            "Support system table is not yet initialized. Apply the WP5 migration first.",
          migrationPending: true,
        },
        { status: 503, headers: NO_STORE_HEADERS },
      );
    }
    return NextResponse.json(
      { error: "Failed to submit support request." },
      { status: 500, headers: NO_STORE_HEADERS },
    );
  }

  return NextResponse.json(
    {
      success: true,
      ticket: mapCustomerTicket(data as Record<string, unknown>),
    },
    { status: 201, headers: NO_STORE_HEADERS },
  );
}

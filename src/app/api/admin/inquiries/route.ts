import { NextRequest, NextResponse } from "next/server";
import { isAdminRequest } from "@/lib/admin-auth";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { parseJsonWithSizeLimit } from "@/lib/request-size-guard";
import type { AdminInquiryRow } from "@/lib/database.types";

export const runtime = "nodejs";

const ALLOWED_INQUIRY_STATUSES = [
  "New",
  "Contacted",
  "Proposal Sent",
  "Closed",
] as const;

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const NO_STORE_HEADERS = {
  "Cache-Control": "no-store, no-cache, must-revalidate",
};

function jsonError(message: string, status: number) {
  return NextResponse.json(
    { error: message },
    { status, headers: NO_STORE_HEADERS },
  );
}

export async function PATCH(req: NextRequest) {
  try {
    const requestUrl = new URL(req.url);
    const origin = req.headers.get("origin");

    if (!origin || origin !== requestUrl.origin) {
      return jsonError("Forbidden: Invalid request origin.", 403);
    }

    if (!(await isAdminRequest())) {
      return jsonError("Unauthorized.", 403);
    }

    const parsed = await parseJsonWithSizeLimit(req);
    if (parsed.error) {
      parsed.error.headers.set("Cache-Control", NO_STORE_HEADERS["Cache-Control"]);
      return parsed.error;
    }

    const body = parsed.data;
    if (typeof body !== "object" || body === null || Array.isArray(body)) {
      return jsonError("Request body must be a JSON object.", 400);
    }

    const raw = body as Record<string, unknown>;
    if (typeof raw.id !== "string" || !UUID_REGEX.test(raw.id)) {
      return jsonError("Invalid inquiry ID.", 400);
    }

    const updates: Record<string, unknown> = {};

    if ("status" in raw) {
      if (
        typeof raw.status !== "string" ||
        !ALLOWED_INQUIRY_STATUSES.includes(
          raw.status as (typeof ALLOWED_INQUIRY_STATUSES)[number],
        )
      ) {
        return jsonError("Invalid inquiry status.", 400);
      }
      updates.status = raw.status;
    }

    if ("adminNotes" in raw) {
      if (raw.adminNotes === null || raw.adminNotes === "") {
        updates.admin_notes = null;
      } else if (typeof raw.adminNotes === "string") {
        const trimmed = raw.adminNotes.trim();
        if (trimmed.length > 4000) {
          return jsonError("Internal notes cannot exceed 4000 characters.", 400);
        }
        updates.admin_notes = trimmed || null;
      } else {
        return jsonError("Invalid internal notes.", 400);
      }
    }

    if ("proposalSummary" in raw) {
      if (raw.proposalSummary === null || raw.proposalSummary === "") {
        updates.proposal_summary = null;
      } else if (typeof raw.proposalSummary === "string") {
        const trimmed = raw.proposalSummary.trim();
        if (trimmed.length > 4000) {
          return jsonError(
            "Proposal summary cannot exceed 4000 characters.",
            400,
          );
        }
        updates.proposal_summary = trimmed || null;
      } else {
        return jsonError("Invalid proposal summary.", 400);
      }
    }

    if ("quotedAmountEtb" in raw) {
      if (raw.quotedAmountEtb === null || raw.quotedAmountEtb === "") {
        updates.quoted_amount_etb = null;
      } else {
        const amount = Number(raw.quotedAmountEtb);
        if (!Number.isFinite(amount) || amount < 0) {
          return jsonError(
            "Quoted amount must be a valid non-negative number.",
            400,
          );
        }
        updates.quoted_amount_etb = Math.round(amount * 100) / 100;
      }
    }

    if (Object.keys(updates).length === 0) {
      return jsonError("No valid inquiry fields provided to update.", 400);
    }

    const { data, error } = await supabaseAdmin
      .from("inquiries")
      .update(updates)
      .eq("id", raw.id)
      .select(
        "id, name, email, phone, service_type, budget, details, status, admin_notes, proposal_summary, quoted_amount_etb, created_at, updated_at",
      )
      .single();

    if (error) {
      console.error("Admin inquiry update error:", {
        code: error.code,
        message: error.message,
      });

      if (error.code === "PGRST116") {
        return jsonError("Inquiry not found.", 404);
      }
      if (error.code === "42703" || error.message?.includes("schema cache")) {
        return jsonError(
          "Inquiry quotation fields require executing the pending database migration first.",
          409,
        );
      }

      return jsonError("Failed to update inquiry.", 500);
    }

    const row = data as AdminInquiryRow;

    return NextResponse.json(
      {
        success: true,
        inquiry: {
          id: row.id,
          name: row.name,
          email: row.email,
          phone: row.phone,
          serviceType: row.service_type,
          budget: row.budget ?? "",
          details: row.details ?? "",
          status: row.status,
          adminNotes: row.admin_notes ?? "",
          proposalSummary: row.proposal_summary ?? "",
          quotedAmountEtb:
            row.quoted_amount_etb !== undefined &&
            row.quoted_amount_etb !== null
              ? Number(row.quoted_amount_etb)
              : null,
          createdAt: row.created_at
            ? new Date(row.created_at).toLocaleString()
            : "",
          updatedAt: row.updated_at
            ? new Date(row.updated_at).toLocaleString()
            : undefined,
        },
      },
      { headers: NO_STORE_HEADERS },
    );
  } catch (error) {
    console.error("Unexpected admin inquiry PATCH error:", error);
    return jsonError("An unexpected server error occurred.", 500);
  }
}

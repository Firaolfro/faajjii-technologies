import { NextRequest, NextResponse } from "next/server";
import { getOptionalVerifiedUserId } from "@/lib/customer-auth";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { parseJsonWithSizeLimit } from "@/lib/request-size-guard";

export const runtime = "nodejs";

const NO_STORE_HEADERS = {
  "Cache-Control": "no-store, no-cache, must-revalidate",
};

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const ALLOWED_APPLICATION_STATUSES = [
  "New",
  "Reviewed",
  "Shortlisted",
  "Interview",
  "Hired",
  "Rejected",
] as const;

function isValidOrigin(req: NextRequest): boolean {
  const requestUrl = new URL(req.url);
  const origin = req.headers.get("origin");
  return Boolean(origin && origin === requestUrl.origin);
}

function mapEmployerApplication(row: Record<string, unknown>) {
  return {
    id: String(row.id ?? ""),
    jobId: String(row.job_id ?? ""),
    jobTitle: String(row.job_title ?? ""),
    employerId: typeof row.employer_id === "string" ? row.employer_id : null,
    applicantName: String(row.applicant_name ?? ""),
    applicantEmail: String(row.applicant_email ?? ""),
    applicantPhone: String(row.applicant_phone ?? ""),
    coverLetter: typeof row.cover_letter === "string" ? row.cover_letter : "",
    status: String(row.status ?? "New"),
    employerNotes:
      typeof row.employer_notes === "string" ? row.employer_notes : "",
    cvFilename: typeof row.cv_filename === "string" ? row.cv_filename : null,
    hasCv: Boolean(row.cv_storage_path),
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

  const { data: employer, error: empError } = await supabaseAdmin
    .from("employers")
    .select("id")
    .eq("owner_user_id", userId)
    .maybeSingle();

  if (empError) {
    if (empError.code === "PGRST205" || empError.code === "42P01") {
      return NextResponse.json(
        { success: true, applications: [], migrationPending: true },
        { headers: NO_STORE_HEADERS },
      );
    }
    return NextResponse.json(
      { error: "Failed to verify employer account." },
      { status: 500, headers: NO_STORE_HEADERS },
    );
  }

  if (!employer) {
    return NextResponse.json(
      { success: true, applications: [] },
      { headers: NO_STORE_HEADERS },
    );
  }

  const { data, error } = await supabaseAdmin
    .from("job_applications")
    .select(
      "id, job_id, job_title, employer_id, applicant_name, applicant_email, applicant_phone, cover_letter, status, employer_notes, cv_storage_path, cv_filename, created_at",
    )
    .eq("employer_id", employer.id)
    .order("created_at", { ascending: false });

  if (error) {
    return NextResponse.json(
      { error: "Failed to load applications." },
      { status: 500, headers: NO_STORE_HEADERS },
    );
  }

  return NextResponse.json(
    {
      success: true,
      applications: (data ?? []).map((r) =>
        mapEmployerApplication(r as Record<string, unknown>),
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

  const userId = await getOptionalVerifiedUserId();
  if (!userId) {
    return NextResponse.json(
      { error: "Authentication required." },
      { status: 401, headers: NO_STORE_HEADERS },
    );
  }

  const { data: employer } = await supabaseAdmin
    .from("employers")
    .select("id")
    .eq("owner_user_id", userId)
    .maybeSingle();

  if (!employer) {
    return NextResponse.json(
      { error: "Employer profile not found." },
      { status: 403, headers: NO_STORE_HEADERS },
    );
  }

  const parsed = await parseJsonWithSizeLimit(req);
  if (parsed.error) return parsed.error;

  const body = (parsed.data ?? {}) as Record<string, unknown>;
  const id = typeof body.id === "string" ? body.id.trim() : "";
  if (!UUID_REGEX.test(id)) {
    return NextResponse.json(
      { error: "Valid application id is required." },
      { status: 400, headers: NO_STORE_HEADERS },
    );
  }

  const updates: Record<string, unknown> = {};

  if (typeof body.status === "string") {
    const status = body.status.trim();
    if (
      !ALLOWED_APPLICATION_STATUSES.includes(
        status as (typeof ALLOWED_APPLICATION_STATUSES)[number],
      )
    ) {
      return NextResponse.json(
        { error: "Invalid application status." },
        { status: 400, headers: NO_STORE_HEADERS },
      );
    }
    updates.status = status;
  }

  if (typeof body.employerNotes === "string") {
    const notes = body.employerNotes.trim();
    if (notes.length > 2000) {
      return NextResponse.json(
        { error: "Employer notes must be 2000 characters or fewer." },
        { status: 400, headers: NO_STORE_HEADERS },
      );
    }
    updates.employer_notes = notes;
  }

  if (Object.keys(updates).length === 0) {
    return NextResponse.json(
      { error: "No valid fields provided for update." },
      { status: 400, headers: NO_STORE_HEADERS },
    );
  }

  const { data, error } = await supabaseAdmin
    .from("job_applications")
    .update(updates)
    .eq("id", id)
    .eq("employer_id", employer.id)
    .select(
      "id, job_id, job_title, employer_id, applicant_name, applicant_email, applicant_phone, cover_letter, status, employer_notes, cv_storage_path, cv_filename, created_at",
    )
    .maybeSingle();

  if (error) {
    return NextResponse.json(
      { error: "Failed to update application." },
      { status: 500, headers: NO_STORE_HEADERS },
    );
  }
  if (!data) {
    return NextResponse.json(
      { error: "Application not found for this employer." },
      { status: 404, headers: NO_STORE_HEADERS },
    );
  }

  return NextResponse.json(
    {
      success: true,
      application: mapEmployerApplication(data as Record<string, unknown>),
    },
    { headers: NO_STORE_HEADERS },
  );
}

import { NextRequest, NextResponse } from "next/server";
import { isAdminRequest } from "@/lib/admin-auth";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { parseJsonWithSizeLimit } from "@/lib/request-size-guard";
import {
  EMPLOYER_VERIFICATION_STATUSES,
  JOB_MODERATION_STATUSES,
  JOB_STATUSES,
  type EmployerVerificationStatus,
  type JobModerationStatus,
  type JobStatus,
} from "@/lib/jobs";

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

export async function GET() {
  if (!(await isAdminRequest())) {
    return NextResponse.json(
      { error: "Unauthorized" },
      { status: 401, headers: NO_STORE_HEADERS },
    );
  }

  const [employersRes, jobsRes] = await Promise.all([
    supabaseAdmin
      .from("employers")
      .select(
        "id, owner_user_id, company_name, industry, location, website, description, contact_email, contact_phone, verification_status, created_at",
      )
      .order("created_at", { ascending: false }),
    supabaseAdmin
      .from("jobs")
      .select(
        "id, employer_id, title, industry, profession, employment_type, experience_level, location, salary_range, status, moderation_status, created_at, employers(company_name, verification_status)",
      )
      .order("created_at", { ascending: false }),
  ]);

  const missingTable =
    employersRes.error?.code === "PGRST205" ||
    employersRes.error?.code === "42P01" ||
    jobsRes.error?.code === "PGRST205" ||
    jobsRes.error?.code === "42P01";

  if (missingTable) {
    return NextResponse.json(
      {
        success: true,
        employers: [],
        jobs: [],
        migrationPending: true,
      },
      { headers: NO_STORE_HEADERS },
    );
  }

  if (employersRes.error || jobsRes.error) {
    return NextResponse.json(
      { error: "Failed to load EthioGatewayJobs administration data." },
      { status: 500, headers: NO_STORE_HEADERS },
    );
  }

  const employers = (employersRes.data ?? []).map((row) => ({
    id: row.id,
    ownerUserId: row.owner_user_id,
    companyName: row.company_name,
    industry: row.industry,
    location: row.location,
    website: row.website ?? "",
    description: row.description ?? "",
    contactEmail: row.contact_email,
    contactPhone: row.contact_phone ?? "",
    verificationStatus: row.verification_status,
    createdAt: row.created_at,
  }));

  const jobs = (jobsRes.data ?? []).map((row) => {
    const employerRel = Array.isArray(row.employers)
      ? row.employers[0]
      : row.employers;
    return {
      id: row.id,
      employerId: row.employer_id,
      title: row.title,
      company: employerRel?.company_name ?? "Employer",
      employerVerificationStatus:
        employerRel?.verification_status ?? "pending",
      industry: row.industry,
      profession: row.profession ?? "",
      employmentType: row.employment_type,
      experienceLevel: row.experience_level,
      location: row.location,
      salaryRange: row.salary_range ?? "",
      status: row.status,
      moderationStatus: row.moderation_status,
      createdAt: row.created_at,
    };
  });

  return NextResponse.json(
    { success: true, employers, jobs },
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
  const target = typeof body.target === "string" ? body.target.trim() : "";
  const id = typeof body.id === "string" ? body.id.trim() : "";

  if (!UUID_REGEX.test(id)) {
    return NextResponse.json(
      { error: "Valid target id is required." },
      { status: 400, headers: NO_STORE_HEADERS },
    );
  }

  if (target === "employer") {
    const verificationStatus =
      typeof body.verificationStatus === "string"
        ? body.verificationStatus.trim()
        : "";
    if (
      !EMPLOYER_VERIFICATION_STATUSES.includes(
        verificationStatus as EmployerVerificationStatus,
      )
    ) {
      return NextResponse.json(
        { error: "Invalid employer verification status." },
        { status: 400, headers: NO_STORE_HEADERS },
      );
    }

    const { data, error } = await supabaseAdmin
      .from("employers")
      .update({ verification_status: verificationStatus })
      .eq("id", id)
      .select("id, verification_status")
      .maybeSingle();

    if (error) {
      return NextResponse.json(
        { error: "Failed to update employer status." },
        { status: 500, headers: NO_STORE_HEADERS },
      );
    }
    if (!data) {
      return NextResponse.json(
        { error: "Employer not found." },
        { status: 404, headers: NO_STORE_HEADERS },
      );
    }

    return NextResponse.json(
      { success: true, employer: data },
      { headers: NO_STORE_HEADERS },
    );
  }

  if (target === "job") {
    const updates: Record<string, unknown> = {};

    if (typeof body.moderationStatus === "string") {
      const val = body.moderationStatus.trim();
      if (!JOB_MODERATION_STATUSES.includes(val as JobModerationStatus)) {
        return NextResponse.json(
          { error: "Invalid moderation status." },
          { status: 400, headers: NO_STORE_HEADERS },
        );
      }
      updates.moderation_status = val;
    }

    if (typeof body.status === "string") {
      const val = body.status.trim();
      if (!JOB_STATUSES.includes(val as JobStatus)) {
        return NextResponse.json(
          { error: "Invalid job status." },
          { status: 400, headers: NO_STORE_HEADERS },
        );
      }
      updates.status = val;
    }

    if (Object.keys(updates).length === 0) {
      return NextResponse.json(
        { error: "No valid job fields provided." },
        { status: 400, headers: NO_STORE_HEADERS },
      );
    }

    const { data, error } = await supabaseAdmin
      .from("jobs")
      .update(updates)
      .eq("id", id)
      .select("id, status, moderation_status")
      .maybeSingle();

    if (error) {
      return NextResponse.json(
        { error: "Failed to update job moderation." },
        { status: 500, headers: NO_STORE_HEADERS },
      );
    }
    if (!data) {
      return NextResponse.json(
        { error: "Job not found." },
        { status: 404, headers: NO_STORE_HEADERS },
      );
    }

    return NextResponse.json(
      { success: true, job: data },
      { headers: NO_STORE_HEADERS },
    );
  }

  return NextResponse.json(
    { error: "Target must be 'employer' or 'job'." },
    { status: 400, headers: NO_STORE_HEADERS },
  );
}

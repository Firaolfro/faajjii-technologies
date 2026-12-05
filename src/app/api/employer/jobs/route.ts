import { NextRequest, NextResponse } from "next/server";
import { getOptionalVerifiedUserId } from "@/lib/customer-auth";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { parseJsonWithSizeLimit } from "@/lib/request-size-guard";
import {
  EMPLOYMENT_TYPES,
  EXPERIENCE_LEVELS,
  JOB_STATUSES,
  type EmploymentType,
  type ExperienceLevel,
  type JobListing,
  type JobModerationStatus,
  type JobStatus,
} from "@/lib/jobs";

export const runtime = "nodejs";

const NO_STORE_HEADERS = {
  "Cache-Control": "no-store, no-cache, must-revalidate",
};

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

function isValidOrigin(req: NextRequest): boolean {
  const requestUrl = new URL(req.url);
  const origin = req.headers.get("origin");
  return Boolean(origin && origin === requestUrl.origin);
}

function mapJobRow(
  row: Record<string, unknown>,
  companyName: string,
  employerVerified: boolean,
): JobListing {
  return {
    id: String(row.id ?? ""),
    employerId: String(row.employer_id ?? ""),
    title: String(row.title ?? ""),
    company: companyName,
    employerVerified,
    industry: String(row.industry ?? ""),
    profession: typeof row.profession === "string" ? row.profession : "",
    employmentType: row.employment_type as EmploymentType,
    experienceLevel: row.experience_level as ExperienceLevel,
    location: String(row.location ?? ""),
    salaryRange: typeof row.salary_range === "string" ? row.salary_range : "",
    description: String(row.description ?? ""),
    requirements:
      typeof row.requirements === "string" ? row.requirements : "",
    applicationDeadline:
      typeof row.application_deadline === "string"
        ? row.application_deadline
        : null,
    status: row.status as JobStatus,
    moderationStatus: row.moderation_status as JobModerationStatus,
    createdAt: String(row.created_at ?? ""),
  };
}

async function getOwnedEmployer(userId: string) {
  const { data, error } = await supabaseAdmin
    .from("employers")
    .select("id, company_name, verification_status")
    .eq("owner_user_id", userId)
    .maybeSingle();

  return { employer: data, error };
}

export async function GET() {
  const userId = await getOptionalVerifiedUserId();
  if (!userId) {
    return NextResponse.json(
      { error: "Authentication required." },
      { status: 401, headers: NO_STORE_HEADERS },
    );
  }

  const { employer, error: empError } = await getOwnedEmployer(userId);
  if (empError) {
    if (empError.code === "PGRST205" || empError.code === "42P01") {
      return NextResponse.json(
        { success: true, jobs: [], migrationPending: true },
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
      { success: true, jobs: [] },
      { headers: NO_STORE_HEADERS },
    );
  }

  const { data, error } = await supabaseAdmin
    .from("jobs")
    .select(
      "id, employer_id, title, industry, profession, employment_type, experience_level, location, salary_range, description, requirements, application_deadline, status, moderation_status, created_at",
    )
    .eq("employer_id", employer.id)
    .order("created_at", { ascending: false });

  if (error) {
    return NextResponse.json(
      { error: "Failed to load employer jobs." },
      { status: 500, headers: NO_STORE_HEADERS },
    );
  }

  const jobs = (data ?? []).map((row) =>
    mapJobRow(
      row as Record<string, unknown>,
      employer.company_name,
      employer.verification_status === "verified",
    ),
  );

  return NextResponse.json(
    { success: true, jobs },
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

  const userId = await getOptionalVerifiedUserId();
  if (!userId) {
    return NextResponse.json(
      { error: "Authentication required." },
      { status: 401, headers: NO_STORE_HEADERS },
    );
  }

  const { employer, error: empError } = await getOwnedEmployer(userId);
  if (empError) {
    return NextResponse.json(
      { error: "Failed to verify employer account." },
      { status: 500, headers: NO_STORE_HEADERS },
    );
  }
  if (!employer) {
    return NextResponse.json(
      { error: "Please create your employer profile before posting a job." },
      { status: 403, headers: NO_STORE_HEADERS },
    );
  }
  if (employer.verification_status === "suspended") {
    return NextResponse.json(
      { error: "Your employer account is suspended and cannot post jobs." },
      { status: 403, headers: NO_STORE_HEADERS },
    );
  }

  const parsed = await parseJsonWithSizeLimit(req);
  if (parsed.error) return parsed.error;

  const body = (parsed.data ?? {}) as Record<string, unknown>;
  const title = typeof body.title === "string" ? body.title.trim() : "";
  const industry =
    typeof body.industry === "string" ? body.industry.trim() : "";
  const profession =
    typeof body.profession === "string" ? body.profession.trim() : "";
  const employmentType =
    typeof body.employmentType === "string" ? body.employmentType.trim() : "";
  const experienceLevel =
    typeof body.experienceLevel === "string" ? body.experienceLevel.trim() : "";
  const location =
    typeof body.location === "string" ? body.location.trim() : "";
  const salaryRange =
    typeof body.salaryRange === "string" ? body.salaryRange.trim() : "";
  const description =
    typeof body.description === "string" ? body.description.trim() : "";
  const requirements =
    typeof body.requirements === "string" ? body.requirements.trim() : "";
  const applicationDeadline =
    typeof body.applicationDeadline === "string"
      ? body.applicationDeadline.trim()
      : "";
  const requestedStatus =
    typeof body.status === "string" ? body.status.trim() : "published";

  if (title.length < 2 || title.length > 160) {
    return NextResponse.json(
      { error: "Job title must be between 2 and 160 characters." },
      { status: 400, headers: NO_STORE_HEADERS },
    );
  }
  if (industry.length < 2 || industry.length > 100) {
    return NextResponse.json(
      { error: "Industry is required." },
      { status: 400, headers: NO_STORE_HEADERS },
    );
  }
  if (profession.length > 120) {
    return NextResponse.json(
      { error: "Profession must be 120 characters or fewer." },
      { status: 400, headers: NO_STORE_HEADERS },
    );
  }
  if (!EMPLOYMENT_TYPES.includes(employmentType as EmploymentType)) {
    return NextResponse.json(
      { error: "Invalid employment type." },
      { status: 400, headers: NO_STORE_HEADERS },
    );
  }
  if (!EXPERIENCE_LEVELS.includes(experienceLevel as ExperienceLevel)) {
    return NextResponse.json(
      { error: "Invalid experience level." },
      { status: 400, headers: NO_STORE_HEADERS },
    );
  }
  if (location.length < 2 || location.length > 120) {
    return NextResponse.json(
      { error: "Location must be between 2 and 120 characters." },
      { status: 400, headers: NO_STORE_HEADERS },
    );
  }
  if (salaryRange.length > 120) {
    return NextResponse.json(
      { error: "Salary range must be 120 characters or fewer." },
      { status: 400, headers: NO_STORE_HEADERS },
    );
  }
  if (description.length < 10 || description.length > 8000) {
    return NextResponse.json(
      { error: "Job description must be between 10 and 8000 characters." },
      { status: 400, headers: NO_STORE_HEADERS },
    );
  }
  if (requirements.length > 4000) {
    return NextResponse.json(
      { error: "Requirements must be 4000 characters or fewer." },
      { status: 400, headers: NO_STORE_HEADERS },
    );
  }
  if (applicationDeadline && !DATE_REGEX.test(applicationDeadline)) {
    return NextResponse.json(
      { error: "Application deadline must use YYYY-MM-DD format." },
      { status: 400, headers: NO_STORE_HEADERS },
    );
  }
  if (requestedStatus !== "draft" && requestedStatus !== "published") {
    return NextResponse.json(
      { error: "Initial job status must be draft or published." },
      { status: 400, headers: NO_STORE_HEADERS },
    );
  }
  if (
    requestedStatus === "published" &&
    employer.verification_status !== "verified"
  ) {
    return NextResponse.json(
      {
        error:
          "Only verified employers can publish jobs. You may save this job as a draft while your employer profile is pending verification.",
      },
      { status: 403, headers: NO_STORE_HEADERS },
    );
  }

  const { data, error } = await supabaseAdmin
    .from("jobs")
    .insert({
      employer_id: employer.id,
      title,
      industry,
      profession,
      employment_type: employmentType,
      experience_level: experienceLevel,
      location,
      salary_range: salaryRange || null,
      description,
      requirements,
      application_deadline: applicationDeadline || null,
      status: requestedStatus,
      moderation_status: "pending",
    })
    .select(
      "id, employer_id, title, industry, profession, employment_type, experience_level, location, salary_range, description, requirements, application_deadline, status, moderation_status, created_at",
    )
    .single();

  if (error || !data) {
    return NextResponse.json(
      { error: "Failed to create job posting." },
      { status: 500, headers: NO_STORE_HEADERS },
    );
  }

  return NextResponse.json(
    {
      success: true,
      job: mapJobRow(
        data as Record<string, unknown>,
        employer.company_name,
        employer.verification_status === "verified",
      ),
    },
    { status: 201, headers: NO_STORE_HEADERS },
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

  const { employer, error: empError } = await getOwnedEmployer(userId);
  if (empError || !employer) {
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
      { error: "Valid job id is required." },
      { status: 400, headers: NO_STORE_HEADERS },
    );
  }

  const updates: Record<string, unknown> = {};

  if (typeof body.title === "string") {
    const val = body.title.trim();
    if (val.length < 2 || val.length > 160) {
      return NextResponse.json(
        { error: "Job title must be between 2 and 160 characters." },
        { status: 400, headers: NO_STORE_HEADERS },
      );
    }
    updates.title = val;
  }
  if (typeof body.industry === "string") {
    const val = body.industry.trim();
    if (val.length < 2 || val.length > 100) {
      return NextResponse.json(
        { error: "Industry is required." },
        { status: 400, headers: NO_STORE_HEADERS },
      );
    }
    updates.industry = val;
  }
  if (typeof body.profession === "string") {
    const val = body.profession.trim();
    if (val.length > 120) {
      return NextResponse.json(
        { error: "Profession must be 120 characters or fewer." },
        { status: 400, headers: NO_STORE_HEADERS },
      );
    }
    updates.profession = val;
  }
  if (typeof body.employmentType === "string") {
    const val = body.employmentType.trim();
    if (!EMPLOYMENT_TYPES.includes(val as EmploymentType)) {
      return NextResponse.json(
        { error: "Invalid employment type." },
        { status: 400, headers: NO_STORE_HEADERS },
      );
    }
    updates.employment_type = val;
  }
  if (typeof body.experienceLevel === "string") {
    const val = body.experienceLevel.trim();
    if (!EXPERIENCE_LEVELS.includes(val as ExperienceLevel)) {
      return NextResponse.json(
        { error: "Invalid experience level." },
        { status: 400, headers: NO_STORE_HEADERS },
      );
    }
    updates.experience_level = val;
  }
  if (typeof body.location === "string") {
    const val = body.location.trim();
    if (val.length < 2 || val.length > 120) {
      return NextResponse.json(
        { error: "Location must be between 2 and 120 characters." },
        { status: 400, headers: NO_STORE_HEADERS },
      );
    }
    updates.location = val;
  }
  if (typeof body.salaryRange === "string") {
    const val = body.salaryRange.trim();
    if (val.length > 120) {
      return NextResponse.json(
        { error: "Salary range must be 120 characters or fewer." },
        { status: 400, headers: NO_STORE_HEADERS },
      );
    }
    updates.salary_range = val || null;
  }
  if (typeof body.description === "string") {
    const val = body.description.trim();
    if (val.length < 10 || val.length > 8000) {
      return NextResponse.json(
        { error: "Job description must be between 10 and 8000 characters." },
        { status: 400, headers: NO_STORE_HEADERS },
      );
    }
    updates.description = val;
  }
  if (typeof body.requirements === "string") {
    const val = body.requirements.trim();
    if (val.length > 4000) {
      return NextResponse.json(
        { error: "Requirements must be 4000 characters or fewer." },
        { status: 400, headers: NO_STORE_HEADERS },
      );
    }
    updates.requirements = val;
  }
  if (body.applicationDeadline !== undefined) {
    const val =
      typeof body.applicationDeadline === "string"
        ? body.applicationDeadline.trim()
        : "";
    if (val && !DATE_REGEX.test(val)) {
      return NextResponse.json(
        { error: "Application deadline must use YYYY-MM-DD format." },
        { status: 400, headers: NO_STORE_HEADERS },
      );
    }
    updates.application_deadline = val || null;
  }
  if (typeof body.status === "string") {
    const val = body.status.trim();
    if (!JOB_STATUSES.includes(val as JobStatus)) {
      return NextResponse.json(
        { error: "Invalid job status." },
        { status: 400, headers: NO_STORE_HEADERS },
      );
    }
    if (val === "published" && employer.verification_status !== "verified") {
      return NextResponse.json(
        { error: "Only verified employers can publish jobs." },
        { status: 403, headers: NO_STORE_HEADERS },
      );
    }
    updates.status = val;
  }

  if (Object.keys(updates).length === 0) {
    return NextResponse.json(
      { error: "No valid fields provided for update." },
      { status: 400, headers: NO_STORE_HEADERS },
    );
  }

  const { data, error } = await supabaseAdmin
    .from("jobs")
    .update(updates)
    .eq("id", id)
    .eq("employer_id", employer.id)
    .select(
      "id, employer_id, title, industry, profession, employment_type, experience_level, location, salary_range, description, requirements, application_deadline, status, moderation_status, created_at",
    )
    .maybeSingle();

  if (error) {
    return NextResponse.json(
      { error: "Failed to update job posting." },
      { status: 500, headers: NO_STORE_HEADERS },
    );
  }
  if (!data) {
    return NextResponse.json(
      { error: "Job posting not found." },
      { status: 404, headers: NO_STORE_HEADERS },
    );
  }

  return NextResponse.json(
    {
      success: true,
      job: mapJobRow(
        data as Record<string, unknown>,
        employer.company_name,
        employer.verification_status === "verified",
      ),
    },
    { headers: NO_STORE_HEADERS },
  );
}

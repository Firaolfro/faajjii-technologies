import { NextRequest, NextResponse } from "next/server";
import { parseJsonWithSizeLimit } from "@/lib/request-size-guard";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { enforceRateLimit } from "@/lib/rate-limit";
import { getOptionalVerifiedUserId } from "@/lib/customer-auth";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export async function POST(req: NextRequest) {
  try {
    const rateLimitResponse = await enforceRateLimit(req, "jobApplications");
    if (rateLimitResponse) {
      return rateLimitResponse;
    }

    const { data: body, error: parseErr } = await parseJsonWithSizeLimit(req);
    if (parseErr) {
      return parseErr;
    }

    if (typeof body !== "object" || body === null || Array.isArray(body)) {
      return NextResponse.json(
        { error: "Request body must be a JSON object." },
        { status: 400 },
      );
    }

    const {
      jobId,
      applicantName,
      email,
      phone,
      coverNote,
      attachProfileCv,
    } = body as Record<string, unknown>;

    if (
      typeof jobId !== "string" ||
      typeof applicantName !== "string" ||
      typeof email !== "string" ||
      typeof phone !== "string"
    ) {
      return NextResponse.json(
        { error: "Missing or invalid required fields." },
        { status: 400 },
      );
    }

    const cleanJobId = jobId.trim();
    const cleanName = applicantName.trim();
    const cleanEmail = email.trim().toLowerCase();
    const cleanPhone = phone.trim();

    if (!UUID_REGEX.test(cleanJobId)) {
      return NextResponse.json({ error: "Invalid job ID." }, { status: 400 });
    }

    if (
      cleanName.length < 2 ||
      cleanName.length > 100 ||
      cleanEmail.length > 254 ||
      cleanPhone.length < 7 ||
      cleanPhone.length > 20
    ) {
      return NextResponse.json(
        { error: "One or more fields have invalid lengths." },
        { status: 400 },
      );
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      return NextResponse.json(
        { error: "Invalid email address." },
        { status: 400 },
      );
    }

    if (!/^[0-9+\-()\s]+$/.test(cleanPhone)) {
      return NextResponse.json(
        { error: "Invalid phone number." },
        { status: 400 },
      );
    }

    if (
      coverNote !== undefined &&
      coverNote !== null &&
      (typeof coverNote !== "string" || coverNote.length > 3000)
    ) {
      return NextResponse.json(
        { error: "Invalid cover note. Maximum length is 3000 characters." },
        { status: 400 },
      );
    }

    const { data: jobRow, error: jobError } = await supabaseAdmin
      .from("jobs")
      .select(
        "id, employer_id, title, status, moderation_status, employers(company_name, verification_status)",
      )
      .eq("id", cleanJobId)
      .single();

    if (jobError || !jobRow) {
      return NextResponse.json(
        { error: "This job listing is no longer available." },
        { status: 404 },
      );
    }

    const emp = Array.isArray(jobRow.employers)
      ? jobRow.employers[0]
      : jobRow.employers;

    if (
      jobRow.status !== "published" ||
      jobRow.moderation_status !== "approved" ||
      emp?.verification_status === "suspended"
    ) {
      return NextResponse.json(
        { error: "This position is not currently accepting applications." },
        { status: 409 },
      );
    }

    const verifiedUserId = await getOptionalVerifiedUserId();

    let cvStoragePath: string | null = null;
    let cvFilename: string | null = null;

    if (verifiedUserId && attachProfileCv === true) {
      const { data: candProfile } = await supabaseAdmin
        .from("candidate_profiles")
        .select("cv_storage_path, cv_filename")
        .eq("user_id", verifiedUserId)
        .maybeSingle();

      if (candProfile?.cv_storage_path) {
        cvStoragePath = candProfile.cv_storage_path;
        cvFilename = candProfile.cv_filename ?? "resume";
      }
    }

    const { data, error } = await supabaseAdmin
      .from("job_applications")
      .insert({
        job_id: jobRow.id,
        employer_id: jobRow.employer_id,
        job_title: jobRow.title,
        company: emp?.company_name ?? "Employer",
        applicant_name: cleanName,
        email: cleanEmail,
        phone: cleanPhone,
        cover_note:
          typeof coverNote === "string" ? coverNote.trim() || null : null,
        status: "Under Review",
        user_id: verifiedUserId,
        cv_storage_path: cvStoragePath,
        cv_filename: cvFilename,
      })
      .select("id, job_id, job_title, company, status, created_at")
      .single();

    if (error) {
      console.error("Job application insert error:", error);
      return NextResponse.json(
        { error: "Failed to submit application. Please try again." },
        { status: 500 },
      );
    }

    return NextResponse.json(
      { success: true, application: data },
      { status: 201 },
    );
  } catch (error) {
    console.error("Unexpected job application API error:", error);
    return NextResponse.json(
      { error: "An unexpected server error occurred." },
      { status: 500 },
    );
  }
}

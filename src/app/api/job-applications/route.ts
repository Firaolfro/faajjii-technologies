
import { NextRequest, NextResponse } from "next/server";
import { parseJsonWithSizeLimit } from "@/lib/request-size-guard";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { sampleJobs } from "@/lib/jobs";
import { enforceRateLimit } from "@/lib/rate-limit";

export async function POST(req: NextRequest) {
  try {
    // Apply rate limiting before processing the request.
    const rateLimitResponse = await enforceRateLimit(
      req,
      "jobApplications"
    );

    if (rateLimitResponse) {
      return rateLimitResponse;
    }

    // Parse JSON body with size limit (1 MiB).
    const { data: body, error: parseErr } = await parseJsonWithSizeLimit(req);

    if (parseErr) {
      return parseErr;
    }

    if (
      typeof body !== "object" ||
      body === null ||
      Array.isArray(body)
    ) {
      return NextResponse.json(
        { error: "Request body must be a JSON object." },
        { status: 400 }
      );
    }

    const { jobId, applicantName, email, phone, coverNote } =
      body as Record<string, unknown>;

    if (
      typeof jobId !== "string" ||
      typeof applicantName !== "string" ||
      typeof email !== "string" ||
      typeof phone !== "string"
    ) {
      return NextResponse.json(
        { error: "Missing or invalid required fields." },
        { status: 400 }
      );
    }

    const cleanJobId = jobId.trim();
    const cleanName = applicantName.trim();
    const cleanEmail = email.trim().toLowerCase();
    const cleanPhone = phone.trim();

    if (
      cleanJobId.length > 100 ||
      cleanName.length < 2 ||
      cleanName.length > 100 ||
      cleanEmail.length > 254 ||
      cleanPhone.length < 7 ||
      cleanPhone.length > 20
    ) {
      return NextResponse.json(
        { error: "One or more fields have invalid lengths." },
        { status: 400 }
      );
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      return NextResponse.json(
        { error: "Invalid email address." },
        { status: 400 }
      );
    }

    if (!/^[0-9+\-()\s]+$/.test(cleanPhone)) {
      return NextResponse.json(
        { error: "Invalid phone number." },
        { status: 400 }
      );
    }

    if (
      coverNote !== undefined &&
      coverNote !== null &&
      (typeof coverNote !== "string" || coverNote.length > 3000)
    ) {
      return NextResponse.json(
        { error: "Invalid cover note. Maximum length is 3000 characters." },
        { status: 400 }
      );
    }

    const job = sampleJobs.find((j) => j.id === cleanJobId);

    if (!job) {
      return NextResponse.json(
        { error: "Invalid job ID." },
        { status: 400 }
      );
    }

    const { data, error } = await supabaseAdmin
      .from("job_applications")
      .insert({
        job_id: job.id,
        job_title: job.title,
        company: job.company,
        applicant_name: cleanName,
        email: cleanEmail,
        phone: cleanPhone,
        cover_note:
          typeof coverNote === "string" ? coverNote.trim() || null : null,
        status: "Under Review",
      })
      .select()
      .single();

    if (error) {
      console.error("Job application insert error:", error);

      return NextResponse.json(
        { error: "Failed to submit application. Please try again." },
        { status: 500 }
      );
    }

    return NextResponse.json(
      { success: true, application: data },
      { status: 201 }
    );
  } catch (error) {
    console.error("Unexpected job application API error:", error);

    return NextResponse.json(
      { error: "An unexpected server error occurred." },
      { status: 500 }
    );
  }
}

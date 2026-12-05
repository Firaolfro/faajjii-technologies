import { NextRequest, NextResponse } from "next/server";
import { getOptionalVerifiedUserId } from "@/lib/customer-auth";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { parseJsonWithSizeLimit } from "@/lib/request-size-guard";
import type { CandidateProfile } from "@/lib/jobs";

export const runtime = "nodejs";

const NO_STORE_HEADERS = {
  "Cache-Control": "no-store, no-cache, must-revalidate",
};

function mapCandidateProfile(
  userId: string,
  row: Record<string, unknown> | null,
): CandidateProfile {
  return {
    userId,
    headline: typeof row?.headline === "string" ? row.headline : "",
    bio: typeof row?.bio === "string" ? row.bio : "",
    skills: typeof row?.skills === "string" ? row.skills : "",
    experienceSummary:
      typeof row?.experience_summary === "string" ? row.experience_summary : "",
    educationSummary:
      typeof row?.education_summary === "string" ? row.education_summary : "",
    location: typeof row?.location === "string" ? row.location : "",
    preferredIndustry:
      typeof row?.preferred_industry === "string" ? row.preferred_industry : "",
    cvFilename: typeof row?.cv_filename === "string" ? row.cv_filename : null,
    hasCv: Boolean(row?.cv_storage_path),
    updatedAt: typeof row?.updated_at === "string" ? row.updated_at : null,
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

  const { data, error } = await supabaseAdmin
    .from("candidate_profiles")
    .select(
      "user_id, headline, bio, skills, experience_summary, education_summary, location, preferred_industry, cv_storage_path, cv_filename, updated_at",
    )
    .eq("user_id", userId)
    .maybeSingle();

  if (error) {
    if (error.code === "PGRST205" || error.code === "42P01") {
      return NextResponse.json(
        {
          success: true,
          profile: mapCandidateProfile(userId, null),
          migrationPending: true,
        },
        { headers: NO_STORE_HEADERS },
      );
    }
    return NextResponse.json(
      { error: "Failed to load candidate profile." },
      { status: 500, headers: NO_STORE_HEADERS },
    );
  }

  return NextResponse.json(
    {
      success: true,
      profile: mapCandidateProfile(
        userId,
        data as Record<string, unknown> | null,
      ),
    },
    { headers: NO_STORE_HEADERS },
  );
}

export async function PATCH(req: NextRequest) {
  const requestUrl = new URL(req.url);
  const origin = req.headers.get("origin");
  if (!origin || origin !== requestUrl.origin) {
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

  const parsed = await parseJsonWithSizeLimit(req);
  if (parsed.error) return parsed.error;

  const body = parsed.data;
  if (typeof body !== "object" || body === null || Array.isArray(body)) {
    return NextResponse.json(
      { error: "Request body must be a JSON object." },
      { status: 400, headers: NO_STORE_HEADERS },
    );
  }

  const raw = body as Record<string, unknown>;

  const cleanText = (val: unknown, max: number): string | null => {
    if (val === undefined) return null;
    if (typeof val !== "string") return null;
    const trimmed = val.trim();
    return trimmed.length <= max ? trimmed : null;
  };

  const headline = cleanText(raw.headline, 160);
  const bio = cleanText(raw.bio, 3000);
  const skills = cleanText(raw.skills, 1000);
  const experienceSummary = cleanText(raw.experienceSummary, 3000);
  const educationSummary = cleanText(raw.educationSummary, 1500);
  const location = cleanText(raw.location, 120);
  const preferredIndustry = cleanText(raw.preferredIndustry, 100);

  if (
    ("headline" in raw && headline === null) ||
    ("bio" in raw && bio === null) ||
    ("skills" in raw && skills === null) ||
    ("experienceSummary" in raw && experienceSummary === null) ||
    ("educationSummary" in raw && educationSummary === null) ||
    ("location" in raw && location === null) ||
    ("preferredIndustry" in raw && preferredIndustry === null)
  ) {
    return NextResponse.json(
      { error: "One or more profile fields exceed length limits or are invalid." },
      { status: 400, headers: NO_STORE_HEADERS },
    );
  }

  const payload = {
    user_id: userId,
    ...(headline !== null ? { headline } : {}),
    ...(bio !== null ? { bio } : {}),
    ...(skills !== null ? { skills } : {}),
    ...(experienceSummary !== null
      ? { experience_summary: experienceSummary }
      : {}),
    ...(educationSummary !== null
      ? { education_summary: educationSummary }
      : {}),
    ...(location !== null ? { location } : {}),
    ...(preferredIndustry !== null
      ? { preferred_industry: preferredIndustry }
      : {}),
  };

  const { data, error } = await supabaseAdmin
    .from("candidate_profiles")
    .upsert(payload, { onConflict: "user_id" })
    .select(
      "user_id, headline, bio, skills, experience_summary, education_summary, location, preferred_industry, cv_storage_path, cv_filename, updated_at",
    )
    .single();

  if (error) {
    if (error.code === "PGRST205" || error.code === "42P01") {
      return NextResponse.json(
        {
          error:
            "Candidate profile storage requires applying the pending EthioGatewayJobs database migration.",
        },
        { status: 409, headers: NO_STORE_HEADERS },
      );
    }
    return NextResponse.json(
      { error: "Failed to save candidate profile." },
      { status: 500, headers: NO_STORE_HEADERS },
    );
  }

  return NextResponse.json(
    {
      success: true,
      profile: mapCandidateProfile(userId, data as Record<string, unknown>),
    },
    { headers: NO_STORE_HEADERS },
  );
}

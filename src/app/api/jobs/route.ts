import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-admin";
import {
  EMPLOYMENT_TYPES,
  EXPERIENCE_LEVELS,
  JOB_INDUSTRIES,
  type EmploymentType,
  type ExperienceLevel,
  type JobListing,
} from "@/lib/jobs";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const NO_STORE_HEADERS = {
  "Cache-Control": "no-store",
};

interface JobJoinRow {
  id: string;
  employer_id: string;
  title: string;
  industry: string;
  profession: string;
  employment_type: string;
  experience_level: string;
  location: string;
  salary_range: string | null;
  description: string;
  requirements: string;
  application_deadline: string | null;
  status: string;
  moderation_status: string;
  created_at: string;
  employers:
    | {
        company_name: string;
        verification_status: string;
      }
    | {
        company_name: string;
        verification_status: string;
      }[]
    | null;
}

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const search = (searchParams.get("q") ?? "").trim().slice(0, 100);
    const industry = (searchParams.get("industry") ?? "all").trim();
    const employmentType = (
      searchParams.get("employmentType") ?? "all"
    ).trim();
    const experienceLevel = (
      searchParams.get("experienceLevel") ?? "all"
    ).trim();
    const location = (searchParams.get("location") ?? "").trim().slice(0, 80);
    const sort = searchParams.get("sort") === "deadline" ? "deadline" : "newest";

    let query = supabaseAdmin
      .from("jobs")
      .select(
        "id, employer_id, title, industry, profession, employment_type, experience_level, location, salary_range, description, requirements, application_deadline, status, moderation_status, created_at, employers(company_name, verification_status)",
      )
      .eq("status", "published")
      .eq("moderation_status", "approved");

    if (
      industry !== "all" &&
      JOB_INDUSTRIES.includes(industry as (typeof JOB_INDUSTRIES)[number])
    ) {
      query = query.eq("industry", industry);
    }

    if (
      employmentType !== "all" &&
      EMPLOYMENT_TYPES.includes(employmentType as EmploymentType)
    ) {
      query = query.eq("employment_type", employmentType);
    }

    if (
      experienceLevel !== "all" &&
      EXPERIENCE_LEVELS.includes(experienceLevel as ExperienceLevel)
    ) {
      query = query.eq("experience_level", experienceLevel);
    }

    if (location) {
      const sanitizedLoc = location.replace(/[,()":\.\\%_*]/g, " ").trim();
      if (sanitizedLoc) {
        query = query.ilike("location", `%${sanitizedLoc}%`);
      }
    }

    if (search) {
      const sanitized = search.replace(/[,()":\.\\%_*]/g, " ").trim();
      if (sanitized) {
        query = query.or(
          `title.ilike.%${sanitized}%,profession.ilike.%${sanitized}%,description.ilike.%${sanitized}%,industry.ilike.%${sanitized}%`,
        );
      }
    }

    if (sort === "deadline") {
      query = query
        .order("application_deadline", { ascending: true, nullsFirst: false })
        .order("created_at", { ascending: false });
    } else {
      query = query.order("created_at", { ascending: false });
    }

    const { data, error } = await query;

    if (error) {
      if (error.code === "PGRST205" || error.code === "42P01") {
        return NextResponse.json(
          { success: true, jobs: [], migrationPending: true },
          { headers: NO_STORE_HEADERS },
        );
      }
      console.error("Public jobs query error:", {
        code: error.code,
        message: error.message,
      });
      return NextResponse.json(
        { error: "Unable to load job listings right now." },
        { status: 500, headers: NO_STORE_HEADERS },
      );
    }

    const rows = (data ?? []) as unknown as JobJoinRow[];

    const jobs: JobListing[] = rows
      .filter((row) => {
        const emp = Array.isArray(row.employers)
          ? row.employers[0]
          : row.employers;
        return emp && emp.verification_status !== "suspended";
      })
      .map((row) => {
        const emp = Array.isArray(row.employers)
          ? row.employers[0]
          : row.employers;
        return {
          id: row.id,
          employerId: row.employer_id,
          title: row.title,
          company: emp?.company_name ?? "Employer",
          employerVerified: emp?.verification_status === "verified",
          industry: row.industry,
          profession: row.profession ?? "",
          employmentType: row.employment_type as EmploymentType,
          experienceLevel: row.experience_level as ExperienceLevel,
          location: row.location,
          salaryRange: row.salary_range ?? "Competitive / Negotiable",
          description: row.description,
          requirements: row.requirements ?? "",
          applicationDeadline: row.application_deadline,
          status: row.status as JobListing["status"],
          moderationStatus:
            row.moderation_status as JobListing["moderationStatus"],
          createdAt: row.created_at,
        };
      });

    return NextResponse.json(
      { success: true, jobs },
      { headers: NO_STORE_HEADERS },
    );
  } catch (error) {
    console.error("Unexpected public jobs GET error:", error);
    return NextResponse.json(
      { error: "An unexpected server error occurred." },
      { status: 500, headers: NO_STORE_HEADERS },
    );
  }
}

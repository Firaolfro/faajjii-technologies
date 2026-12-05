import { NextRequest, NextResponse } from "next/server";
import { getOptionalVerifiedUserId } from "@/lib/customer-auth";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { parseJsonWithSizeLimit } from "@/lib/request-size-guard";
import type { EmployerProfile, EmployerVerificationStatus } from "@/lib/jobs";

export const runtime = "nodejs";

const NO_STORE_HEADERS = {
  "Cache-Control": "no-store, no-cache, must-revalidate",
};

function isValidOrigin(req: NextRequest): boolean {
  const requestUrl = new URL(req.url);
  const origin = req.headers.get("origin");
  return Boolean(origin && origin === requestUrl.origin);
}

function mapEmployerRow(row: Record<string, unknown>): EmployerProfile {
  return {
    id: String(row.id ?? ""),
    ownerUserId: String(row.owner_user_id ?? ""),
    companyName: String(row.company_name ?? ""),
    industry: String(row.industry ?? ""),
    location: String(row.location ?? ""),
    website: typeof row.website === "string" ? row.website : "",
    description: typeof row.description === "string" ? row.description : "",
    contactEmail: String(row.contact_email ?? ""),
    contactPhone:
      typeof row.contact_phone === "string" ? row.contact_phone : "",
    verificationStatus: (typeof row.verification_status === "string"
      ? row.verification_status
      : "pending") as EmployerVerificationStatus,
    createdAt: String(row.created_at ?? ""),
  };
}

function validateEmployerPayload(body: Record<string, unknown>) {
  const companyName =
    typeof body.companyName === "string" ? body.companyName.trim() : "";
  const industry =
    typeof body.industry === "string" ? body.industry.trim() : "";
  const location =
    typeof body.location === "string" ? body.location.trim() : "";
  const contactEmail =
    typeof body.contactEmail === "string" ? body.contactEmail.trim() : "";
  const contactPhone =
    typeof body.contactPhone === "string" ? body.contactPhone.trim() : "";
  const website = typeof body.website === "string" ? body.website.trim() : "";
  const description =
    typeof body.description === "string" ? body.description.trim() : "";

  if (companyName.length < 2 || companyName.length > 150) {
    return { error: "Company name must be between 2 and 150 characters." };
  }
  if (industry.length < 2 || industry.length > 100) {
    return { error: "Industry must be between 2 and 100 characters." };
  }
  if (location.length < 2 || location.length > 120) {
    return { error: "Location must be between 2 and 120 characters." };
  }
  if (
    contactEmail.length < 3 ||
    contactEmail.length > 254 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contactEmail)
  ) {
    return { error: "Please provide a valid contact email address." };
  }
  if (contactPhone.length > 30) {
    return { error: "Contact phone must be 30 characters or fewer." };
  }
  if (website.length > 300) {
    return { error: "Website URL must be 300 characters or fewer." };
  }
  if (
    website &&
    !website.startsWith("http://") &&
    !website.startsWith("https://")
  ) {
    return { error: "Website URL must start with http:// or https://." };
  }
  if (description.length > 3000) {
    return { error: "Company description must be 3000 characters or fewer." };
  }

  return {
    data: {
      company_name: companyName,
      industry,
      location,
      contact_email: contactEmail,
      contact_phone: contactPhone || null,
      website: website || null,
      description,
    },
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
    .from("employers")
    .select(
      "id, owner_user_id, company_name, industry, location, website, description, contact_email, contact_phone, verification_status, created_at",
    )
    .eq("owner_user_id", userId)
    .maybeSingle();

  if (error) {
    if (error.code === "PGRST205" || error.code === "42P01") {
      return NextResponse.json(
        {
          success: true,
          employer: null,
          migrationPending: true,
        },
        { headers: NO_STORE_HEADERS },
      );
    }
    return NextResponse.json(
      { error: "Failed to load employer profile." },
      { status: 500, headers: NO_STORE_HEADERS },
    );
  }

  return NextResponse.json(
    {
      success: true,
      employer: data ? mapEmployerRow(data as Record<string, unknown>) : null,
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

  const userId = await getOptionalVerifiedUserId();
  if (!userId) {
    return NextResponse.json(
      { error: "Authentication required." },
      { status: 401, headers: NO_STORE_HEADERS },
    );
  }

  const parsed = await parseJsonWithSizeLimit(req);
  if (parsed.error) return parsed.error;

  const validation = validateEmployerPayload(
    (parsed.data ?? {}) as Record<string, unknown>,
  );
  if ("error" in validation) {
    return NextResponse.json(
      { error: validation.error },
      { status: 400, headers: NO_STORE_HEADERS },
    );
  }

  const { data: existing } = await supabaseAdmin
    .from("employers")
    .select("id")
    .eq("owner_user_id", userId)
    .maybeSingle();

  if (existing) {
    return NextResponse.json(
      { error: "An employer profile already exists for this account." },
      { status: 409, headers: NO_STORE_HEADERS },
    );
  }

  const { data, error } = await supabaseAdmin
    .from("employers")
    .insert({
      owner_user_id: userId,
      ...validation.data,
      verification_status: "pending",
    })
    .select(
      "id, owner_user_id, company_name, industry, location, website, description, contact_email, contact_phone, verification_status, created_at",
    )
    .single();

  if (error || !data) {
    return NextResponse.json(
      { error: "Failed to create employer profile." },
      { status: 500, headers: NO_STORE_HEADERS },
    );
  }

  return NextResponse.json(
    {
      success: true,
      employer: mapEmployerRow(data as Record<string, unknown>),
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

  const parsed = await parseJsonWithSizeLimit(req);
  if (parsed.error) return parsed.error;

  const validation = validateEmployerPayload(
    (parsed.data ?? {}) as Record<string, unknown>,
  );
  if ("error" in validation) {
    return NextResponse.json(
      { error: validation.error },
      { status: 400, headers: NO_STORE_HEADERS },
    );
  }

  const { data, error } = await supabaseAdmin
    .from("employers")
    .update(validation.data)
    .eq("owner_user_id", userId)
    .select(
      "id, owner_user_id, company_name, industry, location, website, description, contact_email, contact_phone, verification_status, created_at",
    )
    .maybeSingle();

  if (error) {
    return NextResponse.json(
      { error: "Failed to update employer profile." },
      { status: 500, headers: NO_STORE_HEADERS },
    );
  }

  if (!data) {
    return NextResponse.json(
      { error: "Employer profile not found." },
      { status: 404, headers: NO_STORE_HEADERS },
    );
  }

  return NextResponse.json(
    {
      success: true,
      employer: mapEmployerRow(data as Record<string, unknown>),
    },
    { headers: NO_STORE_HEADERS },
  );
}

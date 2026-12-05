
import { NextRequest, NextResponse } from "next/server";
import { parseJsonWithSizeLimit } from "@/lib/request-size-guard";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { enforceRateLimit } from "@/lib/rate-limit";
import { getOptionalVerifiedUserId } from "@/lib/customer-auth";
import { VALID_SERVICE_TYPES } from "@/lib/inquiries";

export async function POST(req: NextRequest) {
  try {
    // Apply rate limiting before processing the request.
    const rateLimitResponse = await enforceRateLimit(req, "inquiries");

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

    const { name, email, phone, serviceType, budget, details } =
      body as Record<string, unknown>;

    if (
      typeof name !== "string" ||
      typeof email !== "string" ||
      typeof phone !== "string" ||
      typeof serviceType !== "string"
    ) {
      return NextResponse.json(
        { error: "Missing or invalid required fields." },
        { status: 400 }
      );
    }

    const cleanName = name.trim();
    const cleanEmail = email.trim().toLowerCase();
    const cleanPhone = phone.trim();

    if (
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
      !VALID_SERVICE_TYPES.includes(
        serviceType as (typeof VALID_SERVICE_TYPES)[number],
      )
    ) {
      return NextResponse.json(
        { error: "Invalid service type." },
        { status: 400 }
      );
    }

    if (
      budget !== undefined &&
      budget !== null &&
      (typeof budget !== "string" || budget.length > 100)
    ) {
      return NextResponse.json(
        { error: "Invalid budget value." },
        { status: 400 }
      );
    }

    if (
      details !== undefined &&
      details !== null &&
      (typeof details !== "string" || details.length > 2000)
    ) {
      return NextResponse.json(
        { error: "Invalid details. Maximum length is 2000 characters." },
        { status: 400 }
      );
    }

    const verifiedUserId = await getOptionalVerifiedUserId();

    const { data, error } = await supabaseAdmin
      .from("inquiries")
      .insert({
        name: cleanName,
        email: cleanEmail,
        phone: cleanPhone,
        service_type: serviceType,
        budget: typeof budget === "string" ? budget.trim() || null : null,
        details: typeof details === "string" ? details.trim() || null : null,
        status: "New",
        user_id: verifiedUserId,
      })
      .select()
      .single();

    if (error) {
      console.error("Inquiry insert error:", error);

      return NextResponse.json(
        { error: "Failed to submit inquiry. Please try again." },
        { status: 500 }
      );
    }

    return NextResponse.json(
      { success: true, inquiry: data },
      { status: 201 }
    );
  } catch (error) {
    console.error("Unexpected inquiry API error:", error);

    return NextResponse.json(
      { error: "An unexpected server error occurred." },
      { status: 500 }
    );
  }
}

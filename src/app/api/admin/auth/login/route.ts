
import { NextRequest, NextResponse } from "next/server";
import {
  ADMIN_SESSION_COOKIE,
  createAdminSessionToken,
} from "@/lib/admin-auth";
import { createSupabaseServerClient } from "@/lib/supabase-server";
import { enforceRateLimit } from "@/lib/rate-limit";

export const runtime = "nodejs";

const SESSION_MAX_AGE = 8 * 60 * 60;

export async function POST(request: NextRequest) {
  const requestUrl = new URL(request.url);
  const origin = request.headers.get("origin");

  if (!origin || origin !== requestUrl.origin) {
    return NextResponse.json(
      { error: "Forbidden." },
      { status: 403, headers: { "Cache-Control": "no-store" } },
    );
  }

  const rateLimitResponse = await enforceRateLimit(request, "adminLogin");

  if (rateLimitResponse) {
    return rateLimitResponse;
  }

  const adminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();

  if (!adminEmail || !process.env.ADMIN_SESSION_SECRET) {
    return NextResponse.json(
      { error: "Administrator authentication is not configured." },
      { status: 500, headers: { "Cache-Control": "no-store" } },
    );
  }

  try {
    const body: unknown = await request.json();

    if (
      !body ||
      typeof body !== "object" ||
      !("email" in body) ||
      !("password" in body) ||
      typeof body.email !== "string" ||
      typeof body.password !== "string" ||
      body.email.length > 320 ||
      body.password.length < 1 ||
      body.password.length > 1024
    ) {
      return NextResponse.json(
        { error: "Invalid login details." },
        { status: 400, headers: { "Cache-Control": "no-store" } },
      );
    }

    const email = body.email.trim().toLowerCase();

    if (email !== adminEmail) {
      return NextResponse.json(
        { error: "Invalid email or password." },
        { status: 401, headers: { "Cache-Control": "no-store" } },
      );
    }

    const supabase = await createSupabaseServerClient();

    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password: body.password,
    });

    if (error || !data.user || !data.session) {
      return NextResponse.json(
        { error: "Invalid email or password." },
        { status: 401, headers: { "Cache-Control": "no-store" } },
      );
    }

    const user = data.user;
    const session = data.session;

    if (
      !user.email ||
      user.email.trim().toLowerCase() !== adminEmail ||
      !(user.email_confirmed_at || user.confirmed_at)
    ) {
      await supabase.auth.signOut();

      return NextResponse.json(
        { error: "Administrator account verification failed." },
        { status: 403, headers: { "Cache-Control": "no-store" } },
      );
    }

    const { data: claimsData, error: claimsError } =
      await supabase.auth.getClaims(session.access_token);

    const claims = claimsData?.claims;
    const sessionId = claims?.session_id;

    if (
      claimsError ||
      !claims ||
      claims.sub !== user.id ||
      typeof sessionId !== "string" ||
      sessionId.length === 0 ||
      typeof claims.email !== "string" ||
      claims.email.trim().toLowerCase() !== adminEmail
    ) {
      await supabase.auth.signOut();

      return NextResponse.json(
        { error: "Administrator session verification failed." },
        { status: 403, headers: { "Cache-Control": "no-store" } },
      );
    }

    const token = createAdminSessionToken({
      userId: user.id,
      sessionId,
      email: adminEmail,
    });

    const response = NextResponse.json(
      { success: true },
      { status: 200, headers: { "Cache-Control": "no-store" } },
    );

    response.cookies.set(ADMIN_SESSION_COOKIE, token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: SESSION_MAX_AGE,
    });

    return response;
  } catch (error) {
    console.error("Admin login error:", error);

    return NextResponse.json(
      { error: "Unable to complete administrator login." },
      { status: 500, headers: { "Cache-Control": "no-store" } },
    );
  }
}

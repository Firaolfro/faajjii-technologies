import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { ADMIN_SESSION_COOKIE } from "@/lib/admin-auth";
import { createSupabaseServerClient } from "@/lib/supabase-server";

export const runtime = "nodejs";

const RECOVERY_COOKIE = "faajjii_password_recovery";

function resolveSafeRedirectTarget(
  rawNext: string | null,
  isAdminLogout: boolean,
  failed: boolean,
): string {
  const defaultTarget = isAdminLogout ? "/admin/login" : "/login";

  if (failed) {
    return `${defaultTarget}?error=logout_failed`;
  }

  if (
    rawNext &&
    rawNext.startsWith("/") &&
    !rawNext.startsWith("//") &&
    !rawNext.includes("\\") &&
    !rawNext.includes("://")
  ) {
    return rawNext;
  }

  return defaultTarget;
}

function createLogoutRedirect(
  origin: string,
  targetPath: string,
) {
  const response = NextResponse.redirect(new URL(targetPath, origin), {
    status: 303,
    headers: {
      "Cache-Control": "no-store",
    },
  });

  // Clear the signed administrator session cookie.
  response.cookies.set(ADMIN_SESSION_COOKIE, "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 0,
    expires: new Date(0),
  });

  // Clear any lingering recovery marker cookie.
  response.cookies.set(RECOVERY_COOKIE, "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/auth/update-password",
    maxAge: 0,
    expires: new Date(0),
  });

  return response;
}

export async function POST(request: Request) {
  const requestUrl = new URL(request.url);
  const origin = request.headers.get("origin");

  // Validate that the logout request comes from this application.
  if (!origin || origin !== requestUrl.origin) {
    return NextResponse.json(
      { error: "Forbidden: Invalid request origin." },
      {
        status: 403,
        headers: {
          "Cache-Control": "no-store",
        },
      },
    );
  }

  const cookieStore = await cookies();
  const hasAdminCookie = Boolean(cookieStore.get(ADMIN_SESSION_COOKIE)?.value);

  let refererPath = "";
  const referer = request.headers.get("referer");
  if (referer) {
    try {
      const refUrl = new URL(referer);
      if (refUrl.origin === requestUrl.origin) {
        refererPath = refUrl.pathname;
      }
    } catch {
      // Ignore malformed referer
    }
  }

  const isAdminContext = hasAdminCookie || refererPath.startsWith("/admin");
  const nextParam = requestUrl.searchParams.get("next");

  try {
    const supabase = await createSupabaseServerClient();

    // Sign out the authenticated Supabase session.
    const { error } = await supabase.auth.signOut();

    if (error) {
      console.error("Supabase sign-out error:", error.message);
      return createLogoutRedirect(
        requestUrl.origin,
        resolveSafeRedirectTarget(nextParam, isAdminContext, true),
      );
    }

    return createLogoutRedirect(
      requestUrl.origin,
      resolveSafeRedirectTarget(nextParam, isAdminContext, false),
    );
  } catch (error) {
    console.error("Logout route error:", error);
    return createLogoutRedirect(
      requestUrl.origin,
      resolveSafeRedirectTarget(nextParam, isAdminContext, true),
    );
  }
}

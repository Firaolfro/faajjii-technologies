import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase-server";

export const runtime = "nodejs";

const RECOVERY_COOKIE = "faajjii_password_recovery";

function resolveSafeCustomerNext(rawNext: string | null): string {
  if (
    !rawNext ||
    !rawNext.startsWith("/") ||
    rawNext.startsWith("//") ||
    rawNext.includes("\\") ||
    rawNext.includes("://") ||
    rawNext.startsWith("/admin") ||
    rawNext.startsWith("/auth/update-password")
  ) {
    return "/account";
  }

  return rawNext;
}

function redirectToLogin(origin: string, errorCode: string) {
  const response = NextResponse.redirect(
    new URL(`/login?error=${encodeURIComponent(errorCode)}`, origin),
  );

  response.headers.set("Cache-Control", "no-store");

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

export async function GET(request: Request) {
  const url = new URL(request.url);

  // Handle errors returned directly by Supabase before checking for code.
  const supabaseError = url.searchParams.get("error");
  const errorCode = url.searchParams.get("error_code");

  if (supabaseError || errorCode) {
    console.error("Supabase authentication error:", {
      error: supabaseError,
      errorCode,
    });

    return redirectToLogin(
      url.origin,
      errorCode === "otp_expired"
        ? "reset_link_expired"
        : "verification_failed",
    );
  }

  const code = url.searchParams.get("code");

  if (!code?.trim()) {
    return redirectToLogin(url.origin, "missing_code");
  }

  try {
    const supabase = await createSupabaseServerClient();

    let firedPasswordRecovery = false;

    // Corroborate Supabase's recovery event during code exchange.
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event) => {
      if (event === "PASSWORD_RECOVERY") {
        firedPasswordRecovery = true;
      }
    });

    let exchangeResult;

    try {
      exchangeResult = await supabase.auth.exchangeCodeForSession(code);
    } finally {
      subscription.unsubscribe();
    }

    const { data, error } = exchangeResult;

    if (error || !data.session || !data.user) {
      console.error(
        "Supabase callback error:",
        error?.message ?? "Missing authentication session.",
      );

      return redirectToLogin(url.origin, "verification_failed");
    }

    // Rely strictly on Supabase's PKCE recovery determination (never URL params).
    const runtimeRedirectType = (
      data as unknown as { redirectType?: string | null }
    )?.redirectType;

    const isPasswordRecovery =
      firedPasswordRecovery || runtimeRedirectType === "recovery";

    const destination = isPasswordRecovery
      ? "/auth/update-password"
      : resolveSafeCustomerNext(url.searchParams.get("next"));

    const response = NextResponse.redirect(new URL(destination, url.origin));

    response.headers.set("Cache-Control", "no-store");

    if (isPasswordRecovery) {
      response.cookies.set(RECOVERY_COOKIE, "true", {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        path: "/auth/update-password",
        maxAge: 10 * 60,
      });
    } else {
      // Prevent an old recovery marker from being reused.
      response.cookies.set(RECOVERY_COOKIE, "", {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        path: "/auth/update-password",
        maxAge: 0,
        expires: new Date(0),
      });
    }

    return response;
  } catch (error) {
    console.error("Authentication callback error:", error);

    return redirectToLogin(url.origin, "verification_failed");
  }
}

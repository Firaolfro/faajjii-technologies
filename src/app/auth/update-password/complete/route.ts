import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { createSupabaseServerClient } from "@/lib/supabase-server";

export async function POST(request: Request) {
  const requestUrl = new URL(request.url);
  const origin = request.headers.get("origin");
  const cookieStore = await cookies();

  const recoveryMarker = cookieStore.get("faajjii_password_recovery");

  const clearRecoveryMarker = (response: NextResponse) => {
    response.cookies.set("faajjii_password_recovery", "", {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/auth/update-password",
      maxAge: 0,
      expires: new Date(0),
    });

    return response;
  };

  if (!origin || origin !== requestUrl.origin) {
    return NextResponse.json(
      { error: "Forbidden: Invalid request origin." },
      {
        status: 403,
        headers: { "Cache-Control": "no-store" },
      },
    );
  }

  if (recoveryMarker?.value !== "true") {
    return NextResponse.json(
      { error: "Invalid or expired recovery session." },
      {
        status: 403,
        headers: { "Cache-Control": "no-store" },
      },
    );
  }

  try {
    const supabase = await createSupabaseServerClient();

    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser();

    if (userError || !user) {
      return clearRecoveryMarker(
        NextResponse.json(
          { error: "Your recovery session has expired." },
          {
            status: 401,
            headers: { "Cache-Control": "no-store" },
          },
        ),
      );
    }

    const adminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
    const isAdminUser =
      Boolean(adminEmail) &&
      user.email?.trim().toLowerCase() === adminEmail;

    const redirectTo = isAdminUser
      ? "/admin/login?password_updated=true"
      : "/login?password_updated=true";

    const { error: signOutError } = await supabase.auth.signOut();

    if (signOutError) {
      console.error(
        "Password recovery completion sign-out error:",
        signOutError.message,
      );

      return clearRecoveryMarker(
        NextResponse.json(
          { error: "Unable to complete sign-out." },
          {
            status: 500,
            headers: { "Cache-Control": "no-store" },
          },
        ),
      );
    }

    return clearRecoveryMarker(
      NextResponse.json(
        { success: true, redirectTo },
        {
          status: 200,
          headers: { "Cache-Control": "no-store" },
        },
      ),
    );
  } catch (error) {
    console.error("Password recovery completion error:", error);

    return clearRecoveryMarker(
      NextResponse.json(
        { error: "Unable to complete the recovery process." },
        {
          status: 500,
          headers: { "Cache-Control": "no-store" },
        },
      ),
    );
  }
}

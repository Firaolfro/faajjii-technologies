import { Suspense } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase-server";
import UpdatePasswordClient from "./UpdatePasswordClient";

export default async function UpdatePasswordPage() {
  const cookieStore = await cookies();

  const recoveryMarker = cookieStore.get("faajjii_password_recovery");

  if (recoveryMarker?.value !== "true") {
    redirect("/login?error=invalid_recovery_session");
  }

  const supabase = await createSupabaseServerClient();

  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    redirect("/login?error=invalid_recovery_session");
  }

  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center">
          Loading password setup...
        </div>
      }
    >
      <UpdatePasswordClient />
    </Suspense>
  );
}

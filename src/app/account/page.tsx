import Link from "next/link";
import { redirect } from "next/navigation";
import { getCustomerSessionContext } from "@/lib/customer-auth";
import AccountClient from "./AccountClient";

export const dynamic = "force-dynamic";

export default async function AccountPage() {
  const ctx = await getCustomerSessionContext();

  if (!ctx.authenticated) {
    redirect("/login?next=/account");
  }

  if (!ctx.emailVerified) {
    return (
      <div className="min-h-screen bg-tech-gradient text-slate-100 flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-md glass-panel rounded-3xl border border-amber-400/30 p-8 text-center space-y-4">
          <h1 className="text-xl font-bold text-white">
            Email Verification Required
          </h1>
          <p className="text-xs text-slate-300 leading-relaxed">
            Your email address must be verified before you can access your
            customer account portal.
          </p>
          <div className="flex items-center justify-center gap-3 pt-2">
            <form action="/logout?next=/login" method="POST">
              <button
                type="submit"
                className="btn-metallic px-5 py-2.5 rounded-xl text-xs uppercase font-bold"
              >
                Sign Out
              </button>
            </form>
            <Link
              href="/"
              className="px-4 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs text-slate-200"
            >
              Back to Home
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <AccountClient
      user={ctx.user}
      profile={ctx.profile}
      profileMigrationPending={ctx.profileMigrationPending}
      recordsMigrationPending={ctx.recordsMigrationPending}
      orders={ctx.orders}
      inquiries={ctx.inquiries}
      applications={ctx.applications}
    />
  );
}

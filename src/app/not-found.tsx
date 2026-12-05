import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export default function NotFound() {
  return (
    <div className="min-h-screen bg-tech-gradient text-slate-100 flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md glass-panel rounded-3xl border border-sky-400/20 p-8 text-center space-y-5">
        <p className="text-xs font-bold uppercase tracking-widest text-sky-400">
          404 — Page Not Found
        </p>
        <h1 className="text-2xl font-extrabold text-white">
          We couldn&apos;t find that page
        </h1>
        <p className="text-xs text-slate-300 leading-relaxed">
          The page you requested may have been moved or is no longer available.
          Return to Faajjii Technologies to explore our solutions, hardware
          store, and EthioGatewayJobs.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <Link
            href="/"
            className="btn-metallic px-5 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider inline-flex items-center gap-2"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Home</span>
          </Link>
          <Link
            href="/account"
            className="px-4 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-semibold text-slate-200"
          >
            Customer Account
          </Link>
        </div>
      </div>
    </div>
  );
}

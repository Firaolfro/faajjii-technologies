"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { Mail, ArrowRight } from "lucide-react";
import { FaajjiLogo } from "@/components/brand/FaajjiLogo";
import { createSupabaseBrowserClient } from "@/lib/supabase-browser";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(null);
  const [processing, setProcessing] = useState(false);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (processing) return;

    setError(null);
    setStatus(null);

    const normalizedEmail = email.trim().toLowerCase();
    if (!normalizedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      setError("Please enter a valid email address.");
      return;
    }

    setProcessing(true);

    try {
      const supabase = createSupabaseBrowserClient();
      const { error: resetError } = await supabase.auth.resetPasswordForEmail(
        normalizedEmail,
        {
          redirectTo: `${window.location.origin}/auth/callback`,
        },
      );

      if (resetError) {
        console.error("Password reset request failed:", resetError.message);
        setError(
          "Unable to send the password reset email right now. Please try again later.",
        );
        return;
      }

      setStatus(
        "If an account exists for this email, a password reset link will be sent. Please check your inbox.",
      );
    } catch (err) {
      console.error("Password reset request error:", err);
      setError("An unexpected error occurred. Please try again.");
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div className="min-h-screen bg-tech-gradient text-slate-100 flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md glass-panel rounded-3xl border border-sky-500/25 p-8 sm:p-10 shadow-2xl">
        <div className="flex flex-col items-center text-center mb-6">
          <Link href="/" aria-label="Faajji Technologies Home">
            <FaajjiLogo size="md" variant="orbit" showText={false} />
          </Link>
          <h1 className="text-2xl font-extrabold text-white mt-3">
            Reset Your Password
          </h1>
          <p className="text-xs text-slate-300 mt-1">
            Enter your account email and we will send a password recovery link.
          </p>
        </div>

        {error && (
          <p
            role="alert"
            className="mb-4 rounded-xl bg-red-500/15 border border-red-400/30 p-3 text-xs text-red-200"
          >
            {error}
          </p>
        )}

        {status && (
          <p
            role="status"
            className="mb-4 rounded-xl bg-emerald-500/15 border border-emerald-400/30 p-3 text-xs text-emerald-200"
          >
            {status}
          </p>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="forgot-email"
              className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1.5"
            >
              Email Address
            </label>
            <div className="relative">
              <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-sky-400/70" />
              <input
                id="forgot-email"
                type="email"
                required
                autoComplete="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                disabled={processing}
                className="w-full glass-input pl-10 pr-4 py-3 rounded-xl text-sm text-white placeholder-slate-500 disabled:opacity-60"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={processing}
            className="w-full btn-metallic py-3 rounded-xl text-xs uppercase tracking-wider font-extrabold flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <span>{processing ? "Sending Link..." : "Send Reset Link"}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>

        <div className="mt-6 pt-4 border-t border-white/10 flex items-center justify-between text-xs text-slate-400">
          <Link href="/login" className="hover:text-white transition-colors">
            &larr; Back to Sign In
          </Link>
          <Link href="/register" className="hover:text-sky-300 transition-colors">
            Create Account
          </Link>
        </div>
      </div>
    </div>
  );
}

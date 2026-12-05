"use client";

import { Suspense, useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Eye, EyeOff, Lock, Mail, ArrowRight } from "lucide-react";
import { FaajjiLogo } from "@/components/brand/FaajjiLogo";
import { createSupabaseBrowserClient } from "@/lib/supabase-browser";
import { getAuthErrorMessage, sanitizeNextPath } from "@/lib/auth-messages";

function CustomerLoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(null);
  const [processing, setProcessing] = useState(false);

  const nextPath = sanitizeNextPath(searchParams.get("next"), "/account");

  useEffect(() => {
    const queryError = getAuthErrorMessage(searchParams.get("error"));
    const passwordUpdated = searchParams.get("password_updated") === "true";
    const registered = searchParams.get("registered");

    if (queryError) {
      setError(queryError);
    }
    if (passwordUpdated) {
      setStatus(
        "Your password has been updated. Sign in with your new password.",
      );
    } else if (registered === "check_email") {
      setStatus(
        "Account created. Please verify your email address before signing in.",
      );
    }
  }, [searchParams]);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (processing) return;

    setError(null);
    setStatus(null);

    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !password) {
      setError("Please enter your email and password.");
      return;
    }

    setProcessing(true);

    try {
      const supabase = createSupabaseBrowserClient();
      const { data, error: signInError } =
        await supabase.auth.signInWithPassword({
          email: cleanEmail,
          password,
        });

      if (signInError || !data.user || !data.session) {
        const message = signInError?.message?.toLowerCase() ?? "";
        if (message.includes("email not confirmed")) {
          setError(
            "Please verify your email address before signing in. Check your inbox for the verification link.",
          );
        } else {
          setError("Invalid email or password. Please try again.");
        }
        return;
      }

      if (!(data.user.email_confirmed_at || data.user.confirmed_at)) {
        await supabase.auth.signOut();
        setError(
          "Please verify your email address before accessing your account.",
        );
        return;
      }

      setPassword("");
      router.replace(nextPath);
      router.refresh();
    } catch (err) {
      console.error("Customer login failed:", err);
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
            Customer Sign In
          </h1>
          <p className="text-xs text-slate-300 mt-1">
            Access your Faajji Technologies account, hardware orders, and
            applications.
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
              htmlFor="customer-login-email"
              className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1.5"
            >
              Email Address
            </label>
            <div className="relative">
              <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-sky-400/70" />
              <input
                id="customer-login-email"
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

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label
                htmlFor="customer-login-password"
                className="block text-xs font-semibold uppercase tracking-wider text-slate-300"
              >
                Password
              </label>
              <Link
                href="/forgot-password"
                className="text-xs text-sky-400 hover:text-sky-300 hover:underline"
              >
                Forgot password?
              </Link>
            </div>
            <div className="relative">
              <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-sky-400/70" />
              <input
                id="customer-login-password"
                type={showPassword ? "text" : "password"}
                required
                autoComplete="current-password"
                placeholder="••••••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                disabled={processing}
                className="w-full glass-input pl-10 pr-12 py-3 rounded-xl text-sm text-white placeholder-slate-500 disabled:opacity-60"
              />
              <button
                type="button"
                aria-label={showPassword ? "Hide password" : "Show password"}
                aria-pressed={showPassword}
                onClick={() => setShowPassword((prev) => !prev)}
                disabled={processing}
                className="absolute inset-y-0 right-2 flex items-center px-2 text-slate-400 hover:text-white disabled:opacity-50"
              >
                {showPassword ? (
                  <EyeOff className="w-4 h-4" />
                ) : (
                  <Eye className="w-4 h-4" />
                )}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={processing}
            className="w-full btn-metallic py-3 rounded-xl text-xs uppercase tracking-wider font-extrabold flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <span>{processing ? "Signing In..." : "Sign In"}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>

        <div className="my-5 flex items-center gap-3">
          <div className="h-px flex-1 bg-white/10" />
          <span className="text-[11px] uppercase tracking-wider text-slate-400">
            or
          </span>
          <div className="h-px flex-1 bg-white/10" />
        </div>

        <button
          type="button"
          disabled={processing}
          onClick={async () => {
            setError(null);
            setStatus(null);
            setProcessing(true);
            try {
              const supabase = createSupabaseBrowserClient();
              const { error: oauthError } = await supabase.auth.signInWithOAuth({
                provider: "google",
                options: {
                  redirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(nextPath)}`,
                },
              });
              if (oauthError) {
                setError(
                  oauthError.message ||
                    "Google sign-in is not yet configured for this project.",
                );
                setProcessing(false);
              }
            } catch {
              setError("Unable to start Google sign-in right now.");
              setProcessing(false);
            }
          }}
          className="w-full py-2.5 px-4 rounded-xl bg-white/5 hover:bg-white/10 border border-white/15 text-xs font-bold text-white flex items-center justify-center gap-2.5 transition-colors disabled:opacity-50"
        >
          <span>Continue with Google</span>
        </button>

        <div className="mt-6 space-y-3 text-center text-xs">
          <p className="text-slate-300">
            New to Faajji Technologies?{" "}
            <Link
              href="/register"
              className="text-sky-400 font-semibold hover:text-sky-300 hover:underline"
            >
              Create an account
            </Link>
          </p>

          <div className="pt-3 border-t border-white/10 flex items-center justify-between text-slate-400">
            <Link href="/" className="hover:text-white transition-colors">
              &larr; Back to Home
            </Link>
            <Link
              href="/admin/login"
              className="hover:text-sky-300 transition-colors"
            >
              Administrator Portal
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-tech-gradient flex items-center justify-center text-slate-200 text-sm">
          Loading sign in...
        </div>
      }
    >
      <CustomerLoginForm />
    </Suspense>
  );
}

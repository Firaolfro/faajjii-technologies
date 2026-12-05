"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, Lock, Mail, User, ArrowRight, CheckCircle2 } from "lucide-react";
import { FaajjiLogo } from "@/components/brand/FaajjiLogo";
import { createSupabaseBrowserClient } from "@/lib/supabase-browser";

export default function RegisterPage() {
  const router = useRouter();

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [processing, setProcessing] = useState(false);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (processing) return;

    setError(null);
    setNotice(null);

    const cleanName = fullName.trim();
    const cleanEmail = email.trim().toLowerCase();

    if (cleanName.length < 2 || cleanName.length > 100) {
      setError("Please enter your full name (2 to 100 characters).");
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail) || cleanEmail.length > 254) {
      setError("Please enter a valid email address.");
      return;
    }

    if (password.length < 12) {
      setError("Your password must contain at least 12 characters.");
      return;
    }

    if (password !== confirmPassword) {
      setError("The passwords do not match.");
      return;
    }

    setProcessing(true);

    try {
      const supabase = createSupabaseBrowserClient();

      const { data, error: signUpError } = await supabase.auth.signUp({
        email: cleanEmail,
        password,
        options: {
          data: {
            full_name: cleanName,
          },
          emailRedirectTo: `${window.location.origin}/auth/callback`,
        },
      });

      if (signUpError) {
        const message = signUpError.message.toLowerCase();
        if (message.includes("rate limit")) {
          setError(
            "Email verification delivery is temporarily rate-limited. Please try again later.",
          );
        } else if (message.includes("already registered")) {
          setError(
            "An account with this email already exists. Please sign in instead.",
          );
        } else {
          setError("Unable to create your account. Please review your details and try again.");
        }
        return;
      }

      setPassword("");
      setConfirmPassword("");

      if (data.session && data.user) {
        router.replace("/account");
        router.refresh();
        return;
      }

      if (
        data.user &&
        Array.isArray(data.user.identities) &&
        data.user.identities.length === 0
      ) {
        setNotice(
          "If this email is already registered, please sign in or use Forgot Password to regain access.",
        );
        return;
      }

      setNotice(
        "Registration submitted! Please check your email inbox and click the verification link before signing in.",
      );
    } catch (err) {
      console.error("Customer registration failed:", err);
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
            Create Customer Account
          </h1>
          <p className="text-xs text-slate-300 mt-1">
            Register to track your hardware orders, inquiries, and job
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

        {notice ? (
          <div
            role="status"
            className="rounded-2xl bg-emerald-500/15 border border-emerald-400/30 p-5 text-center space-y-3"
          >
            <CheckCircle2 className="w-10 h-10 text-emerald-400 mx-auto" />
            <p className="text-xs text-emerald-100 leading-relaxed">{notice}</p>
            <Link
              href="/login"
              className="inline-flex items-center justify-center gap-2 btn-metallic px-5 py-2.5 rounded-xl text-xs uppercase font-extrabold"
            >
              <span>Go to Sign In</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="register-full-name"
                className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1.5"
              >
                Full Name
              </label>
              <div className="relative">
                <User className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-sky-400/70" />
                <input
                  id="register-full-name"
                  type="text"
                  required
                  minLength={2}
                  maxLength={100}
                  autoComplete="name"
                  placeholder="Abebe Bikila"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  disabled={processing}
                  className="w-full glass-input pl-10 pr-4 py-3 rounded-xl text-sm text-white placeholder-slate-500 disabled:opacity-60"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="register-email"
                className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1.5"
              >
                Email Address
              </label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-sky-400/70" />
                <input
                  id="register-email"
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
              <label
                htmlFor="register-password"
                className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1.5"
              >
                Password
              </label>
              <div className="relative">
                <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-sky-400/70" />
                <input
                  id="register-password"
                  type={showPassword ? "text" : "password"}
                  required
                  minLength={12}
                  autoComplete="new-password"
                  placeholder="Minimum 12 characters"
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
              <p className="mt-1 text-[11px] text-slate-400">
                Use at least 12 characters.
              </p>
            </div>

            <div>
              <label
                htmlFor="register-confirm-password"
                className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1.5"
              >
                Confirm Password
              </label>
              <div className="relative">
                <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-sky-400/70" />
                <input
                  id="register-confirm-password"
                  type={showPassword ? "text" : "password"}
                  required
                  minLength={12}
                  autoComplete="new-password"
                  placeholder="Re-enter your password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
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
              <span>{processing ? "Creating Account..." : "Create Account"}</span>
              <ArrowRight className="w-4 h-4" />
            </button>

            <div className="my-4 flex items-center gap-3">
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
                setProcessing(true);
                try {
                  const supabase = createSupabaseBrowserClient();
                  const { error: oauthError } =
                    await supabase.auth.signInWithOAuth({
                      provider: "google",
                      options: {
                        redirectTo: `${window.location.origin}/auth/callback?next=/account`,
                      },
                    });
                  if (oauthError) {
                    setError(
                      oauthError.message ||
                        "Google sign-up is not yet configured for this project.",
                    );
                    setProcessing(false);
                  }
                } catch {
                  setError("Unable to start Google sign-up right now.");
                  setProcessing(false);
                }
              }}
              className="w-full py-2.5 px-4 rounded-xl bg-white/5 hover:bg-white/10 border border-white/15 text-xs font-bold text-white flex items-center justify-center gap-2.5 transition-colors disabled:opacity-50"
            >
              <span>Sign up with Google</span>
            </button>
          </form>
        )}

        <div className="mt-6 space-y-3 text-center text-xs">
          <p className="text-slate-300">
            Already have an account?{" "}
            <Link
              href="/login"
              className="text-sky-400 font-semibold hover:text-sky-300 hover:underline"
            >
              Sign In
            </Link>
          </p>

          <div className="pt-3 border-t border-white/10 text-slate-400">
            <Link href="/" className="hover:text-white transition-colors">
              &larr; Back to Home
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

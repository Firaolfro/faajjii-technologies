"use client";

import { Suspense, useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Eye, EyeOff, ShieldCheck } from "lucide-react";
import { createSupabaseBrowserClient } from "@/lib/supabase-browser";
import { getAuthErrorMessage } from "@/lib/auth-messages";

function AdminLoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(null);
  const [loginProcessing, setLoginProcessing] = useState(false);
  const [forgotProcessing, setForgotProcessing] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  useEffect(() => {
    const queryError = getAuthErrorMessage(searchParams.get("error"));
    const passwordUpdated = searchParams.get("password_updated") === "true";

    if (queryError) {
      setError(queryError);
    }
    if (passwordUpdated) {
      setStatus(
        "Your password has been updated. Please sign in with your new password.",
      );
    }
  }, [searchParams]);

  const isProcessing = loginProcessing || forgotProcessing;

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (isProcessing) return;

    setError(null);
    setStatus(null);
    setLoginProcessing(true);

    try {
      const response = await fetch("/api/admin/auth/login", {
        method: "POST",
        credentials: "same-origin",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email: email.trim(),
          password,
        }),
      });

      const result: unknown = await response.json();

      if (
        !response.ok ||
        !result ||
        typeof result !== "object" ||
        !("success" in result) ||
        result.success !== true
      ) {
        const message =
          result &&
          typeof result === "object" &&
          "error" in result &&
          typeof result.error === "string"
            ? result.error
            : "Unable to sign in. Please check your credentials and try again.";

        setError(message);
        return;
      }

      setPassword("");
      router.replace("/admin");
      router.refresh();
    } catch (err: unknown) {
      console.error("Admin login request failed:", err);
      setError("An unexpected error occurred. Please try again.");
    } finally {
      setLoginProcessing(false);
    }
  };

  const handleForgot = async () => {
    if (isProcessing) return;

    setError(null);
    setStatus(null);

    const normalizedEmail = email.trim();

    if (!normalizedEmail) {
      setError(
        "Please enter your administrator email address before resetting your password.",
      );
      return;
    }

    setForgotProcessing(true);

    try {
      const supabaseBrowser = createSupabaseBrowserClient();

      const { error: resetError } =
        await supabaseBrowser.auth.resetPasswordForEmail(normalizedEmail, {
          redirectTo: `${window.location.origin}/auth/callback`,
        });

      if (resetError) {
        console.error("Password reset request failed:", resetError.message);

        setError("Unable to send the password reset email. Please try again.");
        return;
      }

      setStatus(
        "If an account exists for this email, a password reset link will be sent. Please check your inbox.",
      );
    } catch (err: unknown) {
      console.error("Password reset request failed:", err);
      setError("An unexpected error occurred. Please try again.");
    } finally {
      setForgotProcessing(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#001f3f] px-4 py-10">
      {/* Enterprise branding panel */}
      <div className="hidden md:flex md:w-1/2 max-w-xl h-full bg-gradient-to-br from-[#001f3f] to-[#003366] p-12 flex-col justify-center items-center rounded-2xl mr-6 border border-sky-500/20">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-sky-500/15 border border-sky-400/30 text-sky-300 text-xs font-semibold uppercase tracking-wider mb-4">
          <ShieldCheck className="w-4 h-4" />
          Restricted Operations Access
        </div>
        <h1 className="text-4xl lg:text-5xl font-extrabold text-white mb-4 tracking-wider text-center">
          Faajji Technologies
        </h1>
        <p className="text-lg text-gray-200 text-center">
          Enterprise Operations Portal
        </p>
      </div>

      {/* Admin login card */}
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm p-8 sm:p-10">
        <div className="flex items-center justify-center gap-2 text-xs font-bold uppercase tracking-wider text-blue-700 mb-2">
          <ShieldCheck className="w-4 h-4" />
          <span>Administrator Portal</span>
        </div>

        <h2 className="mb-6 text-center text-3xl font-bold text-gray-800">
          Admin Login
        </h2>

        {error && (
          <p
            role="alert"
            className="mb-4 rounded bg-red-100 p-3 text-sm text-red-700"
          >
            {error}
          </p>
        )}

        {status && (
          <p
            role="status"
            className="mb-4 rounded bg-green-100 p-3 text-sm text-green-700"
          >
            {status}
          </p>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label
              htmlFor="admin-login-email"
              className="block text-sm font-medium text-gray-700"
            >
              Administrator Email
            </label>

            <input
              id="admin-login-email"
              type="email"
              required
              autoComplete="username"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              disabled={isProcessing}
              className="mt-1 w-full rounded bg-[#001f3f] border border-gray-300 py-2 px-3 text-white placeholder-gray-400 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 disabled:opacity-60"
            />
          </div>

          <div>
            <label
              htmlFor="admin-login-password"
              className="block text-sm font-medium text-gray-700"
            >
              Password
            </label>

            <div className="relative">
              <input
                id="admin-login-password"
                type={showPassword ? "text" : "password"}
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                disabled={isProcessing}
                className="mt-1 w-full rounded bg-[#001f3f] border border-gray-300 py-2 px-3 pr-12 text-white placeholder-gray-400 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 disabled:opacity-60"
              />

              <button
                type="button"
                aria-label={showPassword ? "Hide password" : "Show password"}
                aria-pressed={showPassword}
                className="absolute inset-y-0 right-2 flex items-center justify-center px-2 text-gray-400 hover:text-white transition-colors disabled:opacity-50"
                onClick={() => setShowPassword((prev) => !prev)}
                disabled={isProcessing}
              >
                {showPassword ? (
                  <EyeOff size={19} strokeWidth={1.8} />
                ) : (
                  <Eye size={19} strokeWidth={1.8} />
                )}
              </button>
            </div>

            <p className="text-right mt-2">
              <button
                type="button"
                className="text-sm text-blue-600 hover:underline disabled:opacity-50"
                onClick={handleForgot}
                disabled={isProcessing}
              >
                {forgotProcessing ? "Sending..." : "Forgot Password?"}
              </button>
            </p>
          </div>

          <button
            type="submit"
            className="w-full rounded bg-blue-600 py-2.5 font-semibold text-white hover:bg-blue-700 transition-colors disabled:cursor-not-allowed disabled:opacity-50"
            disabled={isProcessing}
          >
            {loginProcessing ? "Signing In..." : "Sign In"}
          </button>
        </form>

        <div className="mt-6 pt-4 border-t border-gray-200 flex items-center justify-between text-xs text-gray-600">
          <Link href="/" className="hover:text-blue-600 transition-colors">
            &larr; Home
          </Link>
          <Link href="/login" className="hover:text-blue-600 transition-colors">
            Customer Login &rarr;
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function AdminLoginPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-[#001f3f] text-white text-sm">
          Loading administrator portal...
        </div>
      }
    >
      <AdminLoginForm />
    </Suspense>
  );
}

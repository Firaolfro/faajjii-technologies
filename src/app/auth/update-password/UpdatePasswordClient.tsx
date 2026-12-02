"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, Lock, ArrowRight } from "lucide-react";
import { FaajjiLogo } from "@/components/brand/FaajjiLogo";
import { createSupabaseBrowserClient } from "@/lib/supabase-browser";

export default function UpdatePasswordClient() {
  const supabaseBrowser = createSupabaseBrowserClient();
  const router = useRouter();

  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [processing, setProcessing] = useState(false);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (processing) return;

    setError(null);
    setNotice(null);

    if (password.length < 12) {
      setError("Your password must contain at least 12 characters.");
      return;
    }

    if (password !== confirm) {
      setError("The passwords do not match.");
      return;
    }

    setProcessing(true);

    try {
      const {
        data: { user },
        error: userError,
      } = await supabaseBrowser.auth.getUser();

      if (userError || !user) {
        setError(
          "Your recovery session has expired. Please request a new password reset email.",
        );
        return;
      }

      const { error: updateError } = await supabaseBrowser.auth.updateUser({
        password,
      });

      if (updateError) {
        console.error("Password update error:", updateError.message);
        setError("Unable to update your password. Please try again.");
        return;
      }

      setPassword("");
      setConfirm("");

      // Complete recovery and clear the server-side recovery marker.
      try {
        const response = await fetch("/auth/update-password/complete", {
          method: "POST",
          credentials: "same-origin",
          headers: {
            "Content-Type": "application/json",
          },
        });

        if (response.ok) {
          const result: unknown = await response.json().catch(() => null);
          const target =
            result &&
            typeof result === "object" &&
            "redirectTo" in result &&
            (result.redirectTo === "/admin/login?password_updated=true" ||
              result.redirectTo === "/login?password_updated=true")
              ? result.redirectTo
              : "/login?password_updated=true";

          router.replace(target);
          router.refresh();
          return;
        }

        console.error("Password recovery completion failed:", response.status);
      } catch (completionError) {
        console.error(
          "Password recovery completion request failed:",
          completionError,
        );
      }

      // The password has already changed. Try to end the browser session.
      try {
        const { error: signOutError } = await supabaseBrowser.auth.signOut();

        if (signOutError) {
          console.error("Fallback sign-out error:", signOutError.message);
          setNotice(
            "Your password was changed successfully, but automatic sign-out could not be completed. Close this tab and sign in again using your new password.",
          );
          return;
        }

        router.replace("/login?password_updated=true");
        router.refresh();
      } catch (signOutError) {
        console.error("Fallback sign-out failed:", signOutError);

        setNotice(
          "Your password was changed successfully, but automatic sign-out could not be completed. Close this tab and sign in again using your new password.",
        );
      }
    } catch (error) {
      console.error("Password update request failed:", error);
      setError("Something went wrong. Please try again.");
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
            Set Your Password
          </h1>
          <p className="text-xs text-slate-300 mt-1">
            Choose a strong new password for your Faajji Technologies account.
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

        {notice && (
          <p
            role="status"
            className="mb-4 rounded-xl bg-emerald-500/15 border border-emerald-400/30 p-3 text-xs text-emerald-200"
          >
            {notice}
          </p>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="new-password"
              className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1.5"
            >
              New Password
            </label>
            <div className="relative">
              <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-sky-400/70" />
              <input
                id="new-password"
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
              htmlFor="confirm-password"
              className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1.5"
            >
              Confirm Password
            </label>
            <div className="relative">
              <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-sky-400/70" />
              <input
                id="confirm-password"
                type={showPassword ? "text" : "password"}
                required
                minLength={12}
                autoComplete="new-password"
                placeholder="Re-enter your password"
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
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
            <span>{processing ? "Updating Password..." : "Update Password"}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>
      </div>
    </div>
  );
}

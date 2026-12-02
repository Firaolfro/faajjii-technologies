export const AUTH_ERROR_MESSAGES: Record<string, string> = {
  reset_link_expired:
    "Your password reset link has expired. Please request a new reset email.",
  verification_failed:
    "Authentication verification failed. Please request a new link or try signing in again.",
  missing_code:
    "Authentication verification code is missing or invalid. Please try again.",
  invalid_recovery_session:
    "Your password recovery session is invalid or has expired. Please request a new reset email.",
  logout_failed:
    "We could not complete sign-out cleanly. Please close your tab or try again.",
  admin_required:
    "Administrator authorization is required to access that page.",
  unverified_email:
    "Please verify your email address before accessing your account.",
};

export function getAuthErrorMessage(code: string | null): string | null {
  if (!code) return null;
  return (
    AUTH_ERROR_MESSAGES[code] ??
    "Authentication could not be completed. Please try again."
  );
}

export function sanitizeNextPath(
  rawNext: string | null,
  fallback = "/account",
): string {
  if (
    !rawNext ||
    !rawNext.startsWith("/") ||
    rawNext.startsWith("//") ||
    rawNext.includes("\\") ||
    rawNext.includes("://") ||
    rawNext.startsWith("/admin") ||
    rawNext.startsWith("/auth/update-password")
  ) {
    return fallback;
  }

  return rawNext;
}

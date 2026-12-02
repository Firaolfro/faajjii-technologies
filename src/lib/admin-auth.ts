import "server-only";

import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { createSupabaseServerClient } from "@/lib/supabase-server";
import { supabaseAdmin } from "@/lib/supabase-admin";

export const ADMIN_SESSION_COOKIE = "faajjii_admin_session";
const ADMIN_SESSION_ISSUER = "faajjii-technologies";
const ADMIN_SESSION_MAX_AGE = 8 * 60 * 60;
const ADMIN_SESSION_SECRET_LENGTH = 64;

interface AdminSessionPayload {
  sub: string;
  sid: string;
  email: string;
  iat: number;
  exp: number;
  iss: string;
}

function getAdminSecret(): string | null {
  const secret = process.env.ADMIN_SESSION_SECRET?.trim();

  if (
    !secret ||
    secret.length !== ADMIN_SESSION_SECRET_LENGTH ||
    !/^[a-f0-9]{64}$/i.test(secret)
  ) {
    return null;
  }

  return secret;
}

function signPayload(payload: string, secret: string): string {
  return createHmac("sha256", Buffer.from(secret, "hex"))
    .update(payload)
    .digest("base64url");
}

/**
 * Creates a signed administrator session token.
 * Call only after verifying the administrator's Supabase login.
 */
export function createAdminSessionToken(input: {
  userId: string;
  sessionId: string;
  email: string;
}): string {
  const secret = getAdminSecret();

  if (!secret) {
    throw new Error("ADMIN_SESSION_SECRET is missing or invalid.");
  }

  const now = Math.floor(Date.now() / 1000);

  const payload: AdminSessionPayload = {
    sub: input.userId,
    sid: input.sessionId,
    email: input.email.trim().toLowerCase(),
    iat: now,
    exp: now + ADMIN_SESSION_MAX_AGE,
    iss: ADMIN_SESSION_ISSUER,
  };

  const encodedPayload = Buffer.from(JSON.stringify(payload)).toString(
    "base64url",
  );

  const signature = signPayload(encodedPayload, secret);

  return `${encodedPayload}.${signature}`;
}

function verifyAdminSessionToken(
  token: string,
  secret: string,
): AdminSessionPayload | null {
  try {
    const parts = token.split(".");

    if (parts.length !== 2) return null;

    const [encodedPayload, suppliedSignature] = parts;

    if (!encodedPayload || !suppliedSignature) return null;

    const expectedSignature = signPayload(encodedPayload, secret);

    const expectedBuffer = Buffer.from(expectedSignature);
    const suppliedBuffer = Buffer.from(suppliedSignature);

    if (
      expectedBuffer.length !== suppliedBuffer.length ||
      !timingSafeEqual(expectedBuffer, suppliedBuffer)
    ) {
      return null;
    }

    const payload = JSON.parse(
      Buffer.from(encodedPayload, "base64url").toString("utf8"),
    ) as AdminSessionPayload;

    const now = Math.floor(Date.now() / 1000);

    if (
      !payload ||
      typeof payload.sub !== "string" ||
      typeof payload.sid !== "string" ||
      typeof payload.email !== "string" ||
      !Number.isInteger(payload.iat) ||
      !Number.isInteger(payload.exp) ||
      payload.iss !== ADMIN_SESSION_ISSUER ||
      payload.iat < 1700000000 ||
      payload.iat > now + 60 ||
      payload.exp <= now ||
      payload.exp - payload.iat > ADMIN_SESSION_MAX_AGE ||
      !/^[0-9a-f-]{36}$/i.test(payload.sub) ||
      !/^[0-9a-f-]{36}$/i.test(payload.sid)
    ) {
      return null;
    }

    return payload;
  } catch {
    return null;
  }
}

/**
 * Verifies the Supabase identity, signed admin cookie,
 * and database revocation status.
 */
export async function isAdminRequest(): Promise<boolean> {
  try {
    const adminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
    const secret = getAdminSecret();

    if (!adminEmail || !secret) return false;

    const cookieStore = await cookies();
    const token = cookieStore.get(ADMIN_SESSION_COOKIE)?.value;

    if (!token) return false;

    const payload = verifyAdminSessionToken(token, secret);

    if (!payload || payload.email !== adminEmail) return false;

    const supabase = await createSupabaseServerClient();

    const [userResult, claimsResult] = await Promise.all([
      supabase.auth.getUser(),
      supabase.auth.getClaims(),
    ]);

    const user = userResult.data.user;
    const claims = claimsResult.data?.claims;

    if (
      userResult.error ||
      claimsResult.error ||
      !user ||
      !claims ||
      !user.email ||
      user.id !== payload.sub ||
      claims.sub !== payload.sub ||
      claims.session_id !== payload.sid ||
      user.email.trim().toLowerCase() !== adminEmail ||
      payload.email !== user.email.trim().toLowerCase() ||
      !(user.email_confirmed_at || user.confirmed_at)
    ) {
      return false;
    }

    const { data: revocationData, error: revocationError } =
      await supabaseAdmin.rpc("check_admin_revocation", {
        p_iat_seconds: payload.iat,
        p_session_id: payload.sid,
      });

    if (revocationError) {
      return false;
    }

    const revocationRow = Array.isArray(revocationData)
      ? revocationData[0]
      : revocationData;

    if (
      !revocationRow ||
      typeof revocationRow !== "object" ||
      !("is_revoked" in revocationRow) ||
      revocationRow.is_revoked !== false
    ) {
      return false;
    }

    return true;
  } catch (error) {
    console.error("Admin session verification failed:", error);
    return false;
  }
}

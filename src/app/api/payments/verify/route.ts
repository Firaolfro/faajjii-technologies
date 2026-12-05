import { NextRequest, NextResponse } from "next/server";
import { getOptionalVerifiedUserId } from "@/lib/customer-auth";
import { isAdminRequest } from "@/lib/admin-auth";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { parseJsonWithSizeLimit } from "@/lib/request-size-guard";
import { isChapaConfigured } from "@/lib/payments";

export const runtime = "nodejs";

const NO_STORE_HEADERS = {
  "Cache-Control": "no-store, no-cache, must-revalidate",
};

export async function POST(req: NextRequest) {
  const requestUrl = new URL(req.url);
  const origin = req.headers.get("origin");
  if (!origin || origin !== requestUrl.origin) {
    return NextResponse.json(
      { error: "Forbidden: Invalid request origin." },
      { status: 403, headers: NO_STORE_HEADERS },
    );
  }

  const parsed = await parseJsonWithSizeLimit(req);
  if (parsed.error) return parsed.error;

  const body = (parsed.data ?? {}) as Record<string, unknown>;
  const txRef = typeof body.txRef === "string" ? body.txRef.trim() : "";

  if (!txRef || txRef.length > 120) {
    return NextResponse.json(
      { error: "Valid txRef is required." },
      { status: 400, headers: NO_STORE_HEADERS },
    );
  }

  const { data: payment, error } = await supabaseAdmin
    .from("payments")
    .select(
      "id, user_id, customer_email, tx_ref, provider, amount_etb, currency, status, verified_at",
    )
    .eq("tx_ref", txRef)
    .maybeSingle();

  if (error) {
    return NextResponse.json(
      { error: "Failed to look up payment record." },
      { status: 500, headers: NO_STORE_HEADERS },
    );
  }
  if (!payment) {
    return NextResponse.json(
      { error: "Payment record not found." },
      { status: 404, headers: NO_STORE_HEADERS },
    );
  }

  const [userId, isAdmin] = await Promise.all([
    getOptionalVerifiedUserId(),
    isAdminRequest(),
  ]);
  const customerEmail =
    typeof body.customerEmail === "string"
      ? body.customerEmail.trim().toLowerCase()
      : "";

  if (!isAdmin) {
    if (payment.user_id) {
      if (!userId || userId !== payment.user_id) {
        return NextResponse.json(
          { error: "Forbidden: You do not own this payment." },
          { status: 403, headers: NO_STORE_HEADERS },
        );
      }
    } else if (
      !customerEmail ||
      customerEmail !== String(payment.customer_email ?? "").toLowerCase()
    ) {
      return NextResponse.json(
        { error: "Forbidden: Email does not match guest payment." },
        { status: 403, headers: NO_STORE_HEADERS },
      );
    }
  }

  // Idempotent: never re-process an already successful payment
  if (payment.status === "successful") {
    return NextResponse.json(
      {
        success: true,
        alreadyVerified: true,
        status: payment.status,
        verifiedAt: payment.verified_at,
      },
      { headers: NO_STORE_HEADERS },
    );
  }

  if (payment.provider !== "chapa") {
    return NextResponse.json(
      {
        success: true,
        status: payment.status,
        message: "Non-gateway payments require manual or delivery confirmation.",
      },
      { headers: NO_STORE_HEADERS },
    );
  }

  const chapaKey = process.env.CHAPA_SECRET_KEY?.trim();
  if (!chapaKey || !isChapaConfigured()) {
    return NextResponse.json(
      {
        error:
          "Chapa server verification is not configured (missing CHAPA_SECRET_KEY).",
        chapaConfigured: false,
      },
      { status: 503, headers: NO_STORE_HEADERS },
    );
  }

  const verifyRes = await fetch(
    `https://api.chapa.co/v1/transaction/verify/${encodeURIComponent(txRef)}`,
    {
      method: "GET",
      headers: {
        Authorization: `Bearer ${chapaKey}`,
      },
      cache: "no-store",
    },
  );

  const verifyJson = await verifyRes.json().catch(() => null);
  const gatewayStatus = String(
    verifyJson?.data?.status ?? "",
  ).toLowerCase();
  const gatewayAmount = Number(verifyJson?.data?.amount ?? 0);
  const gatewayCurrency = String(
    verifyJson?.data?.currency ?? "",
  ).toUpperCase();
  const gatewayTxRef = String(verifyJson?.data?.tx_ref ?? "");

  if (
    verifyRes.ok &&
    verifyJson?.status === "success" &&
    gatewayStatus === "success" &&
    gatewayCurrency === "ETB" &&
    gatewayTxRef === payment.tx_ref &&
    gatewayAmount === Number(payment.amount_etb)
  ) {
    const nowIso = new Date().toISOString();
    const { data: updated, error: updateError } = await supabaseAdmin
      .from("payments")
      .update({
        status: "successful",
        provider_tx_id:
          typeof verifyJson?.data?.reference === "string"
            ? verifyJson.data.reference
            : null,
        verified_at: nowIso,
      })
      .eq("id", payment.id)
      .eq("status", "pending")
      .select("id, status, verified_at")
      .maybeSingle();

    if (updateError) {
      return NextResponse.json(
        { error: "Failed to persist payment verification." },
        { status: 500, headers: NO_STORE_HEADERS },
      );
    }

    if (!updated) {
      return NextResponse.json(
        {
          success: true,
          alreadyVerified: true,
          status: "successful",
        },
        { headers: NO_STORE_HEADERS },
      );
    }

    return NextResponse.json(
      {
        success: true,
        status: "successful",
        verifiedAt: updated.verified_at ?? nowIso,
      },
      { headers: NO_STORE_HEADERS },
    );
  }

  return NextResponse.json(
    {
      success: false,
      status: payment.status,
      message: "Payment could not be verified as successful with Chapa.",
    },
    { status: 400, headers: NO_STORE_HEADERS },
  );
}

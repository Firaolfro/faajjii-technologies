import { NextRequest, NextResponse } from "next/server";
import { randomUUID } from "crypto";
import { getOptionalVerifiedUserId } from "@/lib/customer-auth";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { parseJsonWithSizeLimit } from "@/lib/request-size-guard";
import {
  isChapaConfigured,
  PAYMENT_DIVISIONS,
  PAYMENT_PROVIDERS,
  type PaymentDivision,
  type PaymentProvider,
  type PaymentRecord,
  type PaymentStatus,
} from "@/lib/payments";

export const runtime = "nodejs";

const NO_STORE_HEADERS = {
  "Cache-Control": "no-store, no-cache, must-revalidate",
};

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function isValidOrigin(req: NextRequest): boolean {
  const requestUrl = new URL(req.url);
  const origin = req.headers.get("origin");
  return Boolean(origin && origin === requestUrl.origin);
}

function mapPaymentRow(row: Record<string, unknown>): PaymentRecord {
  return {
    id: String(row.id ?? ""),
    userId: typeof row.user_id === "string" ? row.user_id : null,
    division: row.division as PaymentDivision,
    referenceType: row.reference_type as PaymentRecord["referenceType"],
    referenceId:
      typeof row.reference_id === "string" ? row.reference_id : null,
    provider: row.provider as PaymentProvider,
    txRef: String(row.tx_ref ?? ""),
    providerTxId:
      typeof row.provider_tx_id === "string" ? row.provider_tx_id : null,
    amountEtb: Number(row.amount_etb ?? 0),
    currency: "ETB",
    status: row.status as PaymentStatus,
    customerName: String(row.customer_name ?? ""),
    customerEmail: String(row.customer_email ?? ""),
    customerPhone:
      typeof row.customer_phone === "string" ? row.customer_phone : null,
    verifiedAt: typeof row.verified_at === "string" ? row.verified_at : null,
    createdAt: String(row.created_at ?? ""),
  };
}

export async function GET() {
  const userId = await getOptionalVerifiedUserId();
  if (!userId) {
    return NextResponse.json(
      { error: "Authentication required." },
      { status: 401, headers: NO_STORE_HEADERS },
    );
  }

  const { data, error } = await supabaseAdmin
    .from("payments")
    .select(
      "id, user_id, division, reference_type, reference_id, provider, tx_ref, provider_tx_id, amount_etb, currency, status, customer_name, customer_email, customer_phone, verified_at, created_at",
    )
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(50);

  if (error) {
    if (error.code === "PGRST205" || error.code === "42P01") {
      return NextResponse.json(
        {
          success: true,
          payments: [],
          chapaConfigured: isChapaConfigured(),
          migrationPending: true,
        },
        { headers: NO_STORE_HEADERS },
      );
    }
    return NextResponse.json(
      { error: "Failed to load payment history." },
      { status: 500, headers: NO_STORE_HEADERS },
    );
  }

  return NextResponse.json(
    {
      success: true,
      payments: (data ?? []).map((r) =>
        mapPaymentRow(r as Record<string, unknown>),
      ),
      chapaConfigured: isChapaConfigured(),
    },
    { headers: NO_STORE_HEADERS },
  );
}

export async function POST(req: NextRequest) {
  if (!isValidOrigin(req)) {
    return NextResponse.json(
      { error: "Forbidden: Invalid request origin." },
      { status: 403, headers: NO_STORE_HEADERS },
    );
  }

  const parsed = await parseJsonWithSizeLimit(req);
  if (parsed.error) return parsed.error;

  const body = (parsed.data ?? {}) as Record<string, unknown>;
  const userId = await getOptionalVerifiedUserId();

  const division =
    typeof body.division === "string" ? body.division.trim() : "general";
  const referenceType =
    typeof body.referenceType === "string"
      ? body.referenceType.trim()
      : "general";
  const referenceId =
    typeof body.referenceId === "string" ? body.referenceId.trim() : null;
  const provider =
    typeof body.provider === "string"
      ? body.provider.trim()
      : "cash_on_delivery";
  const idempotencyKey =
    typeof body.idempotencyKey === "string" && body.idempotencyKey.trim()
      ? body.idempotencyKey.trim().slice(0, 120)
      : null;

  const customerName =
    typeof body.customerName === "string" ? body.customerName.trim() : "";
  const customerEmail =
    typeof body.customerEmail === "string"
      ? body.customerEmail.trim().toLowerCase()
      : "";
  const customerPhone =
    typeof body.customerPhone === "string" ? body.customerPhone.trim() : "";

  if (!PAYMENT_DIVISIONS.includes(division as PaymentDivision)) {
    return NextResponse.json(
      { error: "Invalid payment division." },
      { status: 400, headers: NO_STORE_HEADERS },
    );
  }
  if (!PAYMENT_PROVIDERS.includes(provider as PaymentProvider)) {
    return NextResponse.json(
      { error: "Invalid payment provider." },
      { status: 400, headers: NO_STORE_HEADERS },
    );
  }
  if (
    !["order", "inquiry", "job_service", "general"].includes(referenceType)
  ) {
    return NextResponse.json(
      { error: "Invalid reference type." },
      { status: 400, headers: NO_STORE_HEADERS },
    );
  }
  if (referenceId && !UUID_REGEX.test(referenceId)) {
    return NextResponse.json(
      { error: "Invalid reference ID." },
      { status: 400, headers: NO_STORE_HEADERS },
    );
  }

  // Scope idempotency lookup to the authenticated user or matching guest email
  if (idempotencyKey) {
    let idemQuery = supabaseAdmin
      .from("payments")
      .select(
        "id, user_id, division, reference_type, reference_id, provider, tx_ref, provider_tx_id, amount_etb, currency, status, customer_name, customer_email, customer_phone, verified_at, created_at",
      )
      .eq("idempotency_key", idempotencyKey);

    if (userId) {
      idemQuery = idemQuery.eq("user_id", userId);
    } else if (customerEmail) {
      idemQuery = idemQuery
        .is("user_id", null)
        .eq("customer_email", customerEmail);
    } else {
      idemQuery = idemQuery.eq("id", "00000000-0000-0000-0000-000000000000");
    }

    const { data: existing } = await idemQuery.maybeSingle();

    if (existing) {
      return NextResponse.json(
        {
          success: true,
          idempotentReplay: true,
          payment: mapPaymentRow(existing as Record<string, unknown>),
          chapaConfigured: isChapaConfigured(),
        },
        { headers: NO_STORE_HEADERS },
      );
    }
  }

  // Determine amount_etb server-side and verify ownership/guest-email match
  let amountEtb =
    typeof body.amountEtb === "number" && Number.isFinite(body.amountEtb)
      ? Math.round(body.amountEtb)
      : 0;

  if (referenceType === "order" && referenceId) {
    const { data: orderRow } = await supabaseAdmin
      .from("store_orders")
      .select("id, user_id, customer_email, total_etb")
      .eq("id", referenceId)
      .maybeSingle();
    if (!orderRow) {
      return NextResponse.json(
        { error: "Referenced order not found." },
        { status: 404, headers: NO_STORE_HEADERS },
      );
    }
    if (orderRow.user_id) {
      if (!userId || userId !== orderRow.user_id) {
        return NextResponse.json(
          { error: "Forbidden: You do not own this order." },
          { status: 403, headers: NO_STORE_HEADERS },
        );
      }
    } else if (
      !customerEmail ||
      customerEmail !== String(orderRow.customer_email ?? "").toLowerCase()
    ) {
      return NextResponse.json(
        { error: "Forbidden: Email does not match guest order." },
        { status: 403, headers: NO_STORE_HEADERS },
      );
    }
    amountEtb = Number(orderRow.total_etb ?? 0);
  } else if (referenceType === "inquiry" && referenceId) {
    const { data: inqRow } = await supabaseAdmin
      .from("inquiries")
      .select("id, user_id, email, quoted_amount_etb")
      .eq("id", referenceId)
      .maybeSingle();
    if (!inqRow) {
      return NextResponse.json(
        { error: "Referenced inquiry not found." },
        { status: 404, headers: NO_STORE_HEADERS },
      );
    }
    if (inqRow.user_id) {
      if (!userId || userId !== inqRow.user_id) {
        return NextResponse.json(
          { error: "Forbidden: You do not own this inquiry." },
          { status: 403, headers: NO_STORE_HEADERS },
        );
      }
    } else if (
      !customerEmail ||
      customerEmail !== String(inqRow.email ?? "").toLowerCase()
    ) {
      return NextResponse.json(
        { error: "Forbidden: Email does not match guest inquiry." },
        { status: 403, headers: NO_STORE_HEADERS },
      );
    }
    if (inqRow.quoted_amount_etb !== null) {
      amountEtb = Number(inqRow.quoted_amount_etb);
    }
  }

  if (amountEtb <= 0) {
    return NextResponse.json(
      { error: "Payment amount in ETB must be greater than zero." },
      { status: 400, headers: NO_STORE_HEADERS },
    );
  }

  const txRef = `FJ-${Date.now()}-${randomUUID().slice(0, 8).toUpperCase()}`;

  const { data: inserted, error: insertError } = await supabaseAdmin
    .from("payments")
    .insert({
      user_id: userId,
      division,
      reference_type: referenceType,
      reference_id: referenceId,
      provider,
      tx_ref: txRef,
      idempotency_key: idempotencyKey,
      amount_etb: amountEtb,
      currency: "ETB",
      status: "pending",
      customer_name: customerName.slice(0, 150),
      customer_email: customerEmail.slice(0, 254),
      customer_phone: customerPhone ? customerPhone.slice(0, 30) : null,
    })
    .select(
      "id, user_id, division, reference_type, reference_id, provider, tx_ref, provider_tx_id, amount_etb, currency, status, customer_name, customer_email, customer_phone, verified_at, created_at",
    )
    .single();

  if (insertError || !inserted) {
    if (insertError?.code === "PGRST205" || insertError?.code === "42P01") {
      return NextResponse.json(
        {
          error:
            "Payments table is not yet initialized. Apply the WP5 migration first.",
          migrationPending: true,
        },
        { status: 503, headers: NO_STORE_HEADERS },
      );
    }
    return NextResponse.json(
      { error: "Failed to initialize payment record." },
      { status: 500, headers: NO_STORE_HEADERS },
    );
  }

  const payment = mapPaymentRow(inserted as Record<string, unknown>);

  // If Chapa is selected, initialize only if CHAPA_SECRET_KEY is configured
  if (provider === "chapa") {
    const chapaKey = process.env.CHAPA_SECRET_KEY?.trim();
    if (!chapaKey) {
      return NextResponse.json(
        {
          success: true,
          payment,
          providerReady: false,
          chapaConfigured: false,
          message:
            "Payment record created in pending state. Chapa checkout requires CHAPA_SECRET_KEY configuration on the server.",
        },
        { status: 201, headers: NO_STORE_HEADERS },
      );
    }

    const requestUrl = new URL(req.url);
    const chapaRes = await fetch(
      "https://api.chapa.co/v1/transaction/initialize",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${chapaKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          amount: String(amountEtb),
          currency: "ETB",
          email: customerEmail || "customer@faajjii.com",
          first_name: customerName || "Customer",
          tx_ref: txRef,
          return_url: `${requestUrl.origin}/account?payment_tx_ref=${encodeURIComponent(txRef)}`,
        }),
      },
    );

    const chapaJson = await chapaRes.json().catch(() => null);
    const checkoutUrl = chapaJson?.data?.checkout_url;
    if (!chapaRes.ok || !checkoutUrl) {
      return NextResponse.json(
        {
          success: true,
          payment,
          providerReady: true,
          chapaConfigured: true,
          checkoutUrl: null,
          message:
            chapaJson?.message ||
            "Payment recorded, but Chapa initialization did not return a checkout URL.",
        },
        { status: 201, headers: NO_STORE_HEADERS },
      );
    }

    return NextResponse.json(
      {
        success: true,
        payment,
        providerReady: true,
        chapaConfigured: true,
        checkoutUrl,
      },
      { status: 201, headers: NO_STORE_HEADERS },
    );
  }

  return NextResponse.json(
    {
      success: true,
      payment,
      chapaConfigured: isChapaConfigured(),
    },
    { status: 201, headers: NO_STORE_HEADERS },
  );
}

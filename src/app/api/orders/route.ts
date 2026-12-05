import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { parseJsonWithSizeLimit } from "@/lib/request-size-guard";
import { enforceRateLimit } from "@/lib/rate-limit";
import { getOptionalVerifiedUserId } from "@/lib/customer-auth";

const VALID_SUBCITIES = [
  "Bole, Addis Ababa",
  "Kirkos, Addis Ababa",
  "Yeka, Addis Ababa",
  "Nifas Silk-Lafto, Addis Ababa",
  "Arada, Addis Ababa",
  "Gullele, Addis Ababa",
  "Outside Addis Ababa",
];

const VALID_PAYMENT_METHODS = ["Cash on Delivery"];

const MAX_ITEMS = 20;
const MAX_QUANTITY = 100;

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const CACHE_HEADERS = {
  "Cache-Control": "no-store",
};

interface CheckoutItem {
  id: string;
  quantity: number;
}

interface CreatedOrder {
  id: string;
  order_number: string;
  total_amount: number | string;
  status: string;
}

function cleanCustomerName(value: string): string | null {
  const name = value.trim().replace(/\s+/g, " ");

  if (
    name.length < 2 ||
    name.length > 100 ||
    /[\u0000-\u001F\u007F]/.test(name)
  ) {
    return null;
  }

  return name;
}

function jsonError(message: string, status: number) {
  return NextResponse.json(
    { error: message },
    { status, headers: CACHE_HEADERS },
  );
}

function isCheckoutItem(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export async function POST(req: NextRequest) {
  try {
    // Rate-limit before processing the request.
    const rateLimitResponse = await enforceRateLimit(req, "orders");

    if (rateLimitResponse) {
      return rateLimitResponse;
    }

    // Enforce the shared 1 MiB request-size limit.
    const { data: body, error: parseError } = await parseJsonWithSizeLimit(req);

    if (parseError) {
      parseError.headers.set("Cache-Control", CACHE_HEADERS["Cache-Control"]);

      return parseError;
    }

    if (typeof body !== "object" || body === null || Array.isArray(body)) {
      return jsonError("Invalid request body.", 400);
    }

    const requestData = body as Record<string, unknown>;

    const {
      customerName,
      customerPhone,
      deliverySubcity,
      paymentMethod,
      items,
    } = requestData;

    if (
      typeof customerName !== "string" ||
      typeof customerPhone !== "string" ||
      typeof deliverySubcity !== "string" ||
      typeof paymentMethod !== "string" ||
      !Array.isArray(items) ||
      items.length === 0 ||
      items.length > MAX_ITEMS
    ) {
      return jsonError("Missing or invalid required fields.", 400);
    }

    // Validate customer name.
    const cleanName = cleanCustomerName(customerName);

    if (!cleanName) {
      return jsonError("Invalid customer name.", 400);
    }

    // Validate phone number.
    const cleanPhone = customerPhone.trim();

    if (
      cleanPhone.length < 7 ||
      cleanPhone.length > 20 ||
      !/^[0-9+\-()\s]+$/.test(cleanPhone) ||
      !/\d/.test(cleanPhone)
    ) {
      return jsonError("Invalid phone number.", 400);
    }

    // Validate delivery location.
    if (!VALID_SUBCITIES.includes(deliverySubcity)) {
      return jsonError("Invalid delivery subcity.", 400);
    }

    // Only currently supported payment methods are accepted.
    if (!VALID_PAYMENT_METHODS.includes(paymentMethod)) {
      return jsonError("Invalid payment method.", 400);
    }

    // Validate product IDs and quantities.
    // Product names, prices and stock are deliberately not accepted
    // from the client as authoritative values.
    const sanitizedItems: CheckoutItem[] = [];
    const seenProductIds = new Set<string>();

    for (const item of items) {
      if (!isCheckoutItem(item)) {
        return jsonError("Invalid order item.", 400);
      }

      const productId = item.id;
      const quantity = item.quantity;

      if (
        typeof productId !== "string" ||
        !UUID_REGEX.test(productId) ||
        typeof quantity !== "number" ||
        !Number.isSafeInteger(quantity) ||
        quantity < 1 ||
        quantity > MAX_QUANTITY
      ) {
        return jsonError("Invalid order item.", 400);
      }

      const normalizedId = productId.toLowerCase();

      if (seenProductIds.has(normalizedId)) {
        return jsonError("Duplicate products are not allowed.", 400);
      }

      seenProductIds.add(normalizedId);

      sanitizedItems.push({
        id: normalizedId,
        quantity,
      });
    }

    // Resolve verified customer identity from server session (never from body).
    const verifiedUserId = await getOptionalVerifiedUserId();

    // Generate the order reference on the server.
    const orderNumber = `ORD-${Date.now()}-${crypto
      .randomUUID()
      .slice(0, 8)
      .toUpperCase()}`;

    // The database function:
    // 1. Locks the requested product rows.
    // 2. Checks active status and available stock.
    // 3. Reads current names and prices from the database.
    // 4. Calculates the total using database numeric values.
    // 5. Reserves stock.
    // 6. Creates the order in the same transaction.
    const { data, error } = await supabaseAdmin.rpc("place_hardware_order", {
      p_order_number: orderNumber,
      p_customer_name: cleanName,
      p_customer_phone: cleanPhone,
      p_delivery_subcity: deliverySubcity,
      p_payment_method: paymentMethod,
      p_items: sanitizedItems,
    });

    if (error) {
      console.error("Transactional checkout error:", {
        code: error.code,
        message: error.message,
      });

      const databaseMessage = error.message.toLowerCase();

      if (
        databaseMessage.includes("insufficient stock") ||
        databaseMessage.includes("no longer available")
      ) {
        return jsonError(
          "One or more products are unavailable or have insufficient stock. Please refresh the catalog and try again.",
          409,
        );
      }

      if (
        databaseMessage.includes("invalid order") ||
        databaseMessage.includes("invalid customer") ||
        databaseMessage.includes("invalid delivery") ||
        databaseMessage.includes("unsupported payment") ||
        databaseMessage.includes("duplicate products") ||
        databaseMessage.includes("between 1 and 20") ||
        databaseMessage.includes("one or more order items")
      ) {
        return jsonError(
          "Some checkout information is invalid. Please review your order.",
          400,
        );
      }

      return jsonError("Failed to place order. Please try again.", 500);
    }

    // The RPC returns a JSON object containing the created order.
    const order = data as CreatedOrder | null;

    if (
      !order ||
      typeof order.id !== "string" ||
      typeof order.order_number !== "string" ||
      order.total_amount === undefined ||
      typeof order.status !== "string"
    ) {
      console.error("Unexpected checkout RPC response:", data);

      return jsonError(
        "The order could not be confirmed. Please contact support before placing another order.",
        500,
      );
    }

    let ownershipLinkFailed = false;

    if (verifiedUserId) {
      let lastLinkError: { code?: string; message?: string } | null = null;

      for (let attempt = 1; attempt <= 2; attempt += 1) {
        const { error: linkError } = await supabaseAdmin
          .from("orders")
          .update({ user_id: verifiedUserId })
          .eq("id", order.id)
          .is("user_id", null);

        if (!linkError) {
          lastLinkError = null;
          break;
        }

        lastLinkError = linkError;
      }

      if (lastLinkError) {
        ownershipLinkFailed = true;
        console.error("Failed to link order to verified user after retry:", {
          orderId: order.id,
          attempts: 2,
          code: lastLinkError.code,
          message: lastLinkError.message,
        });
      }
    }

    return NextResponse.json(
      {
        success: true,
        order,
        ...(ownershipLinkFailed
          ? {
              ownershipLinked: false,
              warning:
                "Your order was placed, but it could not be linked to your account history automatically.",
            }
          : {}),
      },
      {
        status: 201,
        headers: CACHE_HEADERS,
      },
    );
  } catch (error) {
    console.error("Unexpected order API error:", error);

    return jsonError("An unexpected server error occurred.", 500);
  }
}

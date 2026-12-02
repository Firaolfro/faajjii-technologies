import { NextRequest, NextResponse } from "next/server";
import { isAdminRequest } from "@/lib/admin-auth";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { parseJsonWithSizeLimit } from "@/lib/request-size-guard";

type TableName = "orders" | "inquiries" | "job_applications";

const ALLOWED_STATUSES: Record<TableName, string[]> = {
  orders: [
    "Pending",
    "Processing",
    "Out for Delivery",
    "Delivered",
    "Cancelled",
  ],
  inquiries: ["New", "Contacted", "Proposal Sent", "Closed"],
  job_applications: ["Under Review", "Shortlisted", "Interviewing", "Rejected"],
};

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const CACHE_HEADERS = {
  "Cache-Control": "no-store, no-cache, must-revalidate",
};

function jsonError(message: string, status: number) {
  return NextResponse.json(
    { error: message },
    { status, headers: CACHE_HEADERS },
  );
}

export async function PATCH(req: NextRequest) {
  try {
    const requestUrl = new URL(req.url);
    const origin = req.headers.get("origin");

    if (!origin || origin !== requestUrl.origin) {
      return jsonError("Forbidden: Invalid request origin.", 403);
    }

    if (!(await isAdminRequest())) {
      return jsonError("Unauthorized.", 403);
    }

    const parsed = await parseJsonWithSizeLimit(req);

    if (parsed.error) {
      parsed.error.headers.set("Cache-Control", CACHE_HEADERS["Cache-Control"]);

      return parsed.error;
    }

    const body = parsed.data;

    if (typeof body !== "object" || body === null || Array.isArray(body)) {
      return jsonError("Request body must be a JSON object.", 400);
    }

    const { table, id, status } = body as Record<string, unknown>;

    if (
      typeof table !== "string" ||
      typeof id !== "string" ||
      typeof status !== "string"
    ) {
      return jsonError("Missing required fields: table, id, status.", 400);
    }

    if (!Object.prototype.hasOwnProperty.call(ALLOWED_STATUSES, table)) {
      return jsonError("Invalid table name.", 400);
    }

    if (!UUID_REGEX.test(id)) {
      return jsonError("Invalid record ID.", 400);
    }

    const selectedTable = table as TableName;

    if (!ALLOWED_STATUSES[selectedTable].includes(status)) {
      return jsonError("Invalid status for the selected table.", 400);
    }

    // Orders use an atomic database operation for status changes
    // and inventory restoration.
    if (selectedTable === "orders") {
      const { data, error } = await supabaseAdmin.rpc(
        "set_order_status_and_inventory",
        {
          p_order_id: id,
          p_status: status,
        },
      );

      if (error) {
        console.error("Admin order status RPC error:", {
          code: error.code,
          message: error.message,
        });

        const message = error.message.toLowerCase();

        if (
          message.includes("order not found") ||
          message.includes("does not exist")
        ) {
          return jsonError("Order not found.", 404);
        }

        // Invalid transitions and attempts to reopen cancelled orders.
        if (
          message.includes("invalid order status transition") ||
          message.includes("invalid order status") ||
          message.includes("cannot be reopened") ||
          message.includes("cannot reopen") ||
          message.includes("invalid status")
        ) {
          return jsonError("This order status change is not allowed.", 409);
        }

        // Inventory conflicts should not be reported as generic server errors.
        if (
          message.includes("cannot restore inventory") ||
          message.includes("inventory quantity exceeds") ||
          message.includes("order inventory data is invalid")
        ) {
          return jsonError(
            "The order cannot be updated because of an inventory conflict.",
            409,
          );
        }

        return jsonError("Failed to update order status.", 500);
      }

      return NextResponse.json(
        {
          success: true,
          record: data,
        },
        { headers: CACHE_HEADERS },
      );
    }

    // Preserve the existing inquiry and job application update flow.
    const { data, error } = await supabaseAdmin
      .from(selectedTable)
      .update({ status })
      .eq("id", id)
      .select("id, status")
      .single();

    if (error) {
      console.error("Admin status update error:", {
        code: error.code,
        message: error.message,
      });

      if (error.code === "PGRST116") {
        return jsonError("Record not found.", 404);
      }

      return jsonError("Failed to update status.", 500);
    }

    return NextResponse.json(
      {
        success: true,
        record: data,
      },
      { headers: CACHE_HEADERS },
    );
  } catch (error) {
    console.error("Unexpected admin status API error:", error);

    return jsonError("An unexpected server error occurred.", 500);
  }
}

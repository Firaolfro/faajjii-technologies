import { NextRequest, NextResponse } from "next/server";
import { isAdminRequest } from "@/lib/admin-auth";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { parseJsonWithSizeLimit } from "@/lib/request-size-guard";
import {
  VALID_HARDWARE_CATEGORIES,
  VALID_HARDWARE_IMAGE_ICONS,
  slugifyProductName,
  type AdminHardwareProduct,
  type HardwareCategory,
  type HardwareImageIcon,
} from "@/lib/products";

export const runtime = "nodejs";

const NO_STORE_HEADERS = {
  "Cache-Control": "no-store, no-cache, must-revalidate",
};

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const SLUG_REGEX = /^[a-z0-9]+(-[a-z0-9]+)*$/;

function jsonError(message: string, status: number) {
  return NextResponse.json(
    { error: message },
    { status, headers: NO_STORE_HEADERS },
  );
}

interface ProductRow {
  id: string;
  name: string;
  slug: string;
  category: string;
  price: number | string;
  original_price: number | string | null;
  specs: string;
  warranty: string;
  stock_quantity: number;
  image_url: string | null;
  image_icon: string;
  is_active: boolean;
  created_at: string | null;
  updated_at: string | null;
}

function mapAdminProduct(row: ProductRow): AdminHardwareProduct {
  const stockQuantity = Number(row.stock_quantity);
  return {
    id: row.id,
    name: row.name,
    slug: row.slug,
    category: VALID_HARDWARE_CATEGORIES.includes(
      row.category as HardwareCategory,
    )
      ? (row.category as HardwareCategory)
      : "peripherals",
    price: Number(row.price),
    originalPrice:
      row.original_price === null ? null : Number(row.original_price),
    specs: row.specs ?? "",
    warranty: row.warranty ?? "",
    stockQuantity,
    inStock: stockQuantity > 0,
    imageUrl: row.image_url ?? null,
    imageIcon: VALID_HARDWARE_IMAGE_ICONS.includes(
      row.image_icon as HardwareImageIcon,
    )
      ? (row.image_icon as HardwareImageIcon)
      : "package",
    isActive: Boolean(row.is_active),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function validateImageUrl(raw: unknown): {
  valid: boolean;
  value: string | null;
} {
  if (raw === undefined || raw === null || raw === "") {
    return { valid: true, value: null };
  }
  if (typeof raw !== "string") return { valid: false, value: null };
  const trimmed = raw.trim();
  if (trimmed.length === 0) return { valid: true, value: null };
  if (trimmed.length > 2048) return { valid: false, value: null };
  if (
    trimmed.startsWith("/") ||
    trimmed.startsWith("https://") ||
    trimmed.startsWith("http://")
  ) {
    return { valid: true, value: trimmed };
  }
  return { valid: false, value: null };
}

export async function GET(req: NextRequest) {
  try {
    if (!(await isAdminRequest())) {
      return jsonError("Unauthorized.", 403);
    }

    const { searchParams } = new URL(req.url);
    const search = (searchParams.get("search") ?? "").trim().slice(0, 100);
    const category = searchParams.get("category") ?? "all";
    const status = searchParams.get("status") ?? "all";

    let query = supabaseAdmin
      .from("products")
      .select(
        "id, name, slug, category, price, original_price, specs, warranty, stock_quantity, image_url, image_icon, is_active, created_at, updated_at",
      )
      .order("created_at", { ascending: false });

    if (
      category !== "all" &&
      VALID_HARDWARE_CATEGORIES.includes(category as HardwareCategory)
    ) {
      query = query.eq("category", category);
    }

    if (status === "active") {
      query = query.eq("is_active", true);
    } else if (status === "inactive") {
      query = query.eq("is_active", false);
    }

    if (search) {
      const sanitized = search.replace(/[,()":\.\\%_*]/g, " ").trim();
      if (sanitized) {
        query = query.or(
          `name.ilike.%${sanitized}%,slug.ilike.%${sanitized}%,specs.ilike.%${sanitized}%`,
        );
      }
    }

    const { data, error } = await query;

    if (error) {
      console.error("Admin products list error:", {
        code: error.code,
        message: error.message,
      });
      return jsonError("Failed to load products.", 500);
    }

    const products = ((data ?? []) as ProductRow[]).map(mapAdminProduct);

    return NextResponse.json(
      { success: true, products },
      { headers: NO_STORE_HEADERS },
    );
  } catch (error) {
    console.error("Unexpected admin products GET error:", error);
    return jsonError("An unexpected server error occurred.", 500);
  }
}

export async function POST(req: NextRequest) {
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
      parsed.error.headers.set("Cache-Control", NO_STORE_HEADERS["Cache-Control"]);
      return parsed.error;
    }

    const body = parsed.data;
    if (typeof body !== "object" || body === null || Array.isArray(body)) {
      return jsonError("Request body must be a JSON object.", 400);
    }

    const raw = body as Record<string, unknown>;
    const name = typeof raw.name === "string" ? raw.name.trim() : "";
    if (name.length < 2 || name.length > 200) {
      return jsonError("Product name must be between 2 and 200 characters.", 400);
    }

    const slug =
      typeof raw.slug === "string" && raw.slug.trim()
        ? raw.slug.trim().toLowerCase()
        : slugifyProductName(name);
    if (!slug || !SLUG_REGEX.test(slug)) {
      return jsonError(
        "Product slug must contain only lowercase letters, numbers, and hyphens.",
        400,
      );
    }

    if (
      typeof raw.category !== "string" ||
      !VALID_HARDWARE_CATEGORIES.includes(raw.category as HardwareCategory)
    ) {
      return jsonError("Invalid product category.", 400);
    }

    const price = Number(raw.price);
    if (!Number.isFinite(price) || price <= 0) {
      return jsonError("Price must be greater than 0.", 400);
    }

    let originalPrice: number | null = null;
    if (
      raw.originalPrice !== undefined &&
      raw.originalPrice !== null &&
      raw.originalPrice !== ""
    ) {
      const parsedOriginal = Number(raw.originalPrice);
      if (!Number.isFinite(parsedOriginal) || parsedOriginal < price) {
        return jsonError(
          "Original price must be greater than or equal to price.",
          400,
        );
      }
      originalPrice = parsedOriginal;
    }

    const stockQuantity = Number(raw.stockQuantity);
    if (!Number.isSafeInteger(stockQuantity) || stockQuantity < 0) {
      return jsonError("Stock quantity must be a non-negative integer.", 400);
    }

    const specs = typeof raw.specs === "string" ? raw.specs.trim() : "";
    if (specs.length > 2000) {
      return jsonError("Specs cannot exceed 2000 characters.", 400);
    }

    const warranty =
      typeof raw.warranty === "string" ? raw.warranty.trim() : "";
    if (warranty.length > 300) {
      return jsonError("Warranty cannot exceed 300 characters.", 400);
    }

    const imageCheck = validateImageUrl(raw.imageUrl);
    if (!imageCheck.valid) {
      return jsonError("Invalid image URL.", 400);
    }

    const imageIcon =
      typeof raw.imageIcon === "string" &&
      VALID_HARDWARE_IMAGE_ICONS.includes(raw.imageIcon as HardwareImageIcon)
        ? raw.imageIcon
        : "package";

    const isActive =
      typeof raw.isActive === "boolean" ? raw.isActive : true;

    const { data, error } = await supabaseAdmin
      .from("products")
      .insert({
        name,
        slug,
        category: raw.category,
        price,
        original_price: originalPrice,
        specs,
        warranty,
        stock_quantity: stockQuantity,
        image_url: imageCheck.value,
        image_icon: imageIcon,
        is_active: isActive,
      })
      .select(
        "id, name, slug, category, price, original_price, specs, warranty, stock_quantity, image_url, image_icon, is_active, created_at, updated_at",
      )
      .single();

    if (error) {
      console.error("Admin product insert error:", {
        code: error.code,
        message: error.message,
      });
      if (error.code === "23505") {
        return jsonError("A product with this slug already exists.", 409);
      }
      return jsonError("Failed to create product.", 500);
    }

    return NextResponse.json(
      { success: true, product: mapAdminProduct(data as ProductRow) },
      { status: 201, headers: NO_STORE_HEADERS },
    );
  } catch (error) {
    console.error("Unexpected admin products POST error:", error);
    return jsonError("An unexpected server error occurred.", 500);
  }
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
      parsed.error.headers.set("Cache-Control", NO_STORE_HEADERS["Cache-Control"]);
      return parsed.error;
    }

    const body = parsed.data;
    if (typeof body !== "object" || body === null || Array.isArray(body)) {
      return jsonError("Request body must be a JSON object.", 400);
    }

    const raw = body as Record<string, unknown>;
    if (typeof raw.id !== "string" || !UUID_REGEX.test(raw.id)) {
      return jsonError("Invalid product ID.", 400);
    }

    const updates: Record<string, unknown> = {};

    if ("name" in raw) {
      const name = typeof raw.name === "string" ? raw.name.trim() : "";
      if (name.length < 2 || name.length > 200) {
        return jsonError(
          "Product name must be between 2 and 200 characters.",
          400,
        );
      }
      updates.name = name;
    }

    if ("slug" in raw) {
      const slug =
        typeof raw.slug === "string" ? raw.slug.trim().toLowerCase() : "";
      if (!slug || !SLUG_REGEX.test(slug)) {
        return jsonError(
          "Product slug must contain only lowercase letters, numbers, and hyphens.",
          400,
        );
      }
      updates.slug = slug;
    }

    if ("category" in raw) {
      if (
        typeof raw.category !== "string" ||
        !VALID_HARDWARE_CATEGORIES.includes(raw.category as HardwareCategory)
      ) {
        return jsonError("Invalid product category.", 400);
      }
      updates.category = raw.category;
    }

    if ("price" in raw) {
      const price = Number(raw.price);
      if (!Number.isFinite(price) || price <= 0) {
        return jsonError("Price must be greater than 0.", 400);
      }
      updates.price = price;
    }

    if ("originalPrice" in raw) {
      if (raw.originalPrice === null || raw.originalPrice === "") {
        updates.original_price = null;
      } else {
        const parsedOriginal = Number(raw.originalPrice);
        if (!Number.isFinite(parsedOriginal) || parsedOriginal <= 0) {
          return jsonError("Invalid original price.", 400);
        }
        updates.original_price = parsedOriginal;
      }
    }

    if ("stockQuantity" in raw) {
      const stockQuantity = Number(raw.stockQuantity);
      if (!Number.isSafeInteger(stockQuantity) || stockQuantity < 0) {
        return jsonError("Stock quantity must be a non-negative integer.", 400);
      }
      updates.stock_quantity = stockQuantity;
    }

    if ("specs" in raw) {
      const specs = typeof raw.specs === "string" ? raw.specs.trim() : "";
      if (specs.length > 2000) {
        return jsonError("Specs cannot exceed 2000 characters.", 400);
      }
      updates.specs = specs;
    }

    if ("warranty" in raw) {
      const warranty =
        typeof raw.warranty === "string" ? raw.warranty.trim() : "";
      if (warranty.length > 300) {
        return jsonError("Warranty cannot exceed 300 characters.", 400);
      }
      updates.warranty = warranty;
    }

    if ("imageUrl" in raw) {
      const imageCheck = validateImageUrl(raw.imageUrl);
      if (!imageCheck.valid) {
        return jsonError("Invalid image URL.", 400);
      }
      updates.image_url = imageCheck.value;
    }

    if ("imageIcon" in raw) {
      if (
        typeof raw.imageIcon !== "string" ||
        !VALID_HARDWARE_IMAGE_ICONS.includes(
          raw.imageIcon as HardwareImageIcon,
        )
      ) {
        return jsonError("Invalid image icon.", 400);
      }
      updates.image_icon = raw.imageIcon;
    }

    if ("isActive" in raw) {
      if (typeof raw.isActive !== "boolean") {
        return jsonError("Invalid active status.", 400);
      }
      updates.is_active = raw.isActive;
    }

    if (Object.keys(updates).length === 0) {
      return jsonError("No valid product fields provided to update.", 400);
    }

    // Validate original_price >= price when either is updated.
    if ("price" in updates || "original_price" in updates) {
      const { data: existing, error: existingError } = await supabaseAdmin
        .from("products")
        .select("price, original_price")
        .eq("id", raw.id)
        .single();

      if (existingError || !existing) {
        return jsonError("Product not found.", 404);
      }

      const effectivePrice =
        "price" in updates ? Number(updates.price) : Number(existing.price);
      const effectiveOriginal =
        "original_price" in updates
          ? (updates.original_price as number | null)
          : existing.original_price === null
            ? null
            : Number(existing.original_price);

      if (effectiveOriginal !== null && effectiveOriginal < effectivePrice) {
        return jsonError(
          "Original price must be greater than or equal to price.",
          400,
        );
      }
    }

    const { data, error } = await supabaseAdmin
      .from("products")
      .update(updates)
      .eq("id", raw.id)
      .select(
        "id, name, slug, category, price, original_price, specs, warranty, stock_quantity, image_url, image_icon, is_active, created_at, updated_at",
      )
      .single();

    if (error) {
      console.error("Admin product update error:", {
        code: error.code,
        message: error.message,
      });
      if (error.code === "PGRST116") {
        return jsonError("Product not found.", 404);
      }
      if (error.code === "23505") {
        return jsonError("A product with this slug already exists.", 409);
      }
      return jsonError("Failed to update product.", 500);
    }

    return NextResponse.json(
      { success: true, product: mapAdminProduct(data as ProductRow) },
      { headers: NO_STORE_HEADERS },
    );
  } catch (error) {
    console.error("Unexpected admin products PATCH error:", error);
    return jsonError("An unexpected server error occurred.", 500);
  }
}

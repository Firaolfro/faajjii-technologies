
import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-admin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const CACHE_HEADERS = {
  "Cache-Control": "no-store",
};

const VALID_CATEGORIES = [
  "laptops",
  "peripherals",
  "networking",
  "printers",
] as const;

const VALID_IMAGE_ICONS = [
  "laptop",
  "printer",
  "wifi",
  "headphones",
  "package",
] as const;

function jsonError(message: string, status: number) {
  return NextResponse.json(
    { error: message },
    { status, headers: CACHE_HEADERS },
  );
}

export async function GET() {
  try {
    // Only active products are exposed in the public catalog.
    const { data, error } = await supabaseAdmin
      .from("products")
      .select(
        "id, name, slug, category, price, original_price, specs, warranty, stock_quantity, image_url, image_icon",
      )
      .eq("is_active", true)
      .order("created_at", { ascending: false });

    if (error) {
      console.error("Product catalog query error:", {
        code: error.code,
        message: error.message,
      });

      return jsonError(
        "Unable to load products. Please try again.",
        500,
      );
    }

    const products = (data ?? []).map((product) => {
      const price = Number(product.price);
      const originalPrice =
        product.original_price === null
          ? null
          : Number(product.original_price);

      const stockQuantity = Number(product.stock_quantity);

      if (
        !Number.isFinite(price) ||
        price < 0 ||
        !Number.isSafeInteger(stockQuantity) ||
        stockQuantity < 0 ||
        !VALID_CATEGORIES.includes(
          product.category as (typeof VALID_CATEGORIES)[number],
        )
      ) {
        throw new Error(`Invalid product data: ${product.id}`);
      }

      if (
        originalPrice !== null &&
        (!Number.isFinite(originalPrice) || originalPrice < 0)
      ) {
        throw new Error(`Invalid original price: ${product.id}`);
      }

      const imageIcon = VALID_IMAGE_ICONS.includes(
        product.image_icon as (typeof VALID_IMAGE_ICONS)[number],
      )
        ? product.image_icon
        : "package";

      return {
        id: product.id,
        name: product.name,
        slug: product.slug,
        category: product.category,
        price,
        originalPrice,
        specs: product.specs,
        warranty: product.warranty,
        stockQuantity,
        inStock: stockQuantity > 0,
        imageUrl: product.image_url,
        imageIcon,
      };
    });

    return NextResponse.json(
      {
        success: true,
        products,
      },
      { headers: CACHE_HEADERS },
    );
  } catch (error) {
    console.error("Unexpected product catalog error:", error);

    return jsonError(
      "Unable to load products. Please try again.",
      500,
    );
  }
}

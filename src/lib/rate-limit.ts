import "server-only";

import { NextRequest, NextResponse } from "next/server";
import { Redis } from "@upstash/redis";
import { Ratelimit } from "@upstash/ratelimit";

type RateLimitEndpoint =
  | "orders"
  | "inquiries"
  | "jobApplications"
  | "adminLogin";

let limiters: Record<RateLimitEndpoint, Ratelimit> | null = null;

function getLimiters(): Record<RateLimitEndpoint, Ratelimit> {
  if (limiters) return limiters;

  const redis = Redis.fromEnv();

  limiters = {
    orders: new Ratelimit({
      redis,
      limiter: Ratelimit.slidingWindow(10, "10 m"),
      prefix: "faajjii:rate-limit:orders",
    }),
    inquiries: new Ratelimit({
      redis,
      limiter: Ratelimit.slidingWindow(10, "10 m"),
      prefix: "faajjii:rate-limit:inquiries",
    }),
    jobApplications: new Ratelimit({
      redis,
      limiter: Ratelimit.slidingWindow(10, "10 m"),
      prefix: "faajjii:rate-limit:job-applications",
    }),
    adminLogin: new Ratelimit({
      redis,
      limiter: Ratelimit.slidingWindow(5, "15 m"),
      prefix: "faajjii:rate-limit:admin-login",
    }),
  };

  return limiters;
}

export async function enforceRateLimit(
  req: NextRequest,
  endpoint: RateLimitEndpoint,
): Promise<NextResponse | null> {
  const clientIp =
    req.headers.get("x-real-ip")?.trim() ||
    req.headers.get("x-forwarded-for")?.split(",").at(-1)?.trim();

  if (!clientIp) {
    return NextResponse.json(
      { error: "Unable to identify your connection. Please try again." },
      { status: 503 },
    );
  }

  try {
    const result = await getLimiters()[endpoint].limit(clientIp);

    if (!result.success) {
      const retryAfter = Math.max(
        1,
        Math.ceil((result.reset - Date.now()) / 1000),
      );

      return NextResponse.json(
        { error: "Too many requests. Please try again later." },
        {
          status: 429,
          headers: {
            "Retry-After": String(retryAfter),
            "X-RateLimit-Limit": String(result.limit),
            "X-RateLimit-Remaining": String(result.remaining),
            "Cache-Control": "no-store",
          },
        },
      );
    }

    return null;
  } catch (error) {
    console.error("Rate limiting service error:", error);

    // Preserve existing public submission behavior.
    // Admin login will handle Redis failures separately.
    if (endpoint === "adminLogin") {
      return NextResponse.json(
        { error: "Administrator login is temporarily unavailable." },
        { status: 503, headers: { "Cache-Control": "no-store" } },
      );
    }

    return null;
  }
}

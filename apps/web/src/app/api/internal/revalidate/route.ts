import crypto from "node:crypto";
import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { buildSecurityHeaders } from "@/lib/security";
import { buildNoStoreCacheControl } from "@/lib/seo";
import { invalidateCalendarSnapshotCache } from "@/server/calendar";
import { logEvent } from "@/server/observability";

export const dynamic = "force-dynamic";

function buildInternalSecurityHeaders(): Record<string, string> {
  return {
    ...buildSecurityHeaders({ includeCsp: false }),
    "Cache-Control": buildNoStoreCacheControl(),
    "X-Robots-Tag": "noindex, nofollow",
  };
}

function resolveConfiguredRevalidateToken(): string | null {
  const raw = process.env.INTERNAL_REVALIDATE_TOKEN?.trim();
  if (!raw || raw.length < 16) {
    return null;
  }
  if (process.env.APP_ENV !== "local" && raw.startsWith("CHANGE_ME")) {
    return null;
  }
  return raw;
}

function extractProvidedToken(request: Request): string | null {
  const authHeader = request.headers.get("authorization");
  if (authHeader) {
    const bearerMatch = /^Bearer\s+(.+)$/i.exec(authHeader.trim());
    if (bearerMatch && bearerMatch[1]) {
      const token = bearerMatch[1].trim();
      if (token.length > 0) {
        return token;
      }
    }
  }

  const headerToken = request.headers.get("x-revalidate-token")?.trim();
  if (headerToken && headerToken.length > 0) {
    return headerToken;
  }

  return null;
}

function verifyTokenConstantTime(provided: string, expected: string): boolean {
  const providedDigest = crypto.createHash("sha256").update(provided, "utf8").digest();
  const expectedDigest = crypto.createHash("sha256").update(expected, "utf8").digest();
  return crypto.timingSafeEqual(providedDigest, expectedDigest);
}

export async function POST(request: Request): Promise<NextResponse> {
  const headers = buildInternalSecurityHeaders();
  const configuredToken = resolveConfiguredRevalidateToken();
  if (!configuredToken) {
    logEvent({
      level: "warn",
      event: "internal.revalidate.not_configured",
      route: "/api/internal/revalidate",
      method: "POST",
      status: 503,
      errorCode: "REVALIDATE_NOT_CONFIGURED",
    });

    return NextResponse.json(
      {
        ok: false,
        error: {
          code: "REVALIDATE_NOT_CONFIGURED",
          message: "INTERNAL_REVALIDATE_TOKEN chưa được cấu hình hợp lệ trên máy chủ.",
        },
      },
      {
        status: 503,
        headers,
      },
    );
  }

  const providedToken = extractProvidedToken(request);
  if (!providedToken || !verifyTokenConstantTime(providedToken, configuredToken)) {
    logEvent({
      level: "warn",
      event: "internal.revalidate.unauthorized",
      route: "/api/internal/revalidate",
      method: "POST",
      status: 401,
      errorCode: "UNAUTHORIZED",
    });

    return NextResponse.json(
      {
        ok: false,
        error: {
          code: "UNAUTHORIZED",
          message: "Token xác thực nội bộ thiếu hoặc không hợp lệ.",
        },
      },
      {
        status: 401,
        headers,
      },
    );
  }

  invalidateCalendarSnapshotCache();
  revalidatePath("/", "layout");

  logEvent({
    level: "info",
    event: "internal.revalidate.succeeded",
    route: "/api/internal/revalidate",
    method: "POST",
    status: 200,
  });

  return NextResponse.json(
    {
      ok: true,
      invalidatedAt: new Date().toISOString(),
    },
    {
      status: 200,
      headers,
    },
  );
}

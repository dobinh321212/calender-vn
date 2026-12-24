import { NextResponse } from "next/server";
import type { CalendarErrorCode } from "@lich-viet/calendar-engine";
import { buildSecurityHeaders, validateRequestUrlSafety } from "@/lib/security";
import { logEvent } from "@/server/observability";
import { checkApiRateLimit } from "@/server/security";
import type { ServiceContextMeta } from "@/server/calendar";

export type RouteApiErrorCode =
  CalendarErrorCode | "INVALID_QUERY_PARAM" | "RATE_LIMITED" | "INTERNAL_ERROR";

export function createApiRequestId(): string {
  try {
    return `req-${crypto.randomUUID()}`;
  } catch {
    return `req-${Date.now().toString(36)}`;
  }
}

export function buildApiErrorHeaders(
  requestId: string,
  extraHeaders: Readonly<Record<string, string>> = {},
): Record<string, string> {
  return {
    ...buildSecurityHeaders({ includeCsp: false }),
    "Cache-Control": "no-store, must-revalidate",
    "X-Robots-Tag": "noindex, nofollow",
    "X-Request-Id": requestId,
    ...extraHeaders,
  };
}

export function buildApiSuccessHeaders(
  requestId: string,
  cacheControl = "no-store",
): Record<string, string> {
  return {
    ...buildSecurityHeaders({ includeCsp: false }),
    "Cache-Control": cacheControl,
    "X-Robots-Tag": "noindex, nofollow",
    "X-Request-Id": requestId,
  };
}

export function buildApiErrorResponse(
  status: number,
  requestId: string,
  code: RouteApiErrorCode,
  message: string,
  fields?: Readonly<Record<string, string>>,
  extraHeaders?: Readonly<Record<string, string>>,
): NextResponse {
  const errorPayload: {
    code: RouteApiErrorCode;
    message: string;
    fields?: Readonly<Record<string, string>>;
  } = {
    code,
    message,
  };

  if (fields && Object.keys(fields).length > 0) {
    errorPayload.fields = fields;
  }

  return NextResponse.json(
    {
      error: errorPayload,
      meta: { requestId },
    },
    {
      status,
      headers: buildApiErrorHeaders(requestId, extraHeaders),
    },
  );
}

export function buildApiSuccessResponse<T>(
  data: T,
  serviceMeta: ServiceContextMeta,
  requestId: string,
  cacheControl = "no-store",
): NextResponse {
  return NextResponse.json(
    {
      data,
      meta: {
        rulesVersion: serviceMeta.rulesVersion,
        engineVersion: serviceMeta.engineVersion,
        timezone: serviceMeta.timezone,
        supportedRange: serviceMeta.supportedRange,
        verifiedRange: serviceMeta.verifiedRange,
        requestId,
      },
    },
    {
      status: 200,
      headers: buildApiSuccessHeaders(requestId, cacheControl),
    },
  );
}

function extractPathAndSearchForGuard(request: Request): string {
  try {
    const parsed = new URL(request.url);
    return `${parsed.pathname}${parsed.search}`;
  } catch {
    return request.url;
  }
}

function findDuplicateQueryKey(request: Request): string | null {
  try {
    const parsed = new URL(request.url);
    const seen = new Set<string>();
    for (const key of parsed.searchParams.keys()) {
      if (seen.has(key)) {
        return key;
      }
      seen.add(key);
    }
    return null;
  } catch {
    return null;
  }
}

/**
 * Enforces URL length/character abuse validation, rejects repeated query params (`SEC-01`),
 * and enforces per-client sliding-window rate limiting (`429 RATE_LIMITED` + `Retry-After`)
 * across `/api/v1/calendar/*`.
 */
export function guardCalendarApiRequest(
  request: Request | undefined,
  routePath: string,
  requestId: string,
): NextResponse | null {
  if (!request) {
    return null;
  }

  const rawPathAndQuery = extractPathAndSearchForGuard(request);
  const urlSafety = validateRequestUrlSafety(rawPathAndQuery);
  if (!urlSafety.ok) {
    logEvent({
      level: "warn",
      event: "api.request.rejected_abuse",
      requestId,
      route: routePath,
      method: request.method,
      status: 422,
      errorCode: "INVALID_QUERY_PARAM",
      meta: { reason: urlSafety.reason },
    });

    return buildApiErrorResponse(
      422,
      requestId,
      "INVALID_QUERY_PARAM",
      "Đường dẫn hoặc tham số truy vấn vượt quá giới hạn cho phép hoặc chứa ký tự không hợp lệ.",
    );
  }

  const duplicateKey = findDuplicateQueryKey(request);
  if (duplicateKey !== null) {
    const message = "Tham số truy vấn không được phép lặp lại.";
    return buildApiErrorResponse(422, requestId, "INVALID_QUERY_PARAM", message, {
      [duplicateKey]: message,
    });
  }

  const decision = checkApiRateLimit(request, "api-calendar");
  if (!decision.allowed) {
    logEvent({
      level: "warn",
      event: "api.rate_limit.exceeded",
      requestId,
      route: routePath,
      method: request.method,
      status: 429,
      errorCode: "RATE_LIMITED",
      meta: { retryAfterSeconds: decision.retryAfterSeconds },
    });

    return buildApiErrorResponse(
      429,
      requestId,
      "RATE_LIMITED",
      "Bạn đã gửi quá nhiều yêu cầu. Vui lòng thử lại sau ít phút.",
      undefined,
      {
        "Retry-After": String(decision.retryAfterSeconds),
        "Cache-Control": "no-store",
      },
    );
  }

  return null;
}

export function logAndBuildInternalErrorResponse(
  routePath: string,
  requestId: string,
  fallbackMessage: string,
  error: unknown,
): NextResponse {
  logEvent({
    level: "error",
    event: "api.request.unhandled_error",
    requestId,
    route: routePath,
    status: 500,
    errorCode: "INTERNAL_ERROR",
    meta: { error },
  });

  return buildApiErrorResponse(500, requestId, "INTERNAL_ERROR", fallbackMessage);
}

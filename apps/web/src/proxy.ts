import { NextResponse, type NextRequest } from "next/server";
import { parseIsoDayRouteParam, parseMonthRouteParams, parseYearRouteParam } from "@/lib/date";
import {
  applySecurityHeaders,
  buildSecurityHeaders,
  validateRequestUrlSafety,
} from "@/lib/security";
import { resolveAllowIndexing } from "@/lib/seo";
import { getCalendarMeta } from "@/server/calendar";

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon\\.ico|icon\\.svg|api/|healthz|robots\\.txt|sitemap.*\\.xml).*)",
  ],
};

function createProxyRequestId(): string {
  try {
    return `req-${crypto.randomUUID()}`;
  } catch {
    return `req-${Date.now().toString(36)}`;
  }
}

function isCalendarDataRoute(pathname: string): boolean {
  return (
    pathname === "/" ||
    pathname === "/doi-ngay-am-duong" ||
    pathname === "/gioi-thieu" ||
    pathname === "/lich-ngay" ||
    pathname.startsWith("/lich-ngay/") ||
    pathname === "/lich-thang" ||
    pathname.startsWith("/lich-thang/") ||
    pathname === "/lich-nam" ||
    pathname.startsWith("/lich-nam/") ||
    pathname === "/ngay-le" ||
    pathname.startsWith("/ngay-le/")
  );
}

function rewriteStatus503(request: NextRequest, requestId: string): NextResponse {
  const targetUrl = request.nextUrl.clone();
  targetUrl.pathname = "/trang-thai/unavailable";
  targetUrl.search = "";

  const configuredHost = process.env.HOSTNAME?.trim();
  if (configuredHost && configuredHost !== "0.0.0.0" && configuredHost !== "::") {
    targetUrl.hostname = configuredHost;
  }

  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-request-id", requestId);

  return NextResponse.rewrite(targetUrl, {
    request: { headers: requestHeaders },
    status: 503,
    headers: {
      ...buildSecurityHeaders(),
      "X-Robots-Tag": "noindex, nofollow",
      "Cache-Control": "no-store, must-revalidate",
      "X-Request-Id": requestId,
    },
  });
}

async function nextWithRobotsPolicy(request: NextRequest): Promise<NextResponse> {
  if (isCalendarDataRoute(request.nextUrl.pathname)) {
    const metaRes = await getCalendarMeta().catch(() => null);
    if (!metaRes || !metaRes.ok) {
      return rewriteStatus503(request, createProxyRequestId());
    }
  }

  const response = NextResponse.next();
  applySecurityHeaders(response.headers);

  if (!resolveAllowIndexing()) {
    response.headers.set("X-Robots-Tag", "noindex, nofollow");
    return response;
  }

  const { searchParams } = request.nextUrl;
  if (
    searchParams.has("day") ||
    searchParams.has("category") ||
    searchParams.has("includeMonthly")
  ) {
    response.headers.set("X-Robots-Tag", "noindex, follow");
  }

  return response;
}

function rewriteStatus404(
  request: NextRequest,
  basePath: "/lich-ngay" | "/lich-thang" | "/lich-nam" | "/ngay-le",
  kind: "out-of-range" | "invalid-date",
): NextResponse {
  const targetUrl = request.nextUrl.clone();
  targetUrl.pathname = `${basePath}/trang-thai/${kind}`;
  targetUrl.search = "";

  const configuredHost = process.env.HOSTNAME?.trim();
  if (configuredHost && configuredHost !== "0.0.0.0" && configuredHost !== "::") {
    targetUrl.hostname = configuredHost;
  }

  return NextResponse.rewrite(targetUrl, {
    status: 404,
    headers: {
      ...buildSecurityHeaders(),
      "X-Robots-Tag": "noindex, nofollow",
      "Cache-Control": "no-store, must-revalidate",
    },
  });
}

function resolveFallbackBasePath(
  pathname: string,
): "/lich-ngay" | "/lich-thang" | "/lich-nam" | "/ngay-le" {
  if (pathname.startsWith("/lich-thang")) {
    return "/lich-thang";
  }
  if (pathname.startsWith("/lich-nam")) {
    return "/lich-nam";
  }
  if (pathname.startsWith("/ngay-le")) {
    return "/ngay-le";
  }
  return "/lich-ngay";
}

function safeDecodeSegment(raw: string): string | null {
  try {
    return decodeURIComponent(raw);
  } catch {
    return null;
  }
}

/**
 * Intercepts public Web routes before RSC streaming:
 * 1. Attaches multi-layer `X-Robots-Tag` headers (`noindex, nofollow` when non-production
 *    or `ALLOW_INDEXING !== "true"`, and `noindex, follow` for `?day=`/`?category=`/`?includeMonthly=`
 *    in production) (`S12` §6.3).
 * 2. Rewrites malformed, impossible Gregorian, and out-of-range `/lich-ngay/*`,
 *    `/lich-thang/*`, `/lich-nam/*`, and `/ngay-le/*` routes to `SCR-07` with HTTP `404`
 *    alongside full SSR `<body>` HTML (`TC-017`, `D-S12-01`).
 * 3. Rewrites calendar-data routes to `SCR-07` (`/trang-thai/unavailable`) with HTTP `503`,
 *    `noindex, nofollow`, and `no-store` when `RuleRepository` / DB is unavailable and no LKG is active (`TC-020`).
 */
export async function proxy(request: NextRequest): Promise<NextResponse> {
  const { pathname, search } = request.nextUrl;

  if (
    pathname.startsWith("/api/") ||
    pathname === "/healthz" ||
    pathname === "/robots.txt" ||
    /^\/sitemap.*\.xml$/.test(pathname) ||
    pathname.startsWith("/_next/")
  ) {
    return NextResponse.next();
  }

  if (pathname === "/trang-thai" || pathname.startsWith("/trang-thai/")) {
    return rewriteStatus404(request, "/lich-ngay", "invalid-date");
  }

  const urlSafety = validateRequestUrlSafety(`${pathname}${search}`);
  if (!urlSafety.ok) {
    return rewriteStatus404(request, resolveFallbackBasePath(pathname), "invalid-date");
  }

  if (pathname.length > 1 && pathname.endsWith("/")) {
    return nextWithRobotsPolicy(request);
  }

  if (
    pathname === "/lich-ngay" ||
    pathname === "/lich-thang" ||
    pathname === "/lich-nam" ||
    pathname === "/ngay-le"
  ) {
    return nextWithRobotsPolicy(request);
  }

  if (pathname.startsWith("/lich-ngay/")) {
    if (pathname.startsWith("/lich-ngay/trang-thai")) {
      return rewriteStatus404(request, "/lich-ngay", "invalid-date");
    }

    const match = /^\/lich-ngay\/([^/]+)$/.exec(pathname);
    if (!match || !match[1]) {
      return rewriteStatus404(request, "/lich-ngay", "invalid-date");
    }

    const segment = safeDecodeSegment(match[1]);
    if (segment === null) {
      return rewriteStatus404(request, "/lich-ngay", "invalid-date");
    }

    const parsed = parseIsoDayRouteParam(segment);
    if (parsed.ok) {
      return nextWithRobotsPolicy(request);
    }

    const kind = parsed.reason === "out-of-range" ? "out-of-range" : "invalid-date";
    return rewriteStatus404(request, "/lich-ngay", kind);
  }

  if (pathname.startsWith("/lich-thang/")) {
    if (pathname.startsWith("/lich-thang/trang-thai")) {
      return rewriteStatus404(request, "/lich-thang", "invalid-date");
    }

    const yearOnlyMatch = /^\/lich-thang\/([^/]+)$/.exec(pathname);
    if (yearOnlyMatch && yearOnlyMatch[1]) {
      const yearSegment = safeDecodeSegment(yearOnlyMatch[1]);
      if (yearSegment === null) {
        return rewriteStatus404(request, "/lich-thang", "invalid-date");
      }

      const parsedYear = parseYearRouteParam(yearSegment);
      if (parsedYear.ok) {
        return nextWithRobotsPolicy(request);
      }

      const kind = parsedYear.reason === "out-of-range" ? "out-of-range" : "invalid-date";
      return rewriteStatus404(request, "/lich-thang", kind);
    }

    const monthMatch = /^\/lich-thang\/([^/]+)\/([^/]+)$/.exec(pathname);
    if (!monthMatch || !monthMatch[1] || !monthMatch[2]) {
      return rewriteStatus404(request, "/lich-thang", "invalid-date");
    }

    const yearSegment = safeDecodeSegment(monthMatch[1]);
    const monthSegment = safeDecodeSegment(monthMatch[2]);
    if (yearSegment === null || monthSegment === null) {
      return rewriteStatus404(request, "/lich-thang", "invalid-date");
    }

    const parsedMonth = parseMonthRouteParams(yearSegment, monthSegment);
    if (parsedMonth.ok) {
      return nextWithRobotsPolicy(request);
    }

    const kind = parsedMonth.reason === "out-of-range" ? "out-of-range" : "invalid-date";
    return rewriteStatus404(request, "/lich-thang", kind);
  }

  if (pathname.startsWith("/lich-nam/")) {
    if (pathname.startsWith("/lich-nam/trang-thai")) {
      return rewriteStatus404(request, "/lich-nam", "invalid-date");
    }

    const yearMatch = /^\/lich-nam\/([^/]+)$/.exec(pathname);
    if (!yearMatch || !yearMatch[1]) {
      return rewriteStatus404(request, "/lich-nam", "invalid-date");
    }

    const yearSegment = safeDecodeSegment(yearMatch[1]);
    if (yearSegment === null) {
      return rewriteStatus404(request, "/lich-nam", "invalid-date");
    }

    const parsedYear = parseYearRouteParam(yearSegment);
    if (parsedYear.ok) {
      return nextWithRobotsPolicy(request);
    }

    const kind = parsedYear.reason === "out-of-range" ? "out-of-range" : "invalid-date";
    return rewriteStatus404(request, "/lich-nam", kind);
  }

  if (pathname.startsWith("/ngay-le/")) {
    if (pathname.startsWith("/ngay-le/trang-thai")) {
      return rewriteStatus404(request, "/ngay-le", "invalid-date");
    }

    const yearMatch = /^\/ngay-le\/([^/]+)$/.exec(pathname);
    if (!yearMatch || !yearMatch[1]) {
      return rewriteStatus404(request, "/ngay-le", "invalid-date");
    }

    const yearSegment = safeDecodeSegment(yearMatch[1]);
    if (yearSegment === null) {
      return rewriteStatus404(request, "/ngay-le", "invalid-date");
    }

    const parsedYear = parseYearRouteParam(yearSegment);
    if (parsedYear.ok) {
      return nextWithRobotsPolicy(request);
    }

    const kind = parsedYear.reason === "out-of-range" ? "out-of-range" : "invalid-date";
    return rewriteStatus404(request, "/ngay-le", kind);
  }

  return nextWithRobotsPolicy(request);
}

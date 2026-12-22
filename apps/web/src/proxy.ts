import { NextResponse, type NextRequest } from "next/server";
import { parseIsoDayRouteParam, parseMonthRouteParams, parseYearRouteParam } from "@/lib/date";

export const config = {
  matcher: ["/lich-ngay/:path*", "/lich-thang/:path*", "/lich-nam/:path*"],
};

function rewriteStatus404(
  request: NextRequest,
  basePath: "/lich-ngay" | "/lich-thang" | "/lich-nam",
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
      "X-Robots-Tag": "noindex, nofollow",
      "Cache-Control": "no-store, must-revalidate",
    },
  });
}

function safeDecodeSegment(raw: string): string | null {
  try {
    return decodeURIComponent(raw);
  } catch {
    return null;
  }
}

/**
 * Intercepts `/lich-ngay/*` and `/lich-thang/*` requests before RSC streaming so
 * malformed, impossible Gregorian, and out-of-range dates/months return a real
 * HTTP `404` alongside full SSR `<body>` HTML for `SCR-07` (`TC-017`, `D-S12-01`),
 * instead of Next.js 16's empty `__next_error__` shell on runtime `notFound()`.
 */
export function proxy(request: NextRequest): NextResponse {
  const { pathname } = request.nextUrl;

  if (pathname.length > 1 && pathname.endsWith("/")) {
    return NextResponse.next();
  }

  if (pathname === "/lich-ngay" || pathname === "/lich-thang" || pathname === "/lich-nam") {
    return NextResponse.next();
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
      return NextResponse.next();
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
        return NextResponse.next();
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
      return NextResponse.next();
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
      return NextResponse.next();
    }

    const kind = parsedYear.reason === "out-of-range" ? "out-of-range" : "invalid-date";
    return rewriteStatus404(request, "/lich-nam", kind);
  }

  return NextResponse.next();
}

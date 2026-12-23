import { NextResponse } from "next/server";
import { buildSecurityHeaders, resolveSafeAppEnv } from "@/lib/security";
import { getCalendarHealthStatus } from "@/server/calendar";
import { logThrottledEvent } from "@/server/observability";

export const dynamic = "force-dynamic";

export async function GET(): Promise<NextResponse> {
  const appEnv = resolveSafeAppEnv();
  const health = await getCalendarHealthStatus();
  const httpStatus = health.status === "unavailable" ? 503 : 200;

  if (health.status === "degraded") {
    logThrottledEvent("healthz:degraded", {
      level: "warn",
      event: "healthz.degraded",
      route: "/healthz",
      status: 200,
      errorCode: "DATA_UNAVAILABLE",
      meta: {
        repositoryMode: health.repositoryMode,
        reason: health.reason ?? "lkg-active",
      },
    });
  } else if (health.status === "unavailable") {
    logThrottledEvent("healthz:unavailable", {
      level: "error",
      event: "healthz.unavailable",
      route: "/healthz",
      status: 503,
      errorCode: "DATA_UNAVAILABLE",
      meta: {
        repositoryMode: health.repositoryMode,
      },
    });
  }

  const headers: Record<string, string> = {
    ...buildSecurityHeaders({ includeCsp: false }),
    "Cache-Control": "no-store",
    "X-Robots-Tag": "noindex, nofollow",
  };

  if (health.status === "degraded") {
    headers["X-Health-Status"] = "degraded";
  }

  const body: Record<string, unknown> = {
    status: health.status,
    service: "lich-viet-web",
    appEnv,
    checks: health.checks,
    repositoryMode: health.repositoryMode,
    timestampUtc: health.timestampUtc,
  };

  if (health.rulesVersion !== undefined) {
    body.rulesVersion = health.rulesVersion;
  }

  if (health.status === "degraded") {
    body.reason = health.reason ?? "lkg-active";
  }

  return NextResponse.json(body, {
    status: httpStatus,
    headers,
  });
}

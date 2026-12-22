"use client";

import { useParams, usePathname } from "next/navigation";
import type { ShellMetaDto } from "@/components/layout";
import type { SolarDateDto, SolarRangeDto } from "@/lib/calendar";
import { DEFAULT_SOLAR_YEAR_BOUNDS, parseMonthRouteParams } from "@/lib/date";
import { MonthRouteErrorView } from "./MonthRouteErrorView";

export interface MonthNotFoundBoundaryProps {
  readonly vnToday: SolarDateDto;
  readonly supportedRange?: SolarRangeDto;
  readonly meta?: ShellMetaDto;
}

function extractMonthSegments(
  rawYear: string | string[] | undefined,
  rawMonth: string | string[] | undefined,
  pathname: string | null,
): { readonly year: string; readonly month: string } | null {
  if (
    typeof rawYear === "string" &&
    rawYear.length > 0 &&
    typeof rawMonth === "string" &&
    rawMonth.length > 0
  ) {
    return { year: rawYear, month: rawMonth };
  }

  if (typeof pathname === "string") {
    const match = /^\/lich-thang\/([^/]+)\/([^/]+)\/?$/.exec(pathname);
    if (match && match[1] && match[2]) {
      try {
        return {
          year: decodeURIComponent(match[1]),
          month: decodeURIComponent(match[2]),
        };
      } catch {
        return null;
      }
    }
  }

  return null;
}

/**
 * Client boundary inside `app/lich-thang/[year]/[month]/not-found.tsx` that
 * distinguishes `out-of-range` vs `invalid-date` UI while preserving HTTP `404`.
 */
export function MonthNotFoundBoundary({
  vnToday,
  supportedRange = DEFAULT_SOLAR_YEAR_BOUNDS,
  meta,
}: MonthNotFoundBoundaryProps) {
  const params = useParams<{ year?: string | string[]; month?: string | string[] }>();
  const pathname = usePathname();
  const segments = extractMonthSegments(params?.year, params?.month, pathname);

  const kind =
    segments !== null &&
    (() => {
      const parsed = parseMonthRouteParams(segments.year, segments.month, supportedRange);
      return !parsed.ok && parsed.reason === "out-of-range";
    })()
      ? "out-of-range"
      : "invalid-date";

  return (
    <MonthRouteErrorView
      kind={kind}
      vnToday={vnToday}
      supportedRange={supportedRange}
      meta={meta}
    />
  );
}

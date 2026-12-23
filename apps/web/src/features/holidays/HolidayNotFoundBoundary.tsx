"use client";

import { useParams, usePathname } from "next/navigation";
import type { ShellMetaDto } from "@/components/layout";
import type { SolarDateDto, SolarRangeDto } from "@/lib/calendar";
import { DEFAULT_SOLAR_YEAR_BOUNDS, parseYearRouteParam } from "@/lib/date";
import { HolidayRouteErrorView } from "./HolidayRouteErrorView";

export interface HolidayNotFoundBoundaryProps {
  readonly vnToday: SolarDateDto;
  readonly supportedRange?: SolarRangeDto;
  readonly meta?: ShellMetaDto;
}

function extractYearSegment(
  rawYear: string | string[] | undefined,
  pathname: string | null,
): string | null {
  if (typeof rawYear === "string" && rawYear.length > 0) {
    return rawYear;
  }

  if (typeof pathname === "string") {
    const match = /^\/ngay-le\/([^/]+)\/?$/.exec(pathname);
    if (match && match[1]) {
      try {
        return decodeURIComponent(match[1]);
      } catch {
        return null;
      }
    }
  }

  return null;
}

/**
 * Client boundary inside `app/ngay-le/[year]/not-found.tsx` that
 * distinguishes `out-of-range` vs `invalid-date` UI while preserving HTTP `404`.
 */
export function HolidayNotFoundBoundary({
  vnToday,
  supportedRange = DEFAULT_SOLAR_YEAR_BOUNDS,
  meta,
}: HolidayNotFoundBoundaryProps) {
  const params = useParams<{ year?: string | string[] }>();
  const pathname = usePathname();
  const yearSegment = extractYearSegment(params?.year, pathname);

  const kind =
    yearSegment !== null &&
    (() => {
      const parsed = parseYearRouteParam(yearSegment, supportedRange);
      return !parsed.ok && parsed.reason === "out-of-range";
    })()
      ? "out-of-range"
      : "invalid-date";

  return (
    <HolidayRouteErrorView
      kind={kind}
      vnToday={vnToday}
      supportedRange={supportedRange}
      meta={meta}
    />
  );
}

"use client";

import { useParams, usePathname } from "next/navigation";
import type { ShellMetaDto } from "@/components/layout";
import type { SolarDateDto, SolarRangeDto } from "@/lib/calendar";
import { DEFAULT_SOLAR_YEAR_BOUNDS, parseIsoDayRouteParam } from "@/lib/date";
import { DayRouteErrorView } from "./DayRouteErrorView";

export interface DayNotFoundBoundaryProps {
  readonly vnToday: SolarDateDto;
  readonly supportedRange?: SolarRangeDto;
  readonly meta?: ShellMetaDto;
}

function extractDateSegment(
  paramsDate: string | string[] | undefined,
  pathname: string | null,
): string | null {
  if (typeof paramsDate === "string" && paramsDate.length > 0) {
    return paramsDate;
  }
  if (Array.isArray(paramsDate) && typeof paramsDate[0] === "string") {
    return paramsDate[0];
  }
  if (typeof pathname === "string") {
    const match = /^\/lich-ngay\/([^/]+)\/?$/.exec(pathname);
    if (match && match[1]) {
      return decodeURIComponent(match[1]);
    }
  }
  return null;
}

/**
 * Client boundary inside `app/lich-ngay/[date]/not-found.tsx` that reads the
 * route parameter/pathname and selects `out-of-range` vs `invalid-date` UI
 * while preserving Next.js's native HTTP `404` status code (`D-S12-01`).
 */
export function DayNotFoundBoundary({
  vnToday,
  supportedRange = DEFAULT_SOLAR_YEAR_BOUNDS,
  meta,
}: DayNotFoundBoundaryProps) {
  const params = useParams<{ date?: string | string[] }>();
  const pathname = usePathname();
  const segment = extractDateSegment(params?.date, pathname);

  const kind =
    segment !== null &&
    (() => {
      const parsed = parseIsoDayRouteParam(segment, supportedRange);
      return !parsed.ok && parsed.reason === "out-of-range";
    })()
      ? "out-of-range"
      : "invalid-date";

  return (
    <DayRouteErrorView kind={kind} vnToday={vnToday} supportedRange={supportedRange} meta={meta} />
  );
}

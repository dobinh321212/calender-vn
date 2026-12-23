import { getSafeEdgeTtlUntilVietnamMidnight } from "@/lib/date";

/**
 * Pure HTTP Cache-Control & Vietnam midnight rollover TTL helpers (`S13` §2.2, §6.3).
 *
 * Pure TypeScript only: zero imports from `@lich-viet/calendar-engine`,
 * `@prisma/*`, or `src/server/**`.
 */

export const NO_STORE_CACHE_CONTROL = "no-store, must-revalidate" as const;
export const HISTORICAL_CACHE_CONTROL =
  "public, max-age=300, s-maxage=3600, stale-while-revalidate=60" as const;

export function buildNoStoreCacheControl(): string {
  return NO_STORE_CACHE_CONTROL;
}

export function buildHistoricalCacheControl(): string {
  return HISTORICAL_CACHE_CONTROL;
}

/**
 * Cache-Control policy for `/api/v1/calendar/today` (`S13` §6.3):
 * capped strictly before `00:00:00 Asia/Ho_Chi_Minh` (`max 300s`).
 */
export function buildTodayApiCacheControl(now: Date = new Date()): string {
  const safeEdgeTtl = getSafeEdgeTtlUntilVietnamMidnight(now, 300);
  if (safeEdgeTtl <= 0) {
    return NO_STORE_CACHE_CONTROL;
  }
  return `public, max-age=0, s-maxage=${safeEdgeTtl}, must-revalidate`;
}

/**
 * Cache-Control policy for date/month/year/holiday responses (`S13` §6.3):
 * historical periods are immutable per `rulesVersion`; current/future periods are
 * capped strictly before `00:00:00 Asia/Ho_Chi_Minh`.
 */
export function buildDateDependentCacheControl(
  isPast: boolean,
  now: Date = new Date(),
  maxEdgeTtlSeconds = 3600,
): string {
  if (isPast) {
    return HISTORICAL_CACHE_CONTROL;
  }

  const safeEdgeTtl = getSafeEdgeTtlUntilVietnamMidnight(now, maxEdgeTtlSeconds);
  if (safeEdgeTtl <= 0) {
    return NO_STORE_CACHE_CONTROL;
  }

  const browserMaxAge = Math.min(60, safeEdgeTtl);
  return `public, max-age=${browserMaxAge}, s-maxage=${safeEdgeTtl}, must-revalidate`;
}

export function buildRobotsCacheControl(indexingEnabled: boolean): string {
  if (!indexingEnabled) {
    return NO_STORE_CACHE_CONTROL;
  }
  return "public, max-age=300, s-maxage=300, must-revalidate";
}

export function buildSitemapCacheControl(indexingEnabled: boolean, now: Date = new Date()): string {
  if (!indexingEnabled) {
    return NO_STORE_CACHE_CONTROL;
  }
  const safeEdgeTtl = getSafeEdgeTtlUntilVietnamMidnight(now, 300);
  if (safeEdgeTtl <= 0) {
    return NO_STORE_CACHE_CONTROL;
  }
  const browserMaxAge = Math.min(300, safeEdgeTtl);
  return `public, max-age=${browserMaxAge}, s-maxage=${safeEdgeTtl}, must-revalidate`;
}

/**
 * Computes the client timer delay (in ms) until `00:00:00 Asia/Ho_Chi_Minh + 1.5s + jitter`.
 */
export function computeNextMidnightRetryDelayMs(
  nextVnMidnightUtcMs: number,
  nowMs: number,
  jitterMs = 0,
): number {
  const safeJitter = Number.isFinite(jitterMs) && jitterMs > 0 ? Math.floor(jitterMs) : 0;
  return Math.max(1000, nextVnMidnightUtcMs - nowMs + 1500 + safeJitter);
}

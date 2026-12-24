/**
 * Pure SEO metadata, canonical URL, selective indexing (`S12` §4–§6),
 * robots.txt, XML sitemap builders, cache policy, and JSON-LD helpers for Lịch Việt Web.
 *
 * Pure TypeScript only: zero imports from `@lich-viet/calendar-engine`,
 * `@prisma/*`, or `src/server/**`.
 */

import type { BreadcrumbItem } from "@/components/layout";
import type { HolidayOccurrenceDto, SolarDateDto, SolarRangeDto } from "@/lib/calendar";
import { normalizeSiteUrl } from "./sitemap-xml";

export {
  buildSitemapIndexXml,
  buildUrlSetXml,
  computeActiveIndexYears,
  computeNotableDayWindow,
  CORE_SITEMAP_PATHS,
  escapeXml,
  normalizeSiteUrl,
  SITEMAP_SUB_PATHS,
  type SitemapIndexEntry,
  type SitemapUrlInput,
} from "./sitemap-xml";

export {
  buildDateDependentCacheControl,
  buildHistoricalCacheControl,
  buildNoStoreCacheControl,
  buildRobotsCacheControl,
  buildSitemapCacheControl,
  buildTodayApiCacheControl,
  computeNextMidnightRetryDelayMs,
  HISTORICAL_CACHE_CONTROL,
  NO_STORE_CACHE_CONTROL,
} from "./cache-policy";

export interface SeoIndexingEnv {
  readonly APP_ENV?: string;
  readonly ALLOW_INDEXING?: string;
  readonly SITE_URL?: string;
}

export function resolveSiteUrl(): string {
  const raw = process.env.SITE_URL?.trim();
  if (raw) {
    try {
      const parsed = new URL(raw);
      if (parsed.protocol === "http:" || parsed.protocol === "https:") {
        return parsed.origin;
      }
    } catch {
      // Ignore malformed SITE_URL and fall back safely.
    }
  }
  return "http://localhost:3000";
}

export function resolveAllowIndexing(): boolean {
  return process.env.APP_ENV === "production" && process.env.ALLOW_INDEXING === "true";
}

/**
 * Checks whether public search engine indexing is allowed (`S12` §5.1):
 * requires `APP_ENV === "production"`, `ALLOW_INDEXING === "true"`, and a non-null
 * `verifiedSolarRange` from `RuleSnapshot`.
 */
export function isPublicIndexingEnabled(
  env: NodeJS.ProcessEnv | SeoIndexingEnv = process.env,
  verifiedSolarRange: SolarRangeDto | null = null,
): boolean {
  if (env.APP_ENV !== "production" || env.ALLOW_INDEXING !== "true") {
    return false;
  }
  return verifiedSolarRange !== null;
}

/**
 * Generates `/robots.txt` body according to `S12` §5.4 (`routing-seo.md`):
 * intentionally does NOT disallow `/_next/static/`, `/lich-ngay/`, or `/*?*`
 * so Googlebot can fetch CSS/JS and read `noindex, follow` + `canonical` on
 * query variants (`?day=`, `?category=`).
 */
export function buildRobotsTxt(
  indexingEnabled: boolean,
  siteUrl: string = resolveSiteUrl(),
): string {
  if (!indexingEnabled) {
    return "User-agent: *\nDisallow: /\n";
  }

  const origin = normalizeSiteUrl(siteUrl);
  return [
    "User-agent: *",
    "Allow: /",
    "Disallow: /api/",
    "Disallow: /healthz",
    `Sitemap: ${origin}/sitemap.xml`,
    "",
  ].join("\n");
}

export function buildCanonicalUrl(
  pathOrRelative: string,
  siteUrl: string = resolveSiteUrl(),
): string {
  return new URL(pathOrRelative, siteUrl).toString();
}

export function isYearInSolarRange(year: number, range: SolarRangeDto | null): boolean {
  if (!range) {
    return false;
  }
  return year >= range.minSolarYear && year <= range.maxSolarYear;
}

export function isNotableDayForSeo(holidays: readonly HolidayOccurrenceDto[]): boolean {
  return holidays.some(
    (occ) =>
      occ.category === "public-holiday" ||
      (occ.category === "tradition" && occ.significance !== "monthly-observance"),
  );
}

export interface DayRobotsInput {
  readonly solar: SolarDateDto;
  readonly holidays: readonly HolidayOccurrenceDto[];
  readonly currentVnYear: number;
  readonly verifiedRange: SolarRangeDto | null;
  readonly allowIndexing?: boolean;
}

/**
 * Implements `S12` §5.2 (`D-S12-04`) selective SEO indexing for `/lich-ngay/YYYY-MM-DD`:
 * - Non-production / `ALLOW_INDEXING !== "true"` -> `noindex, nofollow`
 * - Outside `verifiedSolarRange` -> `noindex, follow`
 * - Tier 3 curated notable days within `[currentVnYear - 1 .. currentVnYear + 1]` -> `index, follow`
 * - Tier 4 ordinary days -> `noindex, follow`
 */
export function resolveDayRobotsMetadata(input: DayRobotsInput): {
  readonly index: boolean;
  readonly follow: boolean;
} {
  const allowIndexing = input.allowIndexing ?? resolveAllowIndexing();
  if (!allowIndexing) {
    return { index: false, follow: false };
  }

  if (!isYearInSolarRange(input.solar.year, input.verifiedRange)) {
    return { index: false, follow: true };
  }

  const inActiveWindow =
    input.solar.year >= input.currentVnYear - 1 && input.solar.year <= input.currentVnYear + 1;

  if (inActiveWindow && isNotableDayForSeo(input.holidays)) {
    return { index: true, follow: true };
  }

  return { index: false, follow: true };
}

export interface MonthRobotsInput {
  readonly year: number;
  readonly currentVnYear: number;
  readonly verifiedRange: SolarRangeDto | null;
  readonly hasDayQuery: boolean;
  readonly allowIndexing?: boolean;
}

/**
 * Implements `S12` §5.2 (`D-S12-04`) selective SEO indexing for `/lich-thang/YYYY/MM`:
 * - Non-production / `ALLOW_INDEXING !== "true"` -> `noindex, nofollow`
 * - Query `?day=...` present (Tier 5) -> `noindex, follow` (canonical remains `/lich-thang/YYYY/MM`)
 * - Outside `verifiedSolarRange` -> `noindex, follow`
 * - Tier 2 selective calendar hubs within `[currentVnYear - 1 .. currentVnYear + 2]` -> `index, follow`
 * - Tier 4 outside window -> `noindex, follow`
 */
export function resolveMonthRobotsMetadata(input: MonthRobotsInput): {
  readonly index: boolean;
  readonly follow: boolean;
} {
  const allowIndexing = input.allowIndexing ?? resolveAllowIndexing();
  if (!allowIndexing) {
    return { index: false, follow: false };
  }

  if (input.hasDayQuery) {
    return { index: false, follow: true };
  }

  if (!isYearInSolarRange(input.year, input.verifiedRange)) {
    return { index: false, follow: true };
  }

  const inActiveWindow =
    input.year >= input.currentVnYear - 1 && input.year <= input.currentVnYear + 2;

  if (inActiveWindow) {
    return { index: true, follow: true };
  }

  return { index: false, follow: true };
}

export interface YearRobotsInput {
  readonly year: number;
  readonly currentVnYear: number;
  readonly verifiedRange: SolarRangeDto | null;
  readonly allowIndexing?: boolean;
}

/**
 * Implements `S12` §5.2 (`D-S12-04`) selective SEO indexing for `/lich-nam/YYYY`:
 * - Non-production / `ALLOW_INDEXING !== "true"` -> `noindex, nofollow`
 * - Outside `verifiedSolarRange` -> `noindex, follow`
 * - Tier 2 selective calendar hubs within `[currentVnYear - 1 .. currentVnYear + 2]` -> `index, follow`
 * - Tier 4 outside window -> `noindex, follow`
 */
export function resolveYearRobotsMetadata(input: YearRobotsInput): {
  readonly index: boolean;
  readonly follow: boolean;
} {
  const allowIndexing = input.allowIndexing ?? resolveAllowIndexing();
  if (!allowIndexing) {
    return { index: false, follow: false };
  }

  if (!isYearInSolarRange(input.year, input.verifiedRange)) {
    return { index: false, follow: true };
  }

  const inActiveWindow =
    input.year >= input.currentVnYear - 1 && input.year <= input.currentVnYear + 2;

  if (inActiveWindow) {
    return { index: true, follow: true };
  }

  return { index: false, follow: true };
}

export interface HolidaysRobotsInput {
  readonly year: number;
  readonly currentVnYear: number;
  readonly verifiedRange: SolarRangeDto | null;
  readonly hasFilterQuery: boolean;
  readonly allowIndexing?: boolean;
}

/**
 * Implements `S12` §5.2 (`D-S12-03`, `D-S12-04`) selective SEO indexing for `/ngay-le/YYYY`:
 * - Non-production / `ALLOW_INDEXING !== "true"` -> `noindex, nofollow`
 * - Query `?category=` or `?includeMonthly=` present (Tier 5) -> `noindex, follow`
 *   (canonical remains `/ngay-le/YYYY`)
 * - Outside `verifiedSolarRange` -> `noindex, follow`
 * - Tier 2 selective calendar hubs within `[currentVnYear - 1 .. currentVnYear + 2]` -> `index, follow`
 * - Tier 4 outside window -> `noindex, follow`
 */
export function resolveHolidaysRobotsMetadata(input: HolidaysRobotsInput): {
  readonly index: boolean;
  readonly follow: boolean;
} {
  const allowIndexing = input.allowIndexing ?? resolveAllowIndexing();
  if (!allowIndexing) {
    return { index: false, follow: false };
  }

  if (input.hasFilterQuery) {
    return { index: false, follow: true };
  }

  if (!isYearInSolarRange(input.year, input.verifiedRange)) {
    return { index: false, follow: true };
  }

  const inActiveWindow =
    input.year >= input.currentVnYear - 1 && input.year <= input.currentVnYear + 2;

  if (inActiveWindow) {
    return { index: true, follow: true };
  }

  return { index: false, follow: true };
}

/**
 * Implements `S12` §5.2 Tier 1 Core Hubs (`/`, `/doi-ngay-am-duong`, `/gioi-thieu`, `/chinh-sach`):
 * - Production (`APP_ENV=production` & `ALLOW_INDEXING=true`) -> `index, follow`
 * - Staging / non-production -> `noindex, nofollow`
 */
export function resolveStaticPageRobotsMetadata(allowIndexing?: boolean): {
  readonly index: boolean;
  readonly follow: boolean;
} {
  const resolved = allowIndexing ?? resolveAllowIndexing();
  if (!resolved) {
    return { index: false, follow: false };
  }
  return { index: true, follow: true };
}

export function buildBreadcrumbJsonLd(
  items: readonly BreadcrumbItem[],
  currentCanonicalPath: string,
  siteUrl: string = resolveSiteUrl(),
): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.label,
      item: buildCanonicalUrl(item.href ?? currentCanonicalPath, siteUrl),
    })),
  };
}

/**
 * Serializes a JSON-LD payload safely for embedding inside `<script type="application/ld+json">`,
 * escaping `<` as `\u003c` to prevent `</script>` break-out XSS.
 */
export function serializeJsonLd(value: unknown): string {
  return JSON.stringify(value).replace(/</g, "\\u003c");
}

import type { SolarRangeDto } from "@/lib/calendar";

/**
 * Pure XML sitemap builders and selective Active Index Window helpers (`S12` §5.2–§5.3).
 *
 * Pure TypeScript only: zero imports from `@lich-viet/calendar-engine`,
 * `@prisma/*`, or `src/server/**` (enforced by `eslint.config.mjs` Boundary Rule 2).
 * Never fabricates `<lastmod>` timestamps (`new Date()` is forbidden here).
 */

export const SITEMAP_SUB_PATHS = [
  "/sitemap-core.xml",
  "/sitemap-years.xml",
  "/sitemap-months.xml",
  "/sitemap-days.xml",
] as const;

export const CORE_SITEMAP_PATHS = [
  "/",
  "/doi-ngay-am-duong",
  "/gioi-thieu",
  "/chinh-sach",
] as const;

export interface SitemapIndexEntry {
  readonly path: string;
  readonly lastmod?: string;
}

export type SitemapUrlInput =
  | string
  | { readonly loc: string; readonly lastmod?: string }
  | { readonly path: string; readonly lastmod?: string };

/**
 * Escapes special XML characters (`&`, `<`, `>`, `"`, `'`) safely.
 */
export function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

/**
 * Normalizes a site origin URL without trailing slash.
 */
export function normalizeSiteUrl(siteUrl: string): string {
  const trimmed = siteUrl.trim();
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === "http:" || parsed.protocol === "https:") {
      return parsed.origin;
    }
  } catch {
    // Fall back safely below.
  }
  return "http://localhost:3000";
}

function isValidIsoLastmod(value?: string): value is string {
  if (typeof value !== "string") {
    return false;
  }
  const trimmed = value.trim();
  if (trimmed.length === 0) {
    return false;
  }
  return /^\d{4}-\d{2}-\d{2}(T\d{2}:\d{2}:\d{2}(\.\d+)?(Z|[+-]\d{2}:\d{2}))?$/.test(trimmed);
}

function resolveAbsoluteLoc(pathOrUrl: string, origin: string): string {
  const trimmed = pathOrUrl.trim();
  if (trimmed.startsWith("http://") || trimmed.startsWith("https://")) {
    return new URL(trimmed).toString();
  }
  return new URL(trimmed, origin).toString();
}

/**
 * Builds `<sitemapindex>` XML (`S12` §5.3) with proper XML escaping and zero fabricated `lastmod`.
 */
export function buildSitemapIndexXml(
  siteUrl: string,
  childPaths: readonly (string | SitemapIndexEntry)[],
): string {
  const origin = normalizeSiteUrl(siteUrl);

  if (childPaths.length === 0) {
    return [
      '<?xml version="1.0" encoding="UTF-8"?>',
      '<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"></sitemapindex>',
    ].join("\n");
  }

  const itemsXml = childPaths.map((entry) => {
    const pathValue = typeof entry === "string" ? entry : entry.path;
    const lastmod = typeof entry === "string" ? undefined : entry.lastmod;
    const loc = resolveAbsoluteLoc(pathValue, origin);
    const lines = ["  <sitemap>", `    <loc>${escapeXml(loc)}</loc>`];
    if (isValidIsoLastmod(lastmod)) {
      lines.push(`    <lastmod>${escapeXml(lastmod.trim())}</lastmod>`);
    }
    lines.push("  </sitemap>");
    return lines.join("\n");
  });

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...itemsXml,
    "</sitemapindex>",
  ].join("\n");
}

/**
 * Builds `<urlset>` XML (`S12` §5.2–§5.3) with proper XML escaping and zero fabricated `lastmod`.
 */
export function buildUrlSetXml(
  urls: readonly SitemapUrlInput[],
  siteUrl = "http://localhost:3000",
): string {
  const origin = normalizeSiteUrl(siteUrl);

  if (urls.length === 0) {
    return [
      '<?xml version="1.0" encoding="UTF-8"?>',
      '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"></urlset>',
    ].join("\n");
  }

  const itemsXml = urls.map((entry) => {
    let rawLoc: string;
    let lastmod: string | undefined;

    if (typeof entry === "string") {
      rawLoc = entry;
    } else if ("loc" in entry) {
      rawLoc = entry.loc;
      lastmod = entry.lastmod;
    } else {
      rawLoc = entry.path;
      lastmod = entry.lastmod;
    }

    const loc = resolveAbsoluteLoc(rawLoc, origin);
    const lines = ["  <url>", `    <loc>${escapeXml(loc)}</loc>`];
    if (isValidIsoLastmod(lastmod)) {
      lines.push(`    <lastmod>${escapeXml(lastmod.trim())}</lastmod>`);
    }
    lines.push("  </url>");
    return lines.join("\n");
  });

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...itemsXml,
    "</urlset>",
  ].join("\n");
}

/**
 * Computes `[currentYear - 1 .. currentYear + 2] ∩ verifiedRange` for years,
 * months, and holiday hubs (`S12` §5.2 Tier 2).
 */
export function computeActiveIndexYears(
  currentYear: number,
  verifiedRange: SolarRangeDto | null,
): number[] {
  if (!verifiedRange || !Number.isSafeInteger(currentYear)) {
    return [];
  }

  const start = Math.max(currentYear - 1, verifiedRange.minSolarYear);
  const end = Math.min(currentYear + 2, verifiedRange.maxSolarYear);
  if (start > end) {
    return [];
  }

  const years: number[] = [];
  for (let year = start; year <= end; year += 1) {
    years.push(year);
  }
  return years;
}

/**
 * Computes `[currentYear - 1 .. currentYear + 1] ∩ verifiedRange` for curated
 * notable day pages (`S12` §5.2 Tier 3).
 */
export function computeNotableDayWindow(
  currentYear: number,
  verifiedRange: SolarRangeDto | null,
): number[] {
  if (!verifiedRange || !Number.isSafeInteger(currentYear)) {
    return [];
  }

  const start = Math.max(currentYear - 1, verifiedRange.minSolarYear);
  const end = Math.min(currentYear + 1, verifiedRange.maxSolarYear);
  if (start > end) {
    return [];
  }

  const years: number[] = [];
  for (let year = start; year <= end; year += 1) {
    years.push(year);
  }
  return years;
}

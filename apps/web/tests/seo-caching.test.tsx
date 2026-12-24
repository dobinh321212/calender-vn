import type { Result, RuleRepository, RuleSnapshot } from "@lich-viet/calendar-engine";
import { NextRequest } from "next/server";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  createMidnightSyncCoordinator,
  HomeMidnightSync,
  MAX_MIDNIGHT_AUTO_RETRIES,
} from "@/features/home";
import {
  buildDateDependentCacheControl,
  buildRobotsTxt,
  buildSitemapIndexXml,
  buildTodayApiCacheControl,
  buildUrlSetXml,
  computeActiveIndexYears,
  computeNextMidnightRetryDelayMs,
  computeNotableDayWindow,
  escapeXml,
  isPublicIndexingEnabled,
} from "@/lib/seo";
import type * as CalendarServerModule from "@/server/calendar";
import { createCalendarService, type CalendarService } from "@/server/calendar";
import { FileRuleRepository, resolveDefaultCalendarDataDir } from "@/server/db";

const { activeServiceHolder, mockInvalidateCache, mockRevalidatePath } = vi.hoisted(() => {
  let service: CalendarService | null = null;
  return {
    activeServiceHolder: {
      get current(): CalendarService {
        if (!service) {
          throw new Error("Test service not initialized");
        }
        return service;
      },
      set current(next: CalendarService) {
        service = next;
      },
    },
    mockInvalidateCache: vi.fn(),
    mockRevalidatePath: vi.fn(),
  };
});

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: vi.fn(),
    replace: vi.fn(),
    prefetch: vi.fn(),
    back: vi.fn(),
    forward: vi.fn(),
    refresh: vi.fn(),
  }),
  usePathname: () => "/",
}));

vi.mock("next/cache", () => ({
  revalidatePath: mockRevalidatePath,
}));

vi.mock("@/server/calendar", async (importOriginal) => {
  const actual = await importOriginal<typeof CalendarServerModule>();
  return {
    ...actual,
    getCalendarMeta: () => activeServiceHolder.current.getCalendarMeta(),
    getSitemapDataset: () => activeServiceHolder.current.getSitemapDataset(),
    invalidateCalendarSnapshotCache: () => {
      mockInvalidateCache();
      activeServiceHolder.current.invalidateSnapshotCache();
    },
  };
});

import { POST as postInternalRevalidate } from "@/app/api/internal/revalidate/route";
import { GET as getRobotsTxt } from "@/app/robots.txt/route";
import { GET as getSitemapCore } from "@/app/sitemap-core.xml/route";
import { GET as getSitemapDays } from "@/app/sitemap-days.xml/route";
import { GET as getSitemapMonths } from "@/app/sitemap-months.xml/route";
import { GET as getSitemapYears } from "@/app/sitemap-years.xml/route";
import { GET as getSitemapIndex } from "@/app/sitemap.xml/route";
import { proxy, config as proxyConfig } from "@/proxy";

function createServiceForVersion(
  version: "v2026.1" | "v2026.2",
  nowProvider: () => Date = () => new Date("2026-12-18T10:00:00.000Z"),
): CalendarService {
  const fileRepo = new FileRuleRepository(resolveDefaultCalendarDataDir());
  const pinnedRepo: RuleRepository = {
    getActivePublishedSnapshot: () => fileRepo.getSnapshotByVersion(version),
    getSnapshotByVersion: (v) => fileRepo.getSnapshotByVersion(v),
    listPublishedVersions: () => fileRepo.listPublishedVersions(),
    healthCheck: async () => ({
      ok: true,
      mode: "file",
      activeVersion: version,
    }),
  };
  return createCalendarService({
    repository: pinnedRepo,
    nowProvider,
  });
}

function createFailingService(): CalendarService {
  const failingRepo: RuleRepository = {
    async getActivePublishedSnapshot(): Promise<Result<RuleSnapshot>> {
      return { ok: false, code: "DATA_UNAVAILABLE", message: "DB down" };
    },
    async getSnapshotByVersion(): Promise<Result<RuleSnapshot>> {
      return { ok: false, code: "DATA_UNAVAILABLE", message: "DB down" };
    },
    async listPublishedVersions() {
      return { ok: false, code: "DATA_UNAVAILABLE", message: "DB down" };
    },
    async healthCheck() {
      return { ok: false, mode: "mysql", errorCode: "DATA_UNAVAILABLE" };
    },
  };
  return createCalendarService({ repository: failingRepo });
}

const TRACKED_ENV_KEYS = [
  "APP_ENV",
  "ALLOW_INDEXING",
  "SITE_URL",
  "INTERNAL_REVALIDATE_TOKEN",
] as const;

describe("W14 — SEO helpers, robots.txt, Sitemap XML, proxy & caching", () => {
  const originalEnv: Record<string, string | undefined> = {};

  beforeEach(() => {
    for (const key of TRACKED_ENV_KEYS) {
      originalEnv[key] = process.env[key];
    }
    activeServiceHolder.current = createServiceForVersion("v2026.2");
    mockInvalidateCache.mockClear();
    mockRevalidatePath.mockClear();
  });

  afterEach(() => {
    for (const key of TRACKED_ENV_KEYS) {
      if (originalEnv[key] === undefined) {
        delete process.env[key];
      } else {
        process.env[key] = originalEnv[key];
      }
    }
    vi.restoreAllMocks();
  });

  describe("Pure SEO & XML builders", () => {
    it("enforces APP_ENV=production && ALLOW_INDEXING=true && verifiedSolarRange !== null", () => {
      const range = { minSolarYear: 1901, maxSolarYear: 2100 };
      expect(
        isPublicIndexingEnabled({ APP_ENV: "production", ALLOW_INDEXING: "true" }, range),
      ).toBe(true);
      expect(isPublicIndexingEnabled({ APP_ENV: "staging", ALLOW_INDEXING: "true" }, range)).toBe(
        false,
      );
      expect(
        isPublicIndexingEnabled({ APP_ENV: "production", ALLOW_INDEXING: "false" }, range),
      ).toBe(false);
      expect(isPublicIndexingEnabled({ APP_ENV: "production", ALLOW_INDEXING: "true" }, null)).toBe(
        false,
      );
    });

    it("computes Active Index Window ∩ verifiedSolarRange accurately", () => {
      expect(computeActiveIndexYears(2026, { minSolarYear: 1901, maxSolarYear: 2100 })).toEqual([
        2025, 2026, 2027, 2028,
      ]);
      expect(computeActiveIndexYears(2026, { minSolarYear: 2026, maxSolarYear: 2027 })).toEqual([
        2026, 2027,
      ]);
      expect(computeActiveIndexYears(2026, null)).toEqual([]);

      expect(computeNotableDayWindow(2026, { minSolarYear: 1901, maxSolarYear: 2100 })).toEqual([
        2025, 2026, 2027,
      ]);
      expect(computeNotableDayWindow(2026, { minSolarYear: 2027, maxSolarYear: 2030 })).toEqual([
        2027,
      ]);
      expect(computeNotableDayWindow(2026, null)).toEqual([]);
    });

    it("escapes XML special chars and omits fake lastmod timestamps", () => {
      expect(escapeXml(`a&b<c>d"e'f`)).toBe("a&amp;b&lt;c&gt;d&quot;e&apos;f");

      const indexXml = buildSitemapIndexXml("https://lichviet.example", [
        { path: "/sitemap-core.xml", lastmod: "2026-12-21T10:30:00Z" },
        "/sitemap-years.xml",
      ]);
      expect(indexXml).toContain(
        '<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
      );
      expect(indexXml).toContain("<loc>https://lichviet.example/sitemap-core.xml</loc>");
      expect(indexXml).toContain("<lastmod>2026-12-21T10:30:00Z</lastmod>");
      expect(indexXml).toContain("<loc>https://lichviet.example/sitemap-years.xml</loc>");

      const urlSetXml = buildUrlSetXml(
        [{ path: "/lich-ngay/2026-01-01?a=1&b='2'" }],
        "https://lichviet.example",
      );
      expect(urlSetXml).toContain(
        "<loc>https://lichviet.example/lich-ngay/2026-01-01?a=1&amp;b=%272%27</loc>",
      );
      expect(urlSetXml).not.toContain("<lastmod>");
    });

    it("builds robots.txt content for disabled vs enabled indexing", () => {
      expect(buildRobotsTxt(false, "https://lichviet.example")).toBe(
        "User-agent: *\nDisallow: /\n",
      );

      const prodRobots = buildRobotsTxt(true, "https://lichviet.example");
      expect(prodRobots).toContain("User-agent: *");
      expect(prodRobots).toContain("Allow: /");
      expect(prodRobots).toContain("Disallow: /api/");
      expect(prodRobots).toContain("Disallow: /healthz");
      expect(prodRobots).not.toContain("Disallow: /*?*");
      expect(prodRobots).not.toContain("Disallow: /_next/static/");
      expect(prodRobots).toContain("Sitemap: https://lichviet.example/sitemap.xml");
    });
  });

  describe("GET /robots.txt", () => {
    it("disallows crawling on staging or ALLOW_INDEXING=false", async () => {
      process.env.APP_ENV = "staging";
      process.env.ALLOW_INDEXING = "false";
      process.env.SITE_URL = "https://staging.lichviet.example";

      const res = await getRobotsTxt();
      const text = await res.text();

      expect(res.status).toBe(200);
      expect(res.headers.get("Content-Type")).toContain("text/plain");
      expect(res.headers.get("Cache-Control")).toBe("no-store, must-revalidate");
      expect(res.headers.get("X-Robots-Tag")).toBe("noindex, nofollow");
      expect(text).toBe("User-agent: *\nDisallow: /\n");
    });

    it("disallows crawling when verifiedSolarRange is null (v2026.1) even if ALLOW_INDEXING=true", async () => {
      process.env.APP_ENV = "production";
      process.env.ALLOW_INDEXING = "true";
      process.env.SITE_URL = "https://lichviet.example";
      activeServiceHolder.current = createServiceForVersion("v2026.1");

      const res = await getRobotsTxt();
      const text = await res.text();

      expect(res.status).toBe(200);
      expect(res.headers.get("X-Robots-Tag")).toBe("noindex, nofollow");
      expect(text).toBe("User-agent: *\nDisallow: /\n");
    });

    it("allows public crawling with SITE_URL sitemap when production + ALLOW_INDEXING=true + verifiedSolarRange != null", async () => {
      process.env.APP_ENV = "production";
      process.env.ALLOW_INDEXING = "true";
      process.env.SITE_URL = "https://lichviet.example";

      const res = await getRobotsTxt();
      const text = await res.text();

      expect(res.status).toBe(200);
      expect(res.headers.get("Content-Type")).toContain("text/plain");
      expect(res.headers.get("Cache-Control")).toContain("max-age=300");
      expect(res.headers.get("X-Robots-Tag")).toBeNull();
      expect(text).toContain("Allow: /");
      expect(text).toContain("Disallow: /api/");
      expect(text).toContain("Disallow: /healthz");
      expect(text).not.toContain("Disallow: /*?*");
      expect(text).toContain("Sitemap: https://lichviet.example/sitemap.xml");
    });
  });

  describe("GET /sitemap.xml and 4 sub-sitemaps", () => {
    it("returns empty valid XML with X-Robots-Tag: noindex, nofollow when indexing is disabled or DB unavailable", async () => {
      process.env.APP_ENV = "staging";
      process.env.ALLOW_INDEXING = "false";
      process.env.SITE_URL = "https://staging.lichviet.example";

      const indexRes = await getSitemapIndex();
      expect(indexRes.status).toBe(200);
      expect(indexRes.headers.get("Content-Type")).toContain("application/xml");
      expect(indexRes.headers.get("X-Robots-Tag")).toBe("noindex, nofollow");
      expect(indexRes.headers.get("Cache-Control")).toBe("no-store, must-revalidate");
      const indexXml = await indexRes.text();
      expect(indexXml).toContain("<sitemapindex");
      expect(indexXml).not.toContain("<sitemap>");

      for (const handler of [getSitemapCore, getSitemapYears, getSitemapMonths, getSitemapDays]) {
        const subRes = await handler();
        expect(subRes.status).toBe(200);
        expect(subRes.headers.get("X-Robots-Tag")).toBe("noindex, nofollow");
        const xml = await subRes.text();
        expect(xml).toContain("<urlset");
        expect(xml).not.toContain("<url>");
      }

      // Even if production + ALLOW_INDEXING=true, verifiedSolarRange === null or failing DB must stay empty & 200
      process.env.APP_ENV = "production";
      process.env.ALLOW_INDEXING = "true";
      activeServiceHolder.current = createFailingService();
      const outageRes = await getSitemapIndex();
      expect(outageRes.status).toBe(200);
      expect(outageRes.headers.get("X-Robots-Tag")).toBe("noindex, nofollow");
      expect(await outageRes.text()).not.toContain("<sitemap>");
    });

    it("generates selective 6-layer sitemaps within Active Index Window without 73k thin pages or query URLs", async () => {
      process.env.APP_ENV = "production";
      process.env.ALLOW_INDEXING = "true";
      process.env.SITE_URL = "https://lichviet.example";

      const indexRes = await getSitemapIndex();
      expect(indexRes.status).toBe(200);
      expect(indexRes.headers.get("X-Robots-Tag")).toBeNull();
      const indexXml = await indexRes.text();
      expect(indexXml).toContain("https://lichviet.example/sitemap-core.xml");
      expect(indexXml).toContain("https://lichviet.example/sitemap-years.xml");
      expect(indexXml).toContain("https://lichviet.example/sitemap-months.xml");
      expect(indexXml).toContain("https://lichviet.example/sitemap-days.xml");
      expect(indexXml).toContain("<lastmod>2026-12-21T10:30:00Z</lastmod>");

      // Core: 4 URLs
      const coreXml = await (await getSitemapCore()).text();
      const coreLocs = Array.from(coreXml.matchAll(/<loc>(.*?)<\/loc>/g), (m) => m[1] ?? "");
      expect(coreLocs).toEqual([
        "https://lichviet.example/",
        "https://lichviet.example/doi-ngay-am-duong",
        "https://lichviet.example/gioi-thieu",
        "https://lichviet.example/chinh-sach",
      ]);

      // Years: [2025..2028] * 2 = 8 URLs, no bare /ngay-le
      const yearsXml = await (await getSitemapYears()).text();
      const yearLocs = Array.from(yearsXml.matchAll(/<loc>(.*?)<\/loc>/g), (m) => m[1] ?? "");
      expect(yearLocs).toHaveLength(8);
      expect(yearLocs).toContain("https://lichviet.example/lich-nam/2026");
      expect(yearLocs).toContain("https://lichviet.example/ngay-le/2026");
      expect(yearLocs).not.toContain("https://lichviet.example/ngay-le");
      expect(yearLocs).not.toContain("https://lichviet.example/lich-nam/1901");

      // Months: 4 years * 12 months = 48 URLs, no ?day=
      const monthsXml = await (await getSitemapMonths()).text();
      const monthLocs = Array.from(monthsXml.matchAll(/<loc>(.*?)<\/loc>/g), (m) => m[1] ?? "");
      expect(monthLocs).toHaveLength(48);
      expect(monthLocs).toContain("https://lichviet.example/lich-thang/2026/02");
      expect(monthLocs.some((loc) => loc.includes("?"))).toBe(false);

      // Days: curated notable days in [2025..2027], never 73,000 days, no monthly-observance spam
      const daysXml = await (await getSitemapDays()).text();
      const dayLocs = Array.from(daysXml.matchAll(/<loc>(.*?)<\/loc>/g), (m) => m[1] ?? "");
      expect(dayLocs.length).toBeGreaterThan(15);
      expect(dayLocs.length).toBeLessThan(120);
      expect(dayLocs).toContain("https://lichviet.example/lich-ngay/2026-01-01");
      expect(dayLocs).toContain("https://lichviet.example/lich-ngay/2026-02-17");
      expect(dayLocs).toContain("https://lichviet.example/lich-ngay/2026-09-02");
      // Ordinary non-notable days & out-of-window years must not be in sitemap-days.xml
      expect(dayLocs).not.toContain("https://lichviet.example/lich-ngay/2026-12-18");
      expect(dayLocs).not.toContain("https://lichviet.example/lich-ngay/1950-01-01");
      expect(dayLocs).not.toContain("https://lichviet.example/lich-ngay/2028-01-01");
      expect(dayLocs.some((loc) => loc.includes("?") || loc.includes("/api/"))).toBe(false);
    });
  });

  describe("POST /api/internal/revalidate", () => {
    it("returns 503 when INTERNAL_REVALIDATE_TOKEN is missing, too short, or staging/prod placeholder", async () => {
      delete process.env.INTERNAL_REVALIDATE_TOKEN;
      const missingRes = await postInternalRevalidate(
        new Request("http://127.0.0.1:3000/api/internal/revalidate", { method: "POST" }),
      );
      expect(missingRes.status).toBe(503);
      expect(missingRes.headers.get("X-Robots-Tag")).toBe("noindex, nofollow");
      expect(missingRes.headers.get("Cache-Control")).toBe("no-store, must-revalidate");

      process.env.APP_ENV = "production";
      process.env.INTERNAL_REVALIDATE_TOKEN = "CHANGE_ME_LOCAL_TOKEN_MIN_32_CHARS";
      const placeholderRes = await postInternalRevalidate(
        new Request("http://127.0.0.1:3000/api/internal/revalidate", {
          method: "POST",
          headers: { Authorization: "Bearer CHANGE_ME_LOCAL_TOKEN_MIN_32_CHARS" },
        }),
      );
      expect(placeholderRes.status).toBe(503);

      process.env.INTERNAL_REVALIDATE_TOKEN = "short-token";
      const shortRes = await postInternalRevalidate(
        new Request("http://127.0.0.1:3000/api/internal/revalidate", {
          method: "POST",
          headers: { Authorization: "Bearer short-token" },
        }),
      );
      expect(shortRes.status).toBe(503);
    });

    it("returns 401 on missing or mismatched token and 200 on valid Bearer or x-revalidate-token", async () => {
      process.env.APP_ENV = "production";
      process.env.INTERNAL_REVALIDATE_TOKEN = "0123456789abcdef0123456789abcdef";

      const noAuthRes = await postInternalRevalidate(
        new Request("http://127.0.0.1:3000/api/internal/revalidate", { method: "POST" }),
      );
      expect(noAuthRes.status).toBe(401);
      expect(noAuthRes.headers.get("X-Robots-Tag")).toBe("noindex, nofollow");
      expect(mockInvalidateCache).not.toHaveBeenCalled();

      const wrongAuthRes = await postInternalRevalidate(
        new Request("http://127.0.0.1:3000/api/internal/revalidate", {
          method: "POST",
          headers: { Authorization: "Bearer wrong-token-0123456789abcdef" },
        }),
      );
      expect(wrongAuthRes.status).toBe(401);
      expect(mockInvalidateCache).not.toHaveBeenCalled();

      const bearerOkRes = await postInternalRevalidate(
        new Request("http://127.0.0.1:3000/api/internal/revalidate", {
          method: "POST",
          headers: { Authorization: "Bearer 0123456789abcdef0123456789abcdef" },
        }),
      );
      expect(bearerOkRes.status).toBe(200);
      expect(bearerOkRes.headers.get("X-Robots-Tag")).toBe("noindex, nofollow");
      expect(bearerOkRes.headers.get("Cache-Control")).toBe("no-store, must-revalidate");
      const bearerBody = (await bearerOkRes.json()) as { ok: boolean; invalidatedAt: string };
      expect(bearerBody.ok).toBe(true);
      expect(typeof bearerBody.invalidatedAt).toBe("string");
      expect(mockInvalidateCache).toHaveBeenCalledTimes(1);
      expect(mockRevalidatePath).toHaveBeenCalledWith("/", "layout");

      const headerOkRes = await postInternalRevalidate(
        new Request("http://127.0.0.1:3000/api/internal/revalidate", {
          method: "POST",
          headers: { "x-revalidate-token": "0123456789abcdef0123456789abcdef" },
        }),
      );
      expect(headerOkRes.status).toBe(200);
      expect(mockInvalidateCache).toHaveBeenCalledTimes(2);
    });
  });

  describe("proxy.ts multi-layer X-Robots-Tag & 404 guard", () => {
    it("covers all public web routes in matcher while excluding /api/, /robots.txt, /sitemap*.xml, /healthz", () => {
      expect(proxyConfig.matcher[0]).toContain("api/");
      expect(proxyConfig.matcher[0]).toContain("robots");
      expect(proxyConfig.matcher[0]).toContain("sitemap");
      expect(proxyConfig.matcher[0]).toContain("healthz");
    });

    it("attaches X-Robots-Tag: noindex, nofollow on public routes when non-prod or ALLOW_INDEXING=false", async () => {
      process.env.APP_ENV = "staging";
      process.env.ALLOW_INDEXING = "false";

      for (const path of [
        "/",
        "/doi-ngay-am-duong",
        "/gioi-thieu",
        "/chinh-sach",
        "/lich-ngay/2026-12-18",
        "/lich-thang/2026/12",
        "/lich-thang/2026/12?day=18",
        "/lich-nam/2026",
        "/ngay-le/2026",
      ]) {
        const res = await proxy(new NextRequest(`http://localhost:3000${path}`));
        expect(res.headers.get("x-middleware-next")).toBe("1");
        expect(res.headers.get("X-Robots-Tag")).toBe("noindex, nofollow");
      }
    });

    it("omits X-Robots-Tag on clean production pages and sets noindex, follow on query variants while preserving 404 SCR-07 rewrites", async () => {
      process.env.APP_ENV = "production";
      process.env.ALLOW_INDEXING = "true";

      const cleanHome = await proxy(new NextRequest("http://localhost:3000/"));
      expect(cleanHome.headers.get("X-Robots-Tag")).toBeNull();

      const dayQuery = await proxy(
        new NextRequest("http://localhost:3000/lich-thang/2026/12?day=18"),
      );
      expect(dayQuery.headers.get("X-Robots-Tag")).toBe("noindex, follow");

      const categoryQuery = await proxy(
        new NextRequest("http://localhost:3000/ngay-le/2026?category=public-holiday"),
      );
      expect(categoryQuery.headers.get("X-Robots-Tag")).toBe("noindex, follow");

      const invalidDay = await proxy(new NextRequest("http://localhost:3000/lich-ngay/2026-02-31"));
      expect(invalidDay.status).toBe(404);
      expect(invalidDay.headers.get("X-Robots-Tag")).toBe("noindex, nofollow");
      expect(invalidDay.headers.get("x-middleware-rewrite")).toContain(
        "/lich-ngay/trang-thai/invalid-date",
      );

      const oorDay = await proxy(new NextRequest("http://localhost:3000/lich-ngay/1850-01-01"));
      expect(oorDay.status).toBe(404);
      expect(oorDay.headers.get("X-Robots-Tag")).toBe("noindex, nofollow");
      expect(oorDay.headers.get("x-middleware-rewrite")).toContain(
        "/lich-ngay/trang-thai/out-of-range",
      );
    });
  });

  describe("Cache TTL & HomeMidnightSync rollover/offline retry", () => {
    it("caps Cache-Control s-maxage strictly before 00:00:00 Asia/Ho_Chi_Minh", () => {
      // 23:55:00 VN = 16:55:00 UTC -> 300s until midnight -> safe = 298s
      const fiveMinsBefore = new Date("2026-12-18T16:55:00.000Z");
      expect(buildTodayApiCacheControl(fiveMinsBefore)).toBe(
        "public, max-age=0, s-maxage=298, must-revalidate",
      );

      // 23:59:56 VN = 16:59:56 UTC -> 4s remaining (<= 5s threshold) -> no-store
      const fourSecsBefore = new Date("2026-12-18T16:59:56.000Z");
      expect(buildTodayApiCacheControl(fourSecsBefore)).toBe("no-store, must-revalidate");
      expect(buildDateDependentCacheControl(false, fourSecsBefore, 3600)).toBe(
        "no-store, must-revalidate",
      );

      // Historical date -> immutable/long cache
      expect(buildDateDependentCacheControl(true, fourSecsBefore, 3600)).toBe(
        "public, max-age=300, s-maxage=3600, stale-while-revalidate=60",
      );

      expect(computeNextMidnightRetryDelayMs(10_000, 5_000, 250)).toBe(6_750);
      expect(computeNextMidnightRetryDelayMs(1_000, 5_000, 0)).toBe(1_000);
    });

    it("does not lock out HomeMidnightSync on offline failure and refreshes once /today confirms new VN day", async () => {
      const midnightUtc = Date.parse("2026-12-18T17:00:00.000Z");
      let currentNow = midnightUtc - 2000;
      const onRefresh = vi.fn();
      const scheduledRetries: Array<{ delayMs: number; fn: () => void }> = [];

      let failNetwork = true;
      const mockFetch = vi.fn(async () => {
        if (failNetwork) {
          throw new Error("Network offline");
        }
        return new Response(
          JSON.stringify({
            data: { solar: { year: 2026, month: 12, day: 19 } },
          }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        );
      }) as unknown as typeof fetch;

      const coordinator = createMidnightSyncCoordinator({
        initialTodayIso: "2026-12-18",
        nextVnMidnightUtcMs: midnightUtc,
        nowMs: () => currentNow,
        fetchImpl: mockFetch,
        onRefresh,
        scheduleRetry: (delayMs, fn) => {
          scheduledRetries.push({ delayMs, fn });
        },
      });

      // Before midnight -> no-op
      expect(await coordinator.checkAndSync()).toBe("not-crossed");
      expect(coordinator.isRefreshed()).toBe(false);
      expect(onRefresh).not.toHaveBeenCalled();

      // Cross midnight while offline -> fails gracefully, schedules bounded retry, does NOT mark refreshed
      currentNow = midnightUtc + 2000;
      expect(await coordinator.checkAndSync()).toBe("failed");
      expect(coordinator.isRefreshed()).toBe(false);
      expect(coordinator.getRetryAttempts()).toBe(1);
      expect(scheduledRetries).toHaveLength(1);
      expect(onRefresh).not.toHaveBeenCalled();

      // Exhaust auto-retries while still offline -> capped at MAX_MIDNIGHT_AUTO_RETRIES
      for (let i = 0; i < MAX_MIDNIGHT_AUTO_RETRIES + 1; i += 1) {
        await coordinator.checkAndSync();
      }
      expect(coordinator.getRetryAttempts()).toBe(MAX_MIDNIGHT_AUTO_RETRIES);

      // Network recovers and user focuses tab -> succeeds & triggers router.refresh() once
      failNetwork = false;
      expect(await coordinator.checkAndSync()).toBe("refreshed");
      expect(coordinator.isRefreshed()).toBe(true);
      expect(onRefresh).toHaveBeenCalledTimes(1);

      // Subsequent focus/visibility calls are idempotent no-ops
      expect(await coordinator.checkAndSync()).toBe("already-refreshed");
      expect(onRefresh).toHaveBeenCalledTimes(1);

      // SSR render of HomeMidnightSync outputs nothing (zero hydration mismatch)
      expect(
        renderToStaticMarkup(
          <HomeMidnightSync initialTodayIso="2026-12-18" nextVnMidnightUtcMs={midnightUtc} />,
        ),
      ).toBe("");
    });
  });
});

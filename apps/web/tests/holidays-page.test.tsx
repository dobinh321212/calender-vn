import fs from "node:fs";
import path from "node:path";
import type {
  HolidayOccurrence,
  Result,
  RuleRepository,
  RuleSnapshot,
} from "@lich-viet/calendar-engine";
import { NextRequest } from "next/server";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  buildHolidaysBreadcrumbs,
  buildHolidaysFilterPath,
  countHolidaysByCategory,
  filterHolidayOccurrences,
  groupHolidaysByMonth,
  HolidayRouteErrorView,
  HolidaysPageView,
  parseHolidaysFilterQuery,
} from "@/features/holidays";
import { CULTURAL_DISCLAIMER_TEXT } from "@/lib/calendar";
import { resolveHolidaysRobotsMetadata } from "@/lib/seo";
import type * as CalendarServerModule from "@/server/calendar";
import { createCalendarService, type CalendarService } from "@/server/calendar";
import { FileRuleRepository, resolveDefaultCalendarDataDir } from "@/server/db";

const {
  activeServiceHolder,
  createDefaultTestService,
  navigationState,
  mockNotFound,
  mockRedirect,
  NotFoundError,
  RedirectError,
} = vi.hoisted(() => {
  let service: CalendarService | null = null;

  class MockNotFoundError extends Error {
    readonly digest = "NEXT_HTTP_ERROR_FALLBACK;404";
    constructor() {
      super("NEXT_NOT_FOUND");
    }
  }

  class MockRedirectError extends Error {
    readonly url: string;
    constructor(url: string) {
      super(`NEXT_REDIRECT:${url}`);
      this.url = url;
    }
  }

  const navState = {
    pathname: "/ngay-le/2026",
    params: { year: "2026" } as Record<string, string | string[]>,
  };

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
    createDefaultTestService: {
      factory: null as null | (() => CalendarService),
    },
    navigationState: navState,
    NotFoundError: MockNotFoundError,
    RedirectError: MockRedirectError,
    mockNotFound: vi.fn(() => {
      throw new MockNotFoundError();
    }),
    mockRedirect: vi.fn((url: string) => {
      throw new MockRedirectError(url);
    }),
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
  usePathname: () => navigationState.pathname,
  useParams: () => navigationState.params,
  notFound: mockNotFound,
  redirect: mockRedirect,
}));

vi.mock("@/server/calendar", async (importOriginal) => {
  const actual = await importOriginal<typeof CalendarServerModule>();
  return {
    ...actual,
    getHolidaysView: (year: number, options?: CalendarServerModule.HolidaysViewOptions) =>
      activeServiceHolder.current.getHolidaysView(year, options),
    getHolidaysByYear: (year: number, query?: CalendarServerModule.HolidaysYearQuery) =>
      activeServiceHolder.current.getHolidaysByYear(year, query),
    getCalendarMeta: () => activeServiceHolder.current.getCalendarMeta(),
  };
});

import { GET as getHolidaysApiRoute } from "@/app/api/v1/calendar/holidays/[year]/route";
import HolidaysIndexRedirectPage, { dynamic as holidaysIndexDynamic } from "@/app/ngay-le/page";
import HolidaysNotFoundPage from "@/app/ngay-le/[year]/not-found";
import HolidaysYearPage, {
  dynamic as holidaysDetailDynamic,
  generateMetadata,
} from "@/app/ngay-le/[year]/page";
import HolidayStatusRoutePage, {
  generateMetadata as generateStatusMetadata,
} from "@/app/ngay-le/trang-thai/[kind]/page";
import { proxy } from "@/proxy";

const WEB_ROOT = path.resolve(__dirname, "..");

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

createDefaultTestService.factory = () => createServiceForVersion("v2026.2");

describe("SCR-06 Holidays Page SSR, Filters, Overrides & SEO", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-18T10:00:00.000Z"));
    mockNotFound.mockClear();
    mockRedirect.mockClear();
    navigationState.pathname = "/ngay-le/2026";
    navigationState.params = { year: "2026" };
    activeServiceHolder.current = createDefaultTestService.factory!();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllEnvs();
    activeServiceHolder.current = createDefaultTestService.factory!();
  });

  it("redirects /ngay-le with 307 to current Vietnam year /ngay-le/2026 and throws notFound on invalid/out-of-range params", async () => {
    expect(holidaysIndexDynamic).toBe("force-dynamic");
    expect(() => HolidaysIndexRedirectPage()).toThrow(RedirectError);
    expect(mockRedirect).toHaveBeenLastCalledWith("/ngay-le/2026");

    await expect(HolidaysYearPage({ params: Promise.resolve({ year: "1900" }) })).rejects.toThrow(
      NotFoundError,
    );
    await expect(HolidaysYearPage({ params: Promise.resolve({ year: "2101" }) })).rejects.toThrow(
      NotFoundError,
    );
    await expect(HolidaysYearPage({ params: Promise.resolve({ year: "abc" }) })).rejects.toThrow(
      NotFoundError,
    );
  });

  it("renders 2026 (v2026.2) with 9 HolidayOverrides, 2026-08-22 annotate-swap (isOfficialDayOff: false), distinct badges, monthly grouping, and 2-level Breadcrumb", async () => {
    expect(holidaysDetailDynamic).toBe("force-dynamic");

    const viewRes = await activeServiceHolder.current.getHolidaysView(2026);
    expect(viewRes.ok).toBe(true);
    if (!viewRes.ok) return;

    const view2026 = viewRes.data.data;
    expect(view2026.year).toBe(2026);
    expect(view2026.hasOfficialOverrides).toBe(true);

    const officialOverrides = view2026.items.filter(
      (occ) => occ.dateBasis === "official-announcement",
    );
    expect(officialOverrides).toHaveLength(9);

    const swap2026 = view2026.items.find(
      (occ) => occ.solarDate.year === 2026 && occ.solarDate.month === 8 && occ.solarDate.day === 22,
    );
    expect(swap2026).toBeDefined();
    expect(swap2026?.isOfficialDayOff).toBe(false);
    expect(swap2026?.dateBasis).toBe("official-announcement");
    expect(swap2026?.announcementRef).toBe("Thông báo 9441/TB-BNV");

    // Commemorations and traditions never claim isOfficialDayOff: true
    for (const occ of view2026.items) {
      if (occ.category === "commemoration" || occ.category === "tradition") {
        expect(occ.isOfficialDayOff).toBe(false);
      }
      expect(occ.lunarDate.month).toBeGreaterThanOrEqual(1);
      expect(occ.lunarDate.month).toBeLessThanOrEqual(12);
    }

    const params = Promise.resolve({ year: "2026" });
    const metadata = await generateMetadata({ params });
    expect(metadata.title).toBe("Ngày lễ và sự kiện năm 2026 — Lịch Việt");
    expect(metadata.alternates?.canonical).toBe("/ngay-le/2026");

    const element = await HolidaysYearPage({ params });
    const html = renderToStaticMarkup(element);

    // Exactly 1 <h1>
    expect(html.match(/<h1\b/g)).toHaveLength(1);
    expect(html).toContain("Ngày lễ &amp; Sự kiện năm 2026");

    // activeNav="holidays"
    const desktopNavMatch = html.match(/<nav class="lv-desktop-nav"[\s\S]*?<\/nav>/);
    expect(desktopNavMatch?.[0]).toContain('aria-current="page" href="/ngay-le">Ngày lễ</a>');

    // 2-level Breadcrumb + matching BreadcrumbList JSON-LD
    expect(html).toContain('aria-label="Breadcrumb"');
    expect(html).toContain('href="/">Trang chủ</a>');
    expect(html).toContain('aria-current="page">Ngày lễ năm 2026</span>');
    expect(html).toContain('"@type":"BreadcrumbList"');
    expect(html).toContain('"name":"Trang chủ"');
    expect(html).toContain('"name":"Ngày lễ năm 2026"');

    // Filter pills & aria-pressed
    expect(html).toContain('data-lv-filter-category="all"');
    expect(html).toContain('aria-pressed="true"');
    expect(html).toContain('data-lv-filter-category="public-holiday"');
    expect(html).toContain('data-lv-filter-category="commemoration"');
    expect(html).toContain('data-lv-filter-category="tradition"');
    expect(html).toContain('data-lv-holidays-toggle="include-monthly"');

    // Official override banner + internal /gioi-thieu#nguon-du-lieu link (never external icon)
    expect(html).toContain('data-lv-holidays-banner="official-overrides"');
    expect(html).toContain('href="/gioi-thieu#nguon-du-lieu"');
    expect(html).not.toContain('target="_blank"');

    // Distinct badge variants & override provenance
    expect(html).toContain('data-holiday-variant="official-day-off"');
    expect(html).toContain('data-holiday-variant="annotate-swap"');
    expect(html).toContain("Ngày làm việc (Hoán đổi)");
    expect(html).toContain('data-holiday-variant="commemoration"');
    expect(html).toContain('data-holiday-variant="tradition"');
    expect(html).toContain("Thông báo 9441/TB-BNV · Hiệu lực năm 2026");
    expect(html).toContain("Áp dụng cho cán bộ, công chức, viên chức");

    // Month groups in ascending order 1..12 and every item points to /lich-ngay/YYYY-MM-DD
    const monthMatches = Array.from(html.matchAll(/data-lv-holidays-month="(\d+)"/g)).map((m) =>
      Number(m[1]),
    );
    expect(monthMatches.length).toBeGreaterThan(0);
    for (let i = 1; i < monthMatches.length; i += 1) {
      expect(monthMatches[i]!).toBeGreaterThan(monthMatches[i - 1]!);
    }
    expect(html).toContain('href="/lich-ngay/2026-08-22"');
    expect(html).toContain('href="/lich-ngay/2026-02-17"');

    // No mockup leakage or month=13
    expect(html).not.toContain("Minh họa");
    expect(html).not.toContain("tháng 13");
    expect(html).not.toContain("Tháng 13");

    // SourceNote & disclaimer
    expect(html).toContain(CULTURAL_DISCLAIMER_TEXT);
    expect(html).toContain("Phiên bản quy tắc: v2026.2");
  });

  it("filters by ?category=public-holiday, commemoration, tradition and ?includeMonthly=1 (adds 25 monthly observances in solar year 2026)", async () => {
    vi.stubEnv("APP_ENV", "production");
    vi.stubEnv("ALLOW_INDEXING", "true");

    const params = Promise.resolve({ year: "2026" });

    // 1. public-holiday
    const pubSearch = Promise.resolve({ category: "public-holiday" });
    const pubMeta = await generateMetadata({ params, searchParams: pubSearch });
    expect(pubMeta.alternates?.canonical).toBe("/ngay-le/2026");
    expect(pubMeta.robots).toEqual({ index: false, follow: true });

    const pubHtml = renderToStaticMarkup(
      await HolidaysYearPage({ params, searchParams: pubSearch }),
    );
    expect(pubHtml).toContain("Ngày làm việc (Hoán đổi)");
    expect(pubHtml).not.toContain('data-holiday-variant="commemoration"');
    expect(pubHtml).not.toContain('data-holiday-variant="tradition"');

    // 2. commemoration
    const commHtml = renderToStaticMarkup(
      await HolidaysYearPage({
        params,
        searchParams: Promise.resolve({ category: "commemoration" }),
      }),
    );
    expect(commHtml).toContain('data-holiday-variant="commemoration"');
    expect(commHtml).not.toContain('data-holiday-variant="official-day-off"');
    expect(commHtml).not.toContain('data-holiday-variant="tradition"');

    // 3. tradition without includeMonthly vs with includeMonthly=1
    const baseViewRes = await activeServiceHolder.current.getHolidaysView(2026, {
      includeMonthly: false,
    });
    const monthlyViewRes = await activeServiceHolder.current.getHolidaysView(2026, {
      includeMonthly: true,
    });
    expect(baseViewRes.ok).toBe(true);
    expect(monthlyViewRes.ok).toBe(true);
    if (baseViewRes.ok && monthlyViewRes.ok) {
      const monthlyOnly = monthlyViewRes.data.data.items.filter(
        (occ) => occ.significance === "monthly-observance",
      );
      expect(monthlyOnly).toHaveLength(25);
      expect(monthlyViewRes.data.data.items.length).toBe(baseViewRes.data.data.items.length + 25);
    }

    const tradMonthlyHtml = renderToStaticMarkup(
      await HolidaysYearPage({
        params,
        searchParams: Promise.resolve({ category: "tradition", includeMonthly: "1" }),
      }),
    );
    expect(tradMonthlyHtml).toContain('data-holiday-variant="tradition"');
    expect(tradMonthlyHtml).toContain('data-holiday-variant="monthly-observance"');
    expect(tradMonthlyHtml).toContain("checked");
    expect(tradMonthlyHtml).not.toContain('data-holiday-variant="official-day-off"');
    expect(tradMonthlyHtml).not.toContain('data-holiday-variant="commemoration"');
  });

  it("renders 2027 (no HolidayOverride) with dynamic warning banner and zero guessed swaps", async () => {
    const viewRes = await activeServiceHolder.current.getHolidaysView(2027);
    expect(viewRes.ok).toBe(true);
    if (!viewRes.ok) return;

    expect(viewRes.data.data.hasOfficialOverrides).toBe(false);
    expect(
      viewRes.data.data.items.filter((occ) => occ.dateBasis === "official-announcement"),
    ).toHaveLength(0);

    const html = renderToStaticMarkup(
      await HolidaysYearPage({ params: Promise.resolve({ year: "2027" }) }),
    );
    expect(html).toContain('data-lv-holidays-banner="no-official-overrides"');
    expect(html).toContain(
      "Chưa có thông báo chính thức về lịch nghỉ bù / hoán đổi của cơ quan Nhà nước cho năm 2027; hệ thống không tự suy đoán lịch nghỉ.",
    );
    expect(html).not.toContain('data-lv-holidays-banner="official-overrides"');
    expect(html).not.toContain('data-holiday-variant="annotate-swap"');
    expect(html).not.toContain("9441/TB-BNV");
  });

  it("renders leap lunar month occurrences cleanly with '(Tháng nhuận)' and never uses month=13 (year 2025)", async () => {
    const html = renderToStaticMarkup(
      await HolidaysYearPage({
        params: Promise.resolve({ year: "2025" }),
        searchParams: Promise.resolve({ includeMonthly: "1" }),
      }),
    );

    expect(html).toContain("01/06 Âm lịch (Tháng nhuận)");
    expect(html).toContain("15/06 Âm lịch (Tháng nhuận)");
    expect(html).not.toContain("13 Âm lịch");
    expect(html).not.toContain("/13 ");
  });

  it("handles invalid filter query gracefully (200 OK + info banner) and renders empty state when 0 matches", async () => {
    const invalidHtml = renderToStaticMarkup(
      await HolidaysYearPage({
        params: Promise.resolve({ year: "2026" }),
        searchParams: Promise.resolve({ category: "invalid-cat", includeMonthly: "abc" }),
      }),
    );
    expect(invalidHtml).toContain('data-lv-holidays-banner="invalid-filter-query"');
    expect(invalidHtml).toContain("Bộ lọc trên liên kết không hợp lệ");

    const baseRes = await activeServiceHolder.current.getHolidaysView(2026);
    expect(baseRes.ok).toBe(true);
    if (!baseRes.ok) return;

    const emptyView = {
      ...baseRes.data.data,
      items: [] as readonly HolidayOccurrence[],
    };
    const emptyHtml = renderToStaticMarkup(
      <HolidaysPageView
        holidaysView={emptyView}
        vnToday={emptyView.vnToday}
        initialCategory="commemoration"
      />,
    );
    expect(emptyHtml).toContain('data-lv-holidays-state="empty"');
    expect(emptyHtml).toContain("Không có sự kiện thuộc nhóm này trong năm 2026.");
    expect(emptyHtml).toContain("Xem tất cả sự kiện");
  });

  it("disables boundary navigation controls at 1901 and 2100", async () => {
    const html1901 = renderToStaticMarkup(
      await HolidaysYearPage({ params: Promise.resolve({ year: "1901" }) }),
    );
    expect(html1901).toContain(
      'class="lv-date-nav__btn lv-date-nav__btn--prev lv-date-nav__btn--disabled"',
    );
    expect(html1901).not.toContain('href="/ngay-le/1900"');

    const html2100 = renderToStaticMarkup(
      await HolidaysYearPage({ params: Promise.resolve({ year: "2100" }) }),
    );
    expect(html2100).toContain(
      'class="lv-date-nav__btn lv-date-nav__btn--next lv-date-nav__btn--disabled"',
    );
    expect(html2100).not.toContain('href="/ngay-le/2101"');
  });

  it("renders safe DATA_UNAVAILABLE (503) fallback without fabricating holiday data", async () => {
    activeServiceHolder.current = createFailingService();

    const params = Promise.resolve({ year: "2026" });
    const meta = await generateMetadata({ params });
    expect(meta.robots).toEqual({ index: false, follow: false });

    const html = renderToStaticMarkup(await HolidaysYearPage({ params }));
    expect(html).toContain('data-lv-holidays-state="unavailable"');
    expect(html).toContain('role="alert"');
    expect(html).toContain("503 · Tạm thời gián đoạn dữ liệu");
    expect(html).toContain('href="/ngay-le/2026"');
    expect(html).toContain('href="/"><span>Về Hôm nay</span></a>');
    const mainHtml = html.match(/<main[\s\S]*?<\/main>/)?.[0] ?? "";
    expect(mainHtml).not.toContain("Tết Nguyên đán");
    expect(mainHtml).not.toContain("Quốc khánh");

    const directFallbackHtml = renderToStaticMarkup(
      <HolidaysPageView holidaysView={null} vnToday={{ year: 2026, month: 12, day: 18 }} />,
    );
    expect(directFallbackHtml).toContain('data-lv-holidays-state="unavailable"');
  });

  it("enforces selective SEO indexing policy for /ngay-le/YYYY (S12 §5.2)", () => {
    const verifiedRange = { minSolarYear: 1901, maxSolarYear: 2100 };

    expect(
      resolveHolidaysRobotsMetadata({
        year: 2026,
        currentVnYear: 2026,
        verifiedRange,
        hasFilterQuery: false,
        allowIndexing: false,
      }),
    ).toEqual({ index: false, follow: false });

    expect(
      resolveHolidaysRobotsMetadata({
        year: 2026,
        currentVnYear: 2026,
        verifiedRange,
        hasFilterQuery: false,
        allowIndexing: true,
      }),
    ).toEqual({ index: true, follow: true });

    expect(
      resolveHolidaysRobotsMetadata({
        year: 2028,
        currentVnYear: 2026,
        verifiedRange,
        hasFilterQuery: false,
        allowIndexing: true,
      }),
    ).toEqual({ index: true, follow: true });

    expect(
      resolveHolidaysRobotsMetadata({
        year: 2026,
        currentVnYear: 2026,
        verifiedRange,
        hasFilterQuery: true,
        allowIndexing: true,
      }),
    ).toEqual({ index: false, follow: true });

    expect(
      resolveHolidaysRobotsMetadata({
        year: 2029,
        currentVnYear: 2026,
        verifiedRange,
        hasFilterQuery: false,
        allowIndexing: true,
      }),
    ).toEqual({ index: false, follow: true });

    expect(
      resolveHolidaysRobotsMetadata({
        year: 2026,
        currentVnYear: 2026,
        verifiedRange: null,
        hasFilterQuery: false,
        allowIndexing: true,
      }),
    ).toEqual({ index: false, follow: true });
  });

  it("rewrites invalid/malformed/out-of-range /ngay-le/* requests in proxy.ts with HTTP 404 + full SSR status route", async () => {
    expect(
      (await proxy(new NextRequest("http://localhost:3000/ngay-le"))).headers.get(
        "x-middleware-next",
      ),
    ).toBe("1");
    expect(
      (await proxy(new NextRequest("http://localhost:3000/ngay-le/2026"))).headers.get(
        "x-middleware-next",
      ),
    ).toBe("1");

    for (const oorPath of ["/ngay-le/1900", "/ngay-le/2101"]) {
      const res = await proxy(new NextRequest(`http://localhost:3000${oorPath}`));
      expect(res.status).toBe(404);
      expect(res.headers.get("X-Robots-Tag")).toBe("noindex, nofollow");
      expect(res.headers.get("x-middleware-rewrite")).toContain("/ngay-le/trang-thai/out-of-range");
    }

    for (const badPath of [
      "/ngay-le/abc",
      "/ngay-le/26",
      "/ngay-le/20260",
      "/ngay-le/2026/01",
      "/ngay-le/trang-thai/out-of-range",
    ]) {
      const res = await proxy(new NextRequest(`http://localhost:3000${badPath}`));
      expect(res.status).toBe(404);
      expect(res.headers.get("X-Robots-Tag")).toBe("noindex, nofollow");
      expect(res.headers.get("x-middleware-rewrite")).toContain("/ngay-le/trang-thai/invalid-date");
    }

    const oorMeta = await generateStatusMetadata({
      params: Promise.resolve({ kind: "out-of-range" }),
    });
    expect(oorMeta.robots).toEqual({ index: false, follow: false });

    const oorHtml = renderToStaticMarkup(
      await HolidayStatusRoutePage({ params: Promise.resolve({ kind: "out-of-range" }) }),
    );
    expect(oorHtml).toContain("Năm bạn yêu cầu nằm ngoài phạm vi hỗ trợ");
    expect(oorHtml).toContain("1901");
    expect(oorHtml).toContain("2100");
    expect(oorHtml).toContain('href="/ngay-le/2026"><span>Về Ngày lễ năm hiện tại</span></a>');

    const invalidHtml = renderToStaticMarkup(
      await HolidayStatusRoutePage({ params: Promise.resolve({ kind: "invalid-date" }) }),
    );
    expect(invalidHtml).toContain("Năm hoặc đường dẫn ngày lễ không hợp lệ");
    expect(invalidHtml).toContain('href="/"><span>Về Hôm nay</span></a>');

    navigationState.pathname = "/ngay-le/1900";
    navigationState.params = { year: "1900" };
    const nfHtml = renderToStaticMarkup(await HolidaysNotFoundPage());
    expect(nfHtml).toContain('data-lv-error-kind="out-of-range"');

    const directViewHtml = renderToStaticMarkup(
      <HolidayRouteErrorView kind="invalid-date" vnToday={{ year: 2026, month: 12, day: 18 }} />,
    );
    expect(directViewHtml).toContain('data-lv-error-kind="invalid-date"');
  });
});

describe("holidays-filter.ts pure helpers", () => {
  it("parses/builds URL queries, counts categories, and groups ascending by solar month", async () => {
    expect(parseHolidaysFilterQuery(undefined)).toEqual({
      category: "all",
      includeMonthly: false,
      hasFilterQuery: false,
      invalidFilterQuery: false,
    });
    expect(parseHolidaysFilterQuery({ category: "tradition", includeMonthly: "true" })).toEqual({
      category: "tradition",
      includeMonthly: true,
      hasFilterQuery: true,
      invalidFilterQuery: false,
    });
    expect(parseHolidaysFilterQuery({ category: "unknown", includeMonthly: "2" })).toEqual({
      category: "all",
      includeMonthly: false,
      hasFilterQuery: true,
      invalidFilterQuery: true,
    });

    expect(buildHolidaysFilterPath(2026, { category: "all", includeMonthly: false })).toBe(
      "/ngay-le/2026",
    );
    expect(
      buildHolidaysFilterPath(2026, { category: "public-holiday", includeMonthly: true }),
    ).toBe("/ngay-le/2026?category=public-holiday&includeMonthly=1");

    expect(buildHolidaysBreadcrumbs(2026)).toEqual([
      { label: "Trang chủ", href: "/" },
      { label: "Ngày lễ năm 2026" },
    ]);

    const service = createServiceForVersion("v2026.2");
    const res = await service.getHolidaysByYear(2026, { includeMonthly: true });
    expect(res.ok).toBe(true);
    if (!res.ok) return;

    const allWithMonthly = res.data.data.occurrences;
    const countsNoMonthly = countHolidaysByCategory(allWithMonthly, false);
    const countsWithMonthly = countHolidaysByCategory(allWithMonthly, true);
    expect(countsWithMonthly.tradition).toBe(countsNoMonthly.tradition + 25);
    expect(countsWithMonthly.all).toBe(
      countsWithMonthly["public-holiday"] +
        countsWithMonthly.commemoration +
        countsWithMonthly.tradition,
    );

    const filtered = filterHolidayOccurrences(allWithMonthly, {
      category: "public-holiday",
      includeMonthly: false,
    });
    const groups = groupHolidaysByMonth(filtered);
    for (const g of groups) {
      expect(g.label).toBe(`THÁNG ${g.month}`);
      for (let i = 1; i < g.items.length; i += 1) {
        expect(g.items[i]!.solarDate.day).toBeGreaterThanOrEqual(g.items[i - 1]!.solarDate.day);
      }
    }
  });
});

describe("OpenAPI REST Route Handler (/api/v1/calendar/holidays/[year])", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-18T10:00:00.000Z"));
    activeServiceHolder.current = createServiceForVersion("v2026.2");
  });

  afterEach(() => {
    vi.useRealTimers();
    activeServiceHolder.current = createDefaultTestService.factory!();
  });

  it("GET /api/v1/calendar/holidays/2026 returns 200 matching OpenAPI HolidaysYearSuccessResponse", async () => {
    const response = await getHolidaysApiRoute(
      new Request("http://localhost:3000/api/v1/calendar/holidays/2026"),
      { params: Promise.resolve({ year: "2026" }) },
    );

    expect(response.status).toBe(200);
    expect(response.headers.get("X-Robots-Tag")).toBe("noindex, nofollow");
    expect(response.headers.get("X-Request-Id")).toMatch(/^req-/);
    expect(response.headers.get("Cache-Control")).toContain("s-maxage=");

    const body = (await response.json()) as {
      data: {
        year: number;
        occurrences: HolidayOccurrence[];
        hasOfficialOverridesForYear: boolean;
        sources: unknown[];
      };
      meta: { rulesVersion: string; timezone: string; requestId: string };
    };

    expect(body.data.year).toBe(2026);
    expect(body.data.hasOfficialOverridesForYear).toBe(true);
    expect(Array.isArray(body.data.occurrences)).toBe(true);
    expect(Array.isArray(body.data.sources)).toBe(true);
    expect(body.meta.timezone).toBe("Asia/Ho_Chi_Minh");
    expect(body.meta.rulesVersion).toBe("v2026.2");

    // Default includeMonthly=1 per OpenAPI spec
    expect(body.data.occurrences.some((o) => o.significance === "monthly-observance")).toBe(true);

    // Filter with category=public-holiday & includeMonthly=0
    const filteredRes = await getHolidaysApiRoute(
      new Request(
        "http://localhost:3000/api/v1/calendar/holidays/2026?category=public-holiday&includeMonthly=0",
      ),
      { params: Promise.resolve({ year: "2026" }) },
    );
    expect(filteredRes.status).toBe(200);
    const filteredBody = (await filteredRes.json()) as {
      data: { occurrences: HolidayOccurrence[] };
    };
    expect(filteredBody.data.occurrences.length).toBeGreaterThan(0);
    for (const occ of filteredBody.data.occurrences) {
      expect(occ.category).toBe("public-holiday");
      expect(occ.significance).not.toBe("monthly-observance");
    }
  });

  it("GET /api/v1/calendar/holidays/[year] returns 422 for out-of-range, invalid year, bad query params, and 503 on outage", async () => {
    const oor = await getHolidaysApiRoute(
      new Request("http://localhost:3000/api/v1/calendar/holidays/1900"),
      { params: Promise.resolve({ year: "1900" }) },
    );
    expect(oor.status).toBe(422);
    expect(oor.headers.get("X-Robots-Tag")).toBe("noindex, nofollow");
    const oorBody = (await oor.json()) as { error: { code: string } };
    expect(oorBody.error.code).toBe("OUT_OF_SUPPORTED_RANGE");

    const malformed = await getHolidaysApiRoute(
      new Request("http://localhost:3000/api/v1/calendar/holidays/abc"),
      { params: Promise.resolve({ year: "abc" }) },
    );
    expect(malformed.status).toBe(422);
    const malformedBody = (await malformed.json()) as { error: { code: string } };
    expect(malformedBody.error.code).toBe("INVALID_DATE");

    const badCat = await getHolidaysApiRoute(
      new Request("http://localhost:3000/api/v1/calendar/holidays/2026?category=bad"),
      { params: Promise.resolve({ year: "2026" }) },
    );
    expect(badCat.status).toBe(422);
    const badCatBody = (await badCat.json()) as { error: { code: string } };
    expect(badCatBody.error.code).toBe("INVALID_QUERY_PARAM");

    const badMonthly = await getHolidaysApiRoute(
      new Request("http://localhost:3000/api/v1/calendar/holidays/2026?includeMonthly=2"),
      { params: Promise.resolve({ year: "2026" }) },
    );
    expect(badMonthly.status).toBe(422);

    activeServiceHolder.current = createFailingService();
    const unavail = await getHolidaysApiRoute(
      new Request("http://localhost:3000/api/v1/calendar/holidays/2026"),
      { params: Promise.resolve({ year: "2026" }) },
    );
    expect(unavail.status).toBe(503);
  });
});

describe("W12 SCR-06 Responsive CSS & Asset Contract (360–1440px)", () => {
  it("defines 2x2 filter grid on mobile (<640px), single row (>=640px), hidden AST-MOTIF-01 under 768px, and info status banner", () => {
    const globalsCss = fs.readFileSync(path.join(WEB_ROOT, "src/styles/globals.css"), "utf8");

    expect(globalsCss).toMatch(
      /\.lv-holidays-filters\s*\{[^}]*grid-template-columns:\s*repeat\(2,\s*minmax\(0,\s*1fr\)\);/s,
    );
    expect(globalsCss).toMatch(
      /@media\s*\(min-width:\s*640px\)\s*\{\s*\.lv-holidays-filters\s*\{[^}]*display:\s*flex;/s,
    );
    expect(globalsCss).toContain(".lv-holidays-card__motif");
    expect(globalsCss).toContain(".lv-status-banner--info");
    expect(globalsCss).toMatch(/\.lv-motif\s*\{[^}]*display:\s*none;/s);
  });
});

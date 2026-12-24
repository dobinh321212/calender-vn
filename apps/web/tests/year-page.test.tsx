import fs from "node:fs";
import path from "node:path";
import type { Result, RuleRepository, RuleSnapshot } from "@lich-viet/calendar-engine";
import { NextRequest } from "next/server";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { YearHighlightsCard, YearPageView, YearRouteErrorView } from "@/features/year";
import { CULTURAL_DISCLAIMER_TEXT } from "@/lib/calendar";
import { resolveYearRobotsMetadata } from "@/lib/seo";
import type * as CalendarServerModule from "@/server/calendar";
import { createCalendarService, type CalendarService } from "@/server/calendar";
import { FileRuleRepository, resolveDefaultCalendarDataDir } from "@/server/db";

const {
  activeServiceHolder,
  createDefaultTestService,
  navigationState,
  mockNotFound,
  mockRedirect,
  mockGetYearViewSpy,
  mockGetDayInfoBySolarSpy,
  mockGetDayInfoForTodaySpy,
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
    pathname: "/lich-nam/2026",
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
    mockGetYearViewSpy: vi.fn((year: number) => service!.getYearView(year)),
    mockGetDayInfoBySolarSpy: vi.fn((solar: Parameters<CalendarService["getDayInfoBySolar"]>[0]) =>
      service!.getDayInfoBySolar(solar),
    ),
    mockGetDayInfoForTodaySpy: vi.fn(() => service!.getDayInfoForToday()),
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
    getYearView: (year: number) => mockGetYearViewSpy(year),
    getYearOverviewByYear: (year: number) =>
      activeServiceHolder.current.getYearOverviewByYear(year),
    getDayInfoBySolar: (solar: Parameters<CalendarService["getDayInfoBySolar"]>[0]) =>
      mockGetDayInfoBySolarSpy(solar),
    getDayInfoForToday: () => mockGetDayInfoForTodaySpy(),
    getCalendarMeta: () => activeServiceHolder.current.getCalendarMeta(),
  };
});

import { GET as getYearApiRoute } from "@/app/api/v1/calendar/years/[year]/route";
import YearIndexRedirectPage, { dynamic as yearIndexDynamic } from "@/app/lich-nam/page";
import YearNotFoundPage from "@/app/lich-nam/[year]/not-found";
import YearPage, {
  dynamic as yearDetailDynamic,
  generateMetadata,
} from "@/app/lich-nam/[year]/page";
import YearStatusRoutePage, {
  generateMetadata as generateStatusMetadata,
} from "@/app/lich-nam/trang-thai/[kind]/page";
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

function extractMiniMonthSection(html: string, year: number, month: number): string {
  const mm = String(month).padStart(2, "0");
  const marker = `data-lv-mini-month="${year}-${mm}"`;
  const attrIndex = html.indexOf(marker);
  expect(attrIndex).toBeGreaterThan(-1);
  const start = html.lastIndexOf("<section", attrIndex);
  expect(start).toBeGreaterThan(-1);
  const end = html.indexOf("</section>", attrIndex);
  expect(end).toBeGreaterThan(attrIndex);
  return html.slice(start, end);
}

describe("SCR-04 Year Page SSR, Redirects, Leap Years & Zero N+1", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-18T10:00:00.000Z"));
    mockNotFound.mockClear();
    mockRedirect.mockClear();
    mockGetYearViewSpy.mockClear();
    mockGetDayInfoBySolarSpy.mockClear();
    mockGetDayInfoForTodaySpy.mockClear();
    navigationState.pathname = "/lich-nam/2026";
    navigationState.params = { year: "2026" };
    activeServiceHolder.current = createDefaultTestService.factory!();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllEnvs();
    activeServiceHolder.current = createDefaultTestService.factory!();
  });

  it("redirects /lich-nam with 307 to current Vietnam year /lich-nam/2026 and throws notFound on invalid/out-of-range params", async () => {
    expect(yearIndexDynamic).toBe("force-dynamic");
    expect(() => YearIndexRedirectPage()).toThrow(RedirectError);
    expect(mockRedirect).toHaveBeenLastCalledWith("/lich-nam/2026");

    await expect(YearPage({ params: Promise.resolve({ year: "1900" }) })).rejects.toThrow(
      NotFoundError,
    );
    await expect(YearPage({ params: Promise.resolve({ year: "2101" }) })).rejects.toThrow(
      NotFoundError,
    );
    await expect(YearPage({ params: Promise.resolve({ year: "abc" }) })).rejects.toThrow(
      NotFoundError,
    );
  });

  it("renders common year 2026 with 12 months, 365 days, 12 month links (0 day links/buttons), today/current month, T7 non-red, and zero N+1", async () => {
    expect(yearDetailDynamic).toBe("force-dynamic");

    const params = Promise.resolve({ year: "2026" });
    const metadata = await generateMetadata({ params });
    expect(metadata.title).toBe(
      "Lịch năm 2026 (Năm thường · 365 ngày) — Tổng quan 12 tháng Âm Dương — Lịch Việt",
    );
    expect(metadata.alternates?.canonical).toBe("/lich-nam/2026");

    const element = await YearPage({ params });
    const html = renderToStaticMarkup(element);

    // Zero N+1 verification: only 1 getYearView call and 0 getDayInfo calls
    expect(mockGetYearViewSpy).toHaveBeenCalledTimes(1);
    expect(mockGetYearViewSpy).toHaveBeenCalledWith(2026);
    expect(mockGetDayInfoBySolarSpy).not.toHaveBeenCalled();
    expect(mockGetDayInfoForTodaySpy).not.toHaveBeenCalled();

    // Exactly 1 <h1>
    expect(html.match(/<h1\b/g)).toHaveLength(1);
    expect(html).toContain("Lịch năm 2026");
    expect(html).toContain("Năm thường · 365 ngày");
    expect(html).toContain('data-lv-year-leap="false"');

    // activeNav="year"
    const desktopNavMatch = html.match(/<nav class="lv-desktop-nav"[\s\S]*?<\/nav>/);
    expect(desktopNavMatch?.[0]).toContain(
      'aria-current="page" href="/lich-nam/2026">Lịch năm</a>',
    );

    // 2-level Breadcrumb + matching BreadcrumbList JSON-LD
    expect(html).toContain('aria-label="Breadcrumb"');
    expect(html).toContain('href="/">Trang chủ</a>');
    expect(html).toContain('aria-current="page">Lịch năm 2026</span>');
    expect(html).toContain('"@type":"BreadcrumbList"');
    expect(html).toContain('"name":"Trang chủ"');
    expect(html).toContain('"name":"Lịch năm 2026"');

    // All 12 months rendered sequentially (1..12) with 12 links inside .lv-year-grid and 0 buttons
    const gridStart = html.indexOf('data-lv-year-grid="2026"');
    const legendStart = html.indexOf('aria-label="Chú giải ký hiệu lịch năm"');
    expect(gridStart).toBeGreaterThan(-1);
    expect(legendStart).toBeGreaterThan(gridStart);
    const gridHtml = html.slice(gridStart, legendStart);

    expect(gridHtml.match(/data-lv-mini-month="2026-\d{2}"/g)).toHaveLength(12);
    expect(gridHtml.match(/<a /g)).toHaveLength(12);
    expect(gridHtml).not.toContain("<button");

    for (let m = 1; m <= 12; m += 1) {
      const mm = String(m).padStart(2, "0");
      expect(gridHtml).toContain(`data-lv-mini-month="2026-${mm}"`);
      expect(gridHtml).toContain(`href="/lich-thang/2026/${mm}"`);
    }

    // Feb 2026 has 28 days (no 29)
    const feb2026 = extractMiniMonthSection(html, 2026, 2);
    expect(feb2026).toContain(">28<");
    expect(feb2026).not.toContain(">29<");

    // Current Vietnam month (12/2026) & today (18/12/2026) highlighted
    const dec2026 = extractMiniMonthSection(html, 2026, 12);
    expect(dec2026).toContain("lv-mini-month--current");
    expect(dec2026).toContain("Tháng này");
    expect(dec2026).toContain("(Hôm nay)");

    // T7 never styled red; only CN has --weekend (12 months * 1 CN header = 12)
    expect(gridHtml.match(/lv-mini-month__weekday--weekend/g)).toHaveLength(12);
    expect(gridHtml).toContain('<span class="lv-mini-month__weekday">T7</span>');
    expect(gridHtml).not.toContain('lv-mini-month__weekday--weekend">T7');

    // Legend & Highlights & Disclaimer
    expect(html).toContain("Chú giải:");
    expect(html).toContain("Ngày lễ và sự kiện nổi bật năm 2026");
    expect(html).toContain('href="/ngay-le/2026"');
    expect(html).toContain(CULTURAL_DISCLAIMER_TEXT);
    expect(html).toContain("Phiên bản quy tắc: v2026.2");
    expect(html).not.toContain("Minh họa");
  });

  it("renders leap years (2024, 2000) with Feb 29 (366 days) and century non-leap year 2100 with Feb 28 (365 days)", async () => {
    // 2024 leap year
    const meta2024 = await generateMetadata({ params: Promise.resolve({ year: "2024" }) });
    expect(meta2024.title).toContain("Năm nhuận · 366 ngày");
    const html2024 = renderToStaticMarkup(
      await YearPage({ params: Promise.resolve({ year: "2024" }) }),
    );
    expect(html2024).toContain("Năm nhuận dương lịch · 366 ngày");
    expect(html2024).toContain('data-lv-year-leap="true"');
    const feb2024 = extractMiniMonthSection(html2024, 2024, 2);
    expect(feb2024).toContain(">29<");

    // 2000 century leap year (divisible by 400)
    const html2000 = renderToStaticMarkup(
      await YearPage({ params: Promise.resolve({ year: "2000" }) }),
    );
    expect(html2000).toContain("Năm nhuận dương lịch · 366 ngày");
    const feb2000 = extractMiniMonthSection(html2000, 2000, 2);
    expect(feb2000).toContain(">29<");

    // 2100 century non-leap year + upper boundary (maxSolarYear = 2100)
    const meta2100 = await generateMetadata({ params: Promise.resolve({ year: "2100" }) });
    expect(meta2100.title).toContain("Năm thường · 365 ngày");
    const html2100 = renderToStaticMarkup(
      await YearPage({ params: Promise.resolve({ year: "2100" }) }),
    );
    expect(html2100).toContain("Năm thường · 365 ngày");
    expect(html2100).toContain(
      'class="lv-date-nav__btn lv-date-nav__btn--next lv-date-nav__btn--disabled"',
    );
    expect(html2100).not.toContain('href="/lich-nam/2101"');
    const feb2100 = extractMiniMonthSection(html2100, 2100, 2);
    expect(feb2100).toContain(">28<");
    expect(feb2100).not.toContain(">29<");

    // 1901 lower boundary (minSolarYear = 1901)
    const html1901 = renderToStaticMarkup(
      await YearPage({ params: Promise.resolve({ year: "1901" }) }),
    );
    expect(html1901).toContain(
      'class="lv-date-nav__btn lv-date-nav__btn--prev lv-date-nav__btn--disabled"',
    );
    expect(html1901).not.toContain('href="/lich-nam/1900"');
  });

  it("verifies total 365/366 day cells in getYearView without calling getDayInfo", async () => {
    const fileRepo = new FileRuleRepository(resolveDefaultCalendarDataDir());
    const service = createCalendarService({
      repository: fileRepo,
      nowProvider: () => new Date("2026-12-18T10:00:00.000Z"),
    });

    const y2026 = await service.getYearView(2026);
    expect(y2026.ok).toBe(true);
    if (y2026.ok) {
      const total2026 = y2026.data.data.overview.months.reduce((sum, m) => sum + m.daysInMonth, 0);
      expect(total2026).toBe(365);
      expect(y2026.data.data.overview.months).toHaveLength(12);
      expect(y2026.data.data.supportedRange).toEqual({ minSolarYear: 1901, maxSolarYear: 2100 });
    }

    const y2024 = await service.getYearView(2024);
    expect(y2024.ok).toBe(true);
    if (y2024.ok) {
      const total2024 = y2024.data.data.overview.months.reduce((sum, m) => sum + m.daysInMonth, 0);
      expect(total2024).toBe(366);
    }
  });

  it("renders YearHighlightsCard with HolidayBadge, day links, /ngay-le/YYYY CTA, and empty state", async () => {
    const res = await activeServiceHolder.current.getYearView(2026);
    expect(res.ok).toBe(true);
    if (!res.ok) return;

    const highlightsHtml = renderToStaticMarkup(
      <YearHighlightsCard
        year={2026}
        majorHolidays={res.data.data.overview.majorHolidays}
        todaySolar={{ year: 2026, month: 12, day: 18 }}
      />,
    );

    expect(highlightsHtml).toContain("Ngày lễ và sự kiện nổi bật năm 2026");
    expect(highlightsHtml).toContain('href="/ngay-le/2026"');
    expect(highlightsHtml).toContain("Xem toàn bộ ngày lễ năm 2026");
    expect(highlightsHtml).toContain('href="/lich-ngay/2026-01-01"');
    expect(highlightsHtml).toContain("lv-holiday-badge");

    const emptyHtml = renderToStaticMarkup(
      <YearHighlightsCard
        year={2026}
        majorHolidays={[]}
        todaySolar={{ year: 2026, month: 12, day: 18 }}
      />,
    );
    expect(emptyHtml).toContain("Chưa có ngày lễ nổi bật trong danh sách công bố cho năm này.");
    expect(emptyHtml).toContain('href="/ngay-le/2026"');
  });

  it("renders safe DATA_UNAVAILABLE (503) fallback without fabricating lunar or holiday data", async () => {
    activeServiceHolder.current = createFailingService();

    const params = Promise.resolve({ year: "2026" });
    const meta = await generateMetadata({ params });
    expect(meta.robots).toEqual({ index: false, follow: false });

    const html = renderToStaticMarkup(await YearPage({ params }));
    expect(html).toContain('data-lv-year-state="unavailable"');
    expect(html).toContain('role="alert"');
    expect(html).toContain("503 · Tạm thời gián đoạn dữ liệu");
    expect(html).toContain('href="/lich-nam/2026"');
    expect(html).toContain('href="/"><span>Về Hôm nay</span></a>');
    const mainHtml = html.match(/<main[\s\S]*?<\/main>/)?.[0] ?? "";
    expect(mainHtml).not.toContain("Âm lịch");
    expect(mainHtml).not.toContain("Tết Nguyên đán");

    const directFallbackHtml = renderToStaticMarkup(
      <YearPageView yearView={null} vnToday={{ year: 2026, month: 12, day: 18 }} />,
    );
    expect(directFallbackHtml).toContain('data-lv-year-state="unavailable"');
  });

  it("enforces selective SEO indexing policy for /lich-nam/YYYY (S12 §5.2)", () => {
    const verifiedRange = { minSolarYear: 1901, maxSolarYear: 2100 };

    expect(
      resolveYearRobotsMetadata({
        year: 2026,
        currentVnYear: 2026,
        verifiedRange,
        allowIndexing: false,
      }),
    ).toEqual({ index: false, follow: false });

    expect(
      resolveYearRobotsMetadata({
        year: 2025,
        currentVnYear: 2026,
        verifiedRange,
        allowIndexing: true,
      }),
    ).toEqual({ index: true, follow: true });

    expect(
      resolveYearRobotsMetadata({
        year: 2028,
        currentVnYear: 2026,
        verifiedRange,
        allowIndexing: true,
      }),
    ).toEqual({ index: true, follow: true });

    expect(
      resolveYearRobotsMetadata({
        year: 2029,
        currentVnYear: 2026,
        verifiedRange,
        allowIndexing: true,
      }),
    ).toEqual({ index: false, follow: true });

    expect(
      resolveYearRobotsMetadata({
        year: 2026,
        currentVnYear: 2026,
        verifiedRange: null,
        allowIndexing: true,
      }),
    ).toEqual({ index: false, follow: true });
  });

  it("rewrites invalid/malformed/out-of-range /lich-nam/* requests in proxy.ts with HTTP 404 + full SSR status route", async () => {
    expect(
      (await proxy(new NextRequest("http://localhost:3000/lich-nam/2026"))).headers.get(
        "x-middleware-next",
      ),
    ).toBe("1");

    // Out-of-range (1900 century non-leap & 2101) -> 404 rewrite to /lich-nam/trang-thai/out-of-range
    for (const oorPath of ["/lich-nam/1900", "/lich-nam/2101"]) {
      const res = await proxy(new NextRequest(`http://localhost:3000${oorPath}`));
      expect(res.status).toBe(404);
      expect(res.headers.get("X-Robots-Tag")).toBe("noindex, nofollow");
      expect(res.headers.get("x-middleware-rewrite")).toContain(
        "/lich-nam/trang-thai/out-of-range",
      );
    }

    // Invalid / malformed / extra segment / direct trang-thai -> 404 rewrite to invalid-date
    for (const badPath of [
      "/lich-nam/abc",
      "/lich-nam/26",
      "/lich-nam/20260",
      "/lich-nam/2026/01",
      "/lich-nam/trang-thai/out-of-range",
    ]) {
      const res = await proxy(new NextRequest(`http://localhost:3000${badPath}`));
      expect(res.status).toBe(404);
      expect(res.headers.get("X-Robots-Tag")).toBe("noindex, nofollow");
      expect(res.headers.get("x-middleware-rewrite")).toContain(
        "/lich-nam/trang-thai/invalid-date",
      );
    }

    const oorMeta = await generateStatusMetadata({
      params: Promise.resolve({ kind: "out-of-range" }),
    });
    expect(oorMeta.robots).toEqual({ index: false, follow: false });

    const oorHtml = renderToStaticMarkup(
      await YearStatusRoutePage({ params: Promise.resolve({ kind: "out-of-range" }) }),
    );
    expect(oorHtml).toContain("Năm bạn yêu cầu nằm ngoài phạm vi hỗ trợ");
    expect(oorHtml).toContain("1901");
    expect(oorHtml).toContain("2100");
    expect(oorHtml).toContain('href="/lich-nam/2026"><span>Về Lịch năm hiện tại</span></a>');

    const invalidHtml = renderToStaticMarkup(
      await YearStatusRoutePage({ params: Promise.resolve({ kind: "invalid-date" }) }),
    );
    expect(invalidHtml).toContain("Năm hoặc đường dẫn không hợp lệ");
    expect(invalidHtml).toContain('href="/"><span>Về Hôm nay</span></a>');

    navigationState.pathname = "/lich-nam/1900";
    navigationState.params = { year: "1900" };
    const nfHtml = renderToStaticMarkup(await YearNotFoundPage());
    expect(nfHtml).toContain('data-lv-error-kind="out-of-range"');

    const directViewHtml = renderToStaticMarkup(
      <YearRouteErrorView kind="invalid-date" vnToday={{ year: 2026, month: 12, day: 18 }} />,
    );
    expect(directViewHtml).toContain('data-lv-error-kind="invalid-date"');
  });
});

describe("OpenAPI REST Route Handler (/api/v1/calendar/years/[year])", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-18T10:00:00.000Z"));
    activeServiceHolder.current = createServiceForVersion("v2026.2");
  });

  afterEach(() => {
    vi.useRealTimers();
    activeServiceHolder.current = createDefaultTestService.factory!();
  });

  it("GET /api/v1/calendar/years/2026 returns 200 matching OpenAPI YearOverviewSuccessResponse", async () => {
    const response = await getYearApiRoute(
      new Request("http://localhost:3000/api/v1/calendar/years/2026"),
      { params: Promise.resolve({ year: "2026" }) },
    );

    expect(response.status).toBe(200);
    expect(response.headers.get("X-Robots-Tag")).toBe("noindex, nofollow");
    expect(response.headers.get("X-Request-Id")).toMatch(/^req-/);
    expect(response.headers.get("Cache-Control")).toContain("s-maxage=");

    const body = (await response.json()) as {
      data: {
        year: number;
        isSolarLeapYear: boolean;
        months: unknown[];
        majorHolidays: unknown[];
        rulesVersion: string;
        todaySolar?: unknown;
        isCurrentYear?: unknown;
      };
      meta: { rulesVersion: string; timezone: string; requestId: string };
    };

    expect(body.data.year).toBe(2026);
    expect(body.data.isSolarLeapYear).toBe(false);
    expect(body.data.months).toHaveLength(12);
    expect(Array.isArray(body.data.majorHolidays)).toBe(true);
    expect(body.data.rulesVersion).toBe("v2026.2");
    expect(body.data.todaySolar).toBeUndefined();
    expect(body.data.isCurrentYear).toBeUndefined();
    expect(body.meta.timezone).toBe("Asia/Ho_Chi_Minh");
    expect(body.meta.rulesVersion).toBe("v2026.2");
  });

  it("GET /api/v1/calendar/years/[year] returns 422 for 1900 / 2101 / abc and 503 on outage", async () => {
    const oor = await getYearApiRoute(
      new Request("http://localhost:3000/api/v1/calendar/years/1900"),
      { params: Promise.resolve({ year: "1900" }) },
    );
    expect(oor.status).toBe(422);
    expect(oor.headers.get("X-Robots-Tag")).toBe("noindex, nofollow");

    const oorHigh = await getYearApiRoute(
      new Request("http://localhost:3000/api/v1/calendar/years/2101"),
      { params: Promise.resolve({ year: "2101" }) },
    );
    expect(oorHigh.status).toBe(422);

    const malformed = await getYearApiRoute(
      new Request("http://localhost:3000/api/v1/calendar/years/abc"),
      { params: Promise.resolve({ year: "abc" }) },
    );
    expect(malformed.status).toBe(422);

    activeServiceHolder.current = createFailingService();
    const unavail = await getYearApiRoute(
      new Request("http://localhost:3000/api/v1/calendar/years/2026"),
      { params: Promise.resolve({ year: "2026" }) },
    );
    expect(unavail.status).toBe(503);
  });
});

describe("W09/Q05 SCR-04 Responsive CSS Contract (360–1440px per responsive-a11y.md §3.2)", () => {
  it("defines 1-col (<385px / 360px), 2-col (>=385px / 390px), 3-col (>=768px), 4x3 desktop (>=1024px) grid and hidden AST-MOTIF-01 under 768px", () => {
    const globalsCss = fs.readFileSync(path.join(WEB_ROOT, "src/styles/globals.css"), "utf8");

    expect(globalsCss).toMatch(
      /\.lv-year-grid\s*\{[^}]*grid-template-columns:\s*minmax\(0,\s*1fr\);[^}]*min-width:\s*0;/s,
    );
    expect(globalsCss).toMatch(
      /@media\s*\(min-width:\s*385px\)\s*\{\s*\.lv-year-grid\s*\{[^}]*grid-template-columns:\s*repeat\(2,\s*minmax\(0,\s*1fr\)\);/s,
    );
    expect(globalsCss).toMatch(
      /@media\s*\(min-width:\s*768px\)\s*\{\s*\.lv-year-grid\s*\{[^}]*grid-template-columns:\s*repeat\(3,\s*minmax\(0,\s*1fr\)\);/s,
    );
    expect(globalsCss).toMatch(
      /@media\s*\(min-width:\s*1024px\)\s*\{\s*\.lv-year-grid\s*\{[^}]*grid-template-columns:\s*repeat\(4,\s*minmax\(0,\s*1fr\)\);/s,
    );
    expect(globalsCss).toContain(".lv-year-overview__motif");
    expect(globalsCss).toContain(".lv-year-highlights");
    expect(globalsCss).toMatch(/\.lv-motif\s*\{[^}]*display:\s*none;/s);
  });
});

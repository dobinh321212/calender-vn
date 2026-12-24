import fs from "node:fs";
import path from "node:path";
import type { Result, RuleRepository, RuleSnapshot } from "@lich-viet/calendar-engine";
import { NextRequest } from "next/server";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { MonthPageView, MonthRouteErrorView } from "@/features/month";
import { CULTURAL_DISCLAIMER_TEXT } from "@/lib/calendar";
import { resolveMonthRobotsMetadata } from "@/lib/seo";
import type * as CalendarServerModule from "@/server/calendar";
import { createCalendarService, type CalendarService } from "@/server/calendar";
import { FileRuleRepository, resolveDefaultCalendarDataDir } from "@/server/db";

const {
  activeServiceHolder,
  createDefaultTestService,
  navigationState,
  mockNotFound,
  mockRedirect,
  mockPermanentRedirect,
  NotFoundError,
  RedirectError,
  PermanentRedirectError,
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

  class MockPermanentRedirectError extends Error {
    readonly url: string;
    constructor(url: string) {
      super(`NEXT_PERMANENT_REDIRECT:${url}`);
      this.url = url;
    }
  }

  const navState = {
    pathname: "/lich-thang/2026/12",
    params: { year: "2026", month: "12" } as Record<string, string | string[]>,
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
    PermanentRedirectError: MockPermanentRedirectError,
    mockNotFound: vi.fn(() => {
      throw new MockNotFoundError();
    }),
    mockRedirect: vi.fn((url: string) => {
      throw new MockRedirectError(url);
    }),
    mockPermanentRedirect: vi.fn((url: string) => {
      throw new MockPermanentRedirectError(url);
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
  permanentRedirect: mockPermanentRedirect,
}));

vi.mock("@/server/calendar", async (importOriginal) => {
  const actual = await importOriginal<typeof CalendarServerModule>();
  return {
    ...actual,
    getMonthView: (year: number, month: number, selectedDayInput?: number | null) =>
      activeServiceHolder.current.getMonthView(year, month, selectedDayInput),
    getMonthGridBySolar: (year: number, month: number) =>
      activeServiceHolder.current.getMonthGridBySolar(year, month),
    getDayInfoBySolar: (solar: Parameters<CalendarService["getDayInfoBySolar"]>[0]) =>
      activeServiceHolder.current.getDayInfoBySolar(solar),
    getCalendarMeta: () => activeServiceHolder.current.getCalendarMeta(),
  };
});

import { GET as getDayApiRoute } from "@/app/api/v1/calendar/days/[date]/route";
import { GET as getMonthApiRoute } from "@/app/api/v1/calendar/months/[year]/[month]/route";
import MonthIndexRedirectPage, { dynamic as monthIndexDynamic } from "@/app/lich-thang/page";
import MonthYearShortcutPage from "@/app/lich-thang/[year]/page";
import MonthNotFoundPage from "@/app/lich-thang/[year]/[month]/not-found";
import MonthPage, {
  dynamic as monthDetailDynamic,
  generateMetadata,
} from "@/app/lich-thang/[year]/[month]/page";
import MonthStatusRoutePage, {
  generateMetadata as generateStatusMetadata,
} from "@/app/lich-thang/trang-thai/[kind]/page";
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

describe("SCR-03 Month Page SSR, Redirects, Query ?day=DD & SEO", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-18T10:00:00.000Z"));
    mockNotFound.mockClear();
    mockRedirect.mockClear();
    mockPermanentRedirect.mockClear();
    navigationState.pathname = "/lich-thang/2026/12";
    navigationState.params = { year: "2026", month: "12" };
    activeServiceHolder.current = createDefaultTestService.factory!();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllEnvs();
    activeServiceHolder.current = createDefaultTestService.factory!();
  });

  it("redirects /lich-thang with 307 to current Vietnam month and /lich-thang/YYYY with 307 to YYYY/01", async () => {
    expect(monthIndexDynamic).toBe("force-dynamic");

    expect(() => MonthIndexRedirectPage()).toThrow(RedirectError);
    expect(mockRedirect).toHaveBeenLastCalledWith("/lich-thang/2026/12");

    mockRedirect.mockClear();
    await expect(
      MonthYearShortcutPage({ params: Promise.resolve({ year: "2026" }) }),
    ).rejects.toThrow(RedirectError);
    expect(mockRedirect).toHaveBeenLastCalledWith("/lich-thang/2026/01");

    await expect(
      MonthYearShortcutPage({ params: Promise.resolve({ year: "1900" }) }),
    ).rejects.toThrow(NotFoundError);
    await expect(
      MonthPage({ params: Promise.resolve({ year: "2026", month: "13" }) }),
    ).rejects.toThrow(NotFoundError);
  });

  it("issues 308 permanentRedirect for unpadded month /lich-thang/2026/3 (preserving valid ?day= and dropping invalid ?day=)", async () => {
    await expect(
      MonthPage({ params: Promise.resolve({ year: "2026", month: "3" }) }),
    ).rejects.toThrow(PermanentRedirectError);
    expect(mockPermanentRedirect).toHaveBeenLastCalledWith("/lich-thang/2026/03");

    mockPermanentRedirect.mockClear();
    await expect(
      MonthPage({
        params: Promise.resolve({ year: "2026", month: "3" }),
        searchParams: Promise.resolve({ day: "5" }),
      }),
    ).rejects.toThrow(PermanentRedirectError);
    expect(mockPermanentRedirect).toHaveBeenLastCalledWith("/lich-thang/2026/03?day=05");

    mockPermanentRedirect.mockClear();
    await expect(
      MonthPage({
        params: Promise.resolve({ year: "2026", month: "2" }),
        searchParams: Promise.resolve({ day: "31" }),
      }),
    ).rejects.toThrow(PermanentRedirectError);
    expect(mockPermanentRedirect).toHaveBeenLastCalledWith("/lich-thang/2026/02");
  });

  it("renders current Vietnam month /lich-thang/2026/12 with Today+Selected on 18, 7x6 grid, activeNav=month, 3-level Breadcrumb, 1 <h1>, T7 non-red, and EventsInMonth", async () => {
    expect(monthDetailDynamic).toBe("force-dynamic");

    const params = Promise.resolve({ year: "2026", month: "12" });
    const metadata = await generateMetadata({ params });
    expect(metadata.title).toBe("Lịch tháng 12 năm 2026 (Âm Dương) — Lịch Việt");
    expect(metadata.alternates?.canonical).toBe("/lich-thang/2026/12");

    const element = await MonthPage({ params });
    const html = renderToStaticMarkup(element);

    // Exactly 1 <h1>
    expect(html.match(/<h1\b/g)).toHaveLength(1);
    expect(html).toContain("Lịch tháng 12 năm 2026");

    // activeNav="month": desktop nav link for Lịch tháng has aria-current="page"
    const desktopNavMatch = html.match(/<nav class="lv-desktop-nav"[\s\S]*?<\/nav>/);
    expect(desktopNavMatch?.[0]).toContain(
      'aria-current="page" href="/lich-thang/2026/12">Lịch tháng</a>',
    );

    // 3-level Breadcrumb + matching BreadcrumbList JSON-LD
    expect(html).toContain('aria-label="Breadcrumb"');
    expect(html).toContain('href="/">Trang chủ</a>');
    expect(html).toContain('href="/lich-nam/2026">Lịch năm 2026</a>');
    expect(html).toContain('aria-current="page">Tháng 12/2026</span>');
    expect(html).toContain('"@type":"BreadcrumbList"');
    expect(html).toContain('"name":"Lịch năm 2026"');
    expect(html).toContain('"name":"Tháng 12/2026"');

    // 7 columns x 6 rows = 42 cells
    expect(html.match(/role="gridcell"/g)).toHaveLength(42);
    expect(html).toContain('aria-rowcount="6"');

    // Saturday T7 is NEVER styled as weekend; ONLY CN is weekend
    expect(html).toContain('aria-label="Thứ Bảy" class="lv-grid__weekday"');
    expect(html).toContain(
      'aria-label="Chủ Nhật" class="lv-grid__weekday lv-grid__weekday--weekend"',
    );
    // 2026-12-19 is Saturday -> must NOT have --weekend class
    expect(html).not.toMatch(/lv-cell__solar--weekend[^>]*>19</);

    // Today + Selected combined state on 2026-12-18
    expect(html).toMatch(/data-lv-cell-state="today-selected"[^>]*data-lv-date="2026-12-18"/);
    expect(html).toContain('data-lv-selected-iso="2026-12-18"');
    expect(html).toContain('href="/lich-ngay/2026-12-18"');

    // Real events in Dec 2026, never fake mockup Giáng sinh / Minh họa
    expect(html).toContain("Sự kiện trong tháng 12/2026");
    expect(html).toContain("Ngày thành lập Quân đội nhân dân Việt Nam");
    expect(html).not.toContain("Giáng sinh");
    expect(html).not.toContain("Minh họa");

    // SourceNote & Disclaimer
    expect(html).toContain(CULTURAL_DISCLAIMER_TEXT);
    expect(html).toContain("Phiên bản quy tắc: v2026.2");
  });

  it("distinguishes Today (18) vs Selected (25) when ?day=25 is provided, and marks canonical + noindex, follow", async () => {
    vi.stubEnv("APP_ENV", "production");
    vi.stubEnv("ALLOW_INDEXING", "true");

    const params = Promise.resolve({ year: "2026", month: "12" });
    const searchParams = Promise.resolve({ day: "25" });

    const metadata = await generateMetadata({ params, searchParams });
    expect(metadata.alternates?.canonical).toBe("/lich-thang/2026/12");
    expect(metadata.robots).toEqual({ index: false, follow: true });

    const html = renderToStaticMarkup(await MonthPage({ params, searchParams }));
    expect(html).toMatch(/data-lv-cell-state="today"[^>]*data-lv-date="2026-12-18"/);
    expect(html).toMatch(/data-lv-cell-state="selected"[^>]*data-lv-date="2026-12-25"/);
    expect(html).toContain('data-lv-selected-iso="2026-12-25"');
    expect(html).toContain('href="/lich-ngay/2026-12-25"');
    expect(html).not.toContain('data-lv-month-banner="invalid-day-query"');
  });

  it("handles ?day=31 on Feb 2026 with invalidDayQuery warning banner and safe default fallback (no clamping to 28)", async () => {
    const params = Promise.resolve({ year: "2026", month: "02" });
    const searchParams = Promise.resolve({ day: "31" });

    const html = renderToStaticMarkup(await MonthPage({ params, searchParams }));
    expect(html).toContain('data-lv-month-banner="invalid-day-query"');
    expect(html).toContain(
      "Ngày trên liên kết không tồn tại trong tháng này; đang hiển thị ngày mặc định.",
    );
    // Non-current month defaults to day 1 (never normalized to 28)
    expect(html).toContain('data-lv-selected-iso="2026-02-01"');
    expect(html).toMatch(/data-lv-cell-state="selected"[^>]*data-lv-date="2026-02-01"/);
  });

  it("renders leap lunar month 2025/07 (solar 2025-07-25 = Mùng 1 tháng 6 nhuận) with 'nhuận' and forbids month=13", async () => {
    const params = Promise.resolve({ year: "2025", month: "07" });
    const searchParams = Promise.resolve({ day: "25" });

    const html = renderToStaticMarkup(await MonthPage({ params, searchParams }));
    expect(html).toContain("Lịch tháng 07 năm 2025");
    expect(html).toContain("1/06 N");
    expect(html).toContain("Tháng nhuận");
    expect(html).toContain("Ngày 01 tháng 06 nhuận năm 2025");
    expect(html).not.toContain("tháng 13");
    expect(html).not.toContain("Tháng 13");
  });

  it("disables boundary controls and out-of-range adjacent cells at 1901/01 and 2100/12", async () => {
    const minHtml = renderToStaticMarkup(
      await MonthPage({ params: Promise.resolve({ year: "1901", month: "01" }) }),
    );
    expect(minHtml).toContain(
      'class="lv-date-nav__btn lv-date-nav__btn--prev lv-date-nav__btn--disabled"',
    );
    expect(minHtml).toContain('data-lv-cell-state="boundary-disabled"');
    expect(minHtml).not.toContain('href="/lich-thang/1900/12');

    const maxHtml = renderToStaticMarkup(
      await MonthPage({ params: Promise.resolve({ year: "2100", month: "12" }) }),
    );
    expect(maxHtml).toContain(
      'class="lv-date-nav__btn lv-date-nav__btn--next lv-date-nav__btn--disabled"',
    );
    expect(maxHtml).toContain('data-lv-cell-state="boundary-disabled"');
    expect(maxHtml).not.toContain('href="/lich-thang/2101/01');
  });

  it("renders v2026.1 (FR-07 unavailable) cleanly while keeping core lunar & events intact", async () => {
    activeServiceHolder.current = createServiceForVersion("v2026.1");

    const html = renderToStaticMarkup(
      await MonthPage({ params: Promise.resolve({ year: "2026", month: "12" }) }),
    );
    expect(html).toContain("Lịch tháng 12 năm 2026");
    expect(html).toContain("Chưa xác minh");
    expect(html).toContain('href="/gioi-thieu#van-hoa"');
    expect(html).toContain("Ngày thành lập Quân đội nhân dân Việt Nam");
    expect(html).toContain("Phiên bản quy tắc: v2026.1");
  });

  it("renders safe DATA_UNAVAILABLE (503) fallback without fabricating lunar or cultural data", async () => {
    activeServiceHolder.current = createFailingService();

    const params = Promise.resolve({ year: "2026", month: "12" });
    const meta = await generateMetadata({ params });
    expect(meta.robots).toEqual({ index: false, follow: false });

    const html = renderToStaticMarkup(await MonthPage({ params }));
    expect(html).toContain('data-lv-month-state="unavailable"');
    expect(html).toContain('role="alert"');
    expect(html).toContain("503 · Tạm thời gián đoạn dữ liệu");
    expect(html).toContain('href="/lich-thang/2026/12"');
    expect(html).toContain('href="/"><span>Về Hôm nay</span></a>');
    const mainHtml = html.match(/<main[\s\S]*?<\/main>/)?.[0] ?? "";
    expect(mainHtml).not.toContain("Âm lịch");
    expect(mainHtml).not.toContain("Can Chi");

    const directFallbackHtml = renderToStaticMarkup(
      <MonthPageView monthView={null} vnToday={{ year: 2026, month: 12, day: 18 }} />,
    );
    expect(directFallbackHtml).toContain('data-lv-month-state="unavailable"');
  });

  it("enforces selective SEO indexing policy for /lich-thang/YYYY/MM (S12 §5.2)", () => {
    const verifiedRange = { minSolarYear: 1901, maxSolarYear: 2100 };

    expect(
      resolveMonthRobotsMetadata({
        year: 2026,
        currentVnYear: 2026,
        verifiedRange,
        hasDayQuery: false,
        allowIndexing: false,
      }),
    ).toEqual({ index: false, follow: false });

    expect(
      resolveMonthRobotsMetadata({
        year: 2026,
        currentVnYear: 2026,
        verifiedRange,
        hasDayQuery: false,
        allowIndexing: true,
      }),
    ).toEqual({ index: true, follow: true });

    expect(
      resolveMonthRobotsMetadata({
        year: 2028,
        currentVnYear: 2026,
        verifiedRange,
        hasDayQuery: false,
        allowIndexing: true,
      }),
    ).toEqual({ index: true, follow: true });

    expect(
      resolveMonthRobotsMetadata({
        year: 2026,
        currentVnYear: 2026,
        verifiedRange,
        hasDayQuery: true,
        allowIndexing: true,
      }),
    ).toEqual({ index: false, follow: true });

    expect(
      resolveMonthRobotsMetadata({
        year: 2035,
        currentVnYear: 2026,
        verifiedRange,
        hasDayQuery: false,
        allowIndexing: true,
      }),
    ).toEqual({ index: false, follow: true });
  });

  it("rewrites invalid/malformed/out-of-range /lich-thang/* requests in proxy.ts with HTTP 404 + full SSR status route", async () => {
    // Valid padded & unpadded months pass through
    expect(
      (await proxy(new NextRequest("http://localhost:3000/lich-thang/2026/12"))).headers.get(
        "x-middleware-next",
      ),
    ).toBe("1");
    expect(
      (await proxy(new NextRequest("http://localhost:3000/lich-thang/2026/3"))).headers.get(
        "x-middleware-next",
      ),
    ).toBe("1");

    // Out-of-range -> 404 rewrite to /lich-thang/trang-thai/out-of-range
    for (const oorPath of ["/lich-thang/1900/12", "/lich-thang/2101/01", "/lich-thang/1900"]) {
      const res = await proxy(new NextRequest(`http://localhost:3000${oorPath}`));
      expect(res.status).toBe(404);
      expect(res.headers.get("X-Robots-Tag")).toBe("noindex, nofollow");
      expect(res.headers.get("x-middleware-rewrite")).toContain(
        "/lich-thang/trang-thai/out-of-range",
      );
    }

    // Invalid month / malformed / extra segments / direct trang-thai -> 404 rewrite to invalid-date
    for (const badPath of [
      "/lich-thang/2026/13",
      "/lich-thang/2026/00",
      "/lich-thang/2026/02/15",
      "/lich-thang/abc/12",
      "/lich-thang/trang-thai/out-of-range",
    ]) {
      const res = await proxy(new NextRequest(`http://localhost:3000${badPath}`));
      expect(res.status).toBe(404);
      expect(res.headers.get("X-Robots-Tag")).toBe("noindex, nofollow");
      expect(res.headers.get("x-middleware-rewrite")).toContain(
        "/lich-thang/trang-thai/invalid-date",
      );
    }

    const oorMeta = await generateStatusMetadata({
      params: Promise.resolve({ kind: "out-of-range" }),
    });
    expect(oorMeta.robots).toEqual({ index: false, follow: false });

    const oorHtml = renderToStaticMarkup(
      await MonthStatusRoutePage({ params: Promise.resolve({ kind: "out-of-range" }) }),
    );
    expect(oorHtml).toContain("Tháng bạn yêu cầu nằm ngoài phạm vi hỗ trợ");
    expect(oorHtml).toContain("1901");
    expect(oorHtml).toContain("2100");
    expect(oorHtml).toContain('href="/lich-thang/2026/12"><span>Về Lịch tháng hiện tại</span></a>');

    const invalidHtml = renderToStaticMarkup(
      await MonthStatusRoutePage({ params: Promise.resolve({ kind: "invalid-date" }) }),
    );
    expect(invalidHtml).toContain("Tháng hoặc đường dẫn không hợp lệ");
    expect(invalidHtml).toContain('href="/"><span>Về Hôm nay</span></a>');

    // MonthNotFoundPage boundary check
    navigationState.pathname = "/lich-thang/2101/01";
    navigationState.params = { year: "2101", month: "01" };
    const nfHtml = renderToStaticMarkup(await MonthNotFoundPage());
    expect(nfHtml).toContain('data-lv-error-kind="out-of-range"');

    const directViewHtml = renderToStaticMarkup(
      <MonthRouteErrorView kind="invalid-date" vnToday={{ year: 2026, month: 12, day: 18 }} />,
    );
    expect(directViewHtml).toContain('data-lv-error-kind="invalid-date"');
  });
});

describe("OpenAPI REST Route Handlers (/api/v1/calendar/months/[year]/[month] & /days/[date])", () => {
  beforeEach(() => {
    activeServiceHolder.current = createServiceForVersion("v2026.2");
  });

  afterEach(() => {
    activeServiceHolder.current = createDefaultTestService.factory!();
  });

  it("GET /api/v1/calendar/months/2026/12 returns 200 matching OpenAPI MonthGridSuccessResponse", async () => {
    const response = await getMonthApiRoute(
      new Request("http://localhost:3000/api/v1/calendar/months/2026/12"),
      { params: Promise.resolve({ year: "2026", month: "12" }) },
    );

    expect(response.status).toBe(200);
    expect(response.headers.get("X-Robots-Tag")).toBe("noindex, nofollow");
    expect(response.headers.get("X-Request-Id")).toMatch(/^req-/);

    const body = (await response.json()) as {
      data: { year: number; month: number; weeks: unknown[][] };
      meta: { rulesVersion: string; timezone: string; requestId: string };
    };
    expect(body.data.year).toBe(2026);
    expect(body.data.month).toBe(12);
    expect(body.data.weeks).toHaveLength(6);
    expect(body.meta.timezone).toBe("Asia/Ho_Chi_Minh");
    expect(body.meta.rulesVersion).toBe("v2026.2");
  });

  it("GET /api/v1/calendar/months/[year]/[month] returns 422 for month=13, unpadded month, and out-of-range, and 503 when unavailable", async () => {
    const bad13 = await getMonthApiRoute(
      new Request("http://localhost:3000/api/v1/calendar/months/2026/13"),
      { params: Promise.resolve({ year: "2026", month: "13" }) },
    );
    expect(bad13.status).toBe(422);
    expect(bad13.headers.get("X-Robots-Tag")).toBe("noindex, nofollow");

    const badPad = await getMonthApiRoute(
      new Request("http://localhost:3000/api/v1/calendar/months/2026/3"),
      { params: Promise.resolve({ year: "2026", month: "3" }) },
    );
    expect(badPad.status).toBe(422);

    const oor = await getMonthApiRoute(
      new Request("http://localhost:3000/api/v1/calendar/months/1900/12"),
      { params: Promise.resolve({ year: "1900", month: "12" }) },
    );
    expect(oor.status).toBe(422);

    activeServiceHolder.current = createFailingService();
    const unavail = await getMonthApiRoute(
      new Request("http://localhost:3000/api/v1/calendar/months/2026/12"),
      { params: Promise.resolve({ year: "2026", month: "12" }) },
    );
    expect(unavail.status).toBe(503);
  });

  it("GET /api/v1/calendar/days/[date] returns 200, 422 for invalid/out-of-range dates, and 503 on outage", async () => {
    const okRes = await getDayApiRoute(
      new Request("http://localhost:3000/api/v1/calendar/days/2026-12-25"),
      { params: Promise.resolve({ date: "2026-12-25" }) },
    );
    expect(okRes.status).toBe(200);
    expect(okRes.headers.get("X-Robots-Tag")).toBe("noindex, nofollow");
    expect(okRes.headers.get("X-Request-Id")).toMatch(/^req-/);

    const okBody = (await okRes.json()) as {
      data: { solar: { year: number; month: number; day: number }; lunar: { year: number } };
      meta: { rulesVersion: string; timezone: string };
    };
    expect(okBody.data.solar).toEqual({ year: 2026, month: 12, day: 25 });
    expect(okBody.meta.timezone).toBe("Asia/Ho_Chi_Minh");

    const invalidLeap = await getDayApiRoute(
      new Request("http://localhost:3000/api/v1/calendar/days/2026-02-29"),
      { params: Promise.resolve({ date: "2026-02-29" }) },
    );
    expect(invalidLeap.status).toBe(422);
    expect(invalidLeap.headers.get("X-Robots-Tag")).toBe("noindex, nofollow");

    const oor = await getDayApiRoute(
      new Request("http://localhost:3000/api/v1/calendar/days/1900-12-31"),
      { params: Promise.resolve({ date: "1900-12-31" }) },
    );
    expect(oor.status).toBe(422);

    activeServiceHolder.current = createFailingService();
    const unavail = await getDayApiRoute(
      new Request("http://localhost:3000/api/v1/calendar/days/2026-12-25"),
      { params: Promise.resolve({ date: "2026-12-25" }) },
    );
    expect(unavail.status).toBe(503);
  });
});

describe("W08 SCR-03 Responsive CSS Contract (360–1440px)", () => {
  it("defines 1-column mobile / 70-30 desktop month layout, sticky panel, and non-overflow flex/grid rules", () => {
    const globalsCss = fs.readFileSync(path.join(WEB_ROOT, "src/styles/globals.css"), "utf8");

    expect(globalsCss).toMatch(
      /\.lv-month-layout\s*\{[^}]*grid-template-columns:\s*minmax\(0,\s*1fr\);/s,
    );
    expect(globalsCss).toMatch(
      /\.lv-month-layout\s*\{[^}]*grid-template-columns:\s*minmax\(0,\s*7fr\)\s+minmax\(300px,\s*3fr\);/s,
    );
    expect(globalsCss).toContain(".lv-detail-panel");
    expect(globalsCss).toContain(".lv-events-month");
    expect(globalsCss).toContain("position: sticky;");
  });
});

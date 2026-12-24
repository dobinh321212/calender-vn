import fs from "node:fs";
import path from "node:path";
import type { Result, RuleRepository, RuleSnapshot } from "@lich-viet/calendar-engine";
import { NextRequest } from "next/server";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DayDetailPageView, DayRouteErrorView } from "@/features/day";
import { CULTURAL_DISCLAIMER_TEXT } from "@/lib/calendar";
import { resolveDayRobotsMetadata, serializeJsonLd } from "@/lib/seo";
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
    pathname: "/lich-ngay/2026-12-25",
    params: { date: "2026-12-25" } as Record<string, string | string[]>,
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
    getDayViewBySolar: (solar: Parameters<CalendarService["getDayViewBySolar"]>[0]) =>
      activeServiceHolder.current.getDayViewBySolar(solar),
    getCalendarMeta: () => activeServiceHolder.current.getCalendarMeta(),
  };
});

import DayIndexRedirectPage, { dynamic as dayIndexDynamic } from "@/app/lich-ngay/page";
import DayNotFoundPage from "@/app/lich-ngay/[date]/not-found";
import DayDetailPage, {
  dynamic as dayDetailDynamic,
  generateMetadata,
} from "@/app/lich-ngay/[date]/page";
import DayStatusRoutePage, {
  generateMetadata as generateStatusMetadata,
} from "@/app/lich-ngay/trang-thai/[kind]/page";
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

describe("SCR-02 Day Detail Route (/lich-ngay/[date] & /lich-ngay)", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-18T10:00:00.000Z"));
    mockNotFound.mockClear();
    mockRedirect.mockClear();
    navigationState.pathname = "/lich-ngay/2026-12-25";
    navigationState.params = { date: "2026-12-25" };
    activeServiceHolder.current = createDefaultTestService.factory!();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllEnvs();
    activeServiceHolder.current = createDefaultTestService.factory!();
  });

  it("redirects /lich-ngay (missing slug) with 307 to / per S12 §2 & SCR-02-day.md §1", () => {
    expect(dayIndexDynamic).toBe("force-dynamic");

    expect(() => DayIndexRedirectPage()).toThrow(RedirectError);
    expect(mockRedirect).toHaveBeenLastCalledWith("/");
  });

  it("renders valid deep link /lich-ngay/2026-12-25 with activeNav=none, 4-level Breadcrumb, 1 <h1>, canonical, CopyLinkButton, month CTA, DayInfoCard, 13-segment HourTable & SourceNote", async () => {
    expect(dayDetailDynamic).toBe("force-dynamic");

    const params = Promise.resolve({ date: "2026-12-25" });
    const metadata = await generateMetadata({ params });
    expect(metadata.title).toContain("25/12/2026");
    expect(metadata.title).toContain("Âm lịch");
    expect(metadata.alternates?.canonical).toBe("/lich-ngay/2026-12-25");
    expect(metadata.description).toContain("Thứ Sáu");
    expect(metadata.description).toContain("25/12/2026");

    const element = await DayDetailPage({ params });
    const html = renderToStaticMarkup(element);

    // Exactly 1 <h1>
    expect(html.match(/<h1\b/g)).toHaveLength(1);
    expect(html).toContain('<h1 class="lv-day-hero__heading">Lịch ngày 25/12/2026 — Thứ Sáu</h1>');

    // activeNav="none": NO desktop nav link has aria-current="page"
    const desktopNavMatch = html.match(/<nav class="lv-desktop-nav"[\s\S]*?<\/nav>/);
    expect(desktopNavMatch).not.toBeNull();
    expect(desktopNavMatch?.[0]).not.toContain('aria-current="page"');

    // 4-level Breadcrumb + matching BreadcrumbList JSON-LD
    expect(html).toContain('aria-label="Breadcrumb"');
    expect(html).toContain('href="/">Trang chủ</a>');
    expect(html).toContain('href="/lich-nam/2026">Lịch năm 2026</a>');
    expect(html).toContain('href="/lich-thang/2026/12?day=25">Tháng 12/2026</a>');
    expect(html).toContain('aria-current="page">Ngày 25/12/2026</span>');
    expect(html).toContain('"@type":"BreadcrumbList"');
    expect(html).toContain('"name":"Tháng 12/2026"');
    expect(html).toContain('"name":"Ngày 25/12/2026"');

    // DateNavigator mode="day" (prev, next, Hôm nay visible)
    expect(html).toContain('href="/lich-ngay/2026-12-24"');
    expect(html).toContain('href="/lich-ngay/2026-12-26"');
    expect(html).toContain('class="lv-date-nav__today"');
    expect(html).toContain(">Hôm nay</a>");

    // CopyLinkButton canonical URL + CTA Xem lịch tháng
    expect(html).toContain("Sao chép liên kết");
    expect(html).toContain("http://localhost:3000/lich-ngay/2026-12-25");
    expect(html).toContain('href="/lich-thang/2026/12?day=25"');
    expect(html).toContain("Xem lịch tháng");

    // DayInfoCard + HourTable 13 segments + Disclaimer + SourceNote (no fake mockup data)
    expect(html).toContain("Thông tin ngày");
    expect(html).toContain("12 Giờ Hoàng đạo / Hắc đạo");
    expect(html.match(/class="lv-hour-table__row /g) ?? []).toHaveLength(13);
    expect(html).toContain("00:00–01:00");
    expect(html).toContain("23:00–24:00");
    expect(html).toContain(CULTURAL_DISCLAIMER_TEXT);
    expect(html).toContain("Phiên bản quy tắc: v2026.2");
    expect(html).not.toContain("Giáng sinh");
    expect(html).not.toContain("Minh họa");
  });

  it("renders leap lunar month /lich-ngay/2033-12-22 with 'nhuận' and badge 'Tháng nhuận' (never month = 13)", async () => {
    const params = Promise.resolve({ date: "2033-12-22" });
    const metadata = await generateMetadata({ params });
    expect(metadata.title).toContain("01/11 nhuận Âm lịch");
    expect(metadata.alternates?.canonical).toBe("/lich-ngay/2033-12-22");

    const element = await DayDetailPage({ params });
    const html = renderToStaticMarkup(element);

    expect(html).toContain("Lịch ngày 22/12/2033 — Thứ Năm");
    expect(html).toContain("Ngày 01 tháng 11 nhuận năm 2033");
    expect(html).toContain(">Tháng nhuận</span>");
    expect(html).not.toContain("tháng 13");
    expect(html).not.toContain("Tháng 13");
  });

  it("renders annotate-swap holiday on /lich-ngay/2026-08-22 clearly separated from official days off", async () => {
    const params = Promise.resolve({ date: "2026-08-22" });
    const element = await DayDetailPage({ params });
    const html = renderToStaticMarkup(element);

    expect(html).toContain("Lịch ngày 22/08/2026 — Thứ Bảy");
    expect(html).toContain("Ngày làm việc (Hoán đổi)");
    expect(html).toContain('data-holiday-variant="annotate-swap"');
    expect(html).toContain("Thông báo 9441/TB-BNV");
    expect(html).not.toContain('data-holiday-variant="official-day-off"');
  });

  it("renders v2026.1 (FR-07 unavailable) cleanly while preserving core solar, lunar, and holidays", async () => {
    activeServiceHolder.current = createServiceForVersion(
      "v2026.1",
      () => new Date("2026-12-18T10:00:00.000Z"),
    );

    const params = Promise.resolve({ date: "2026-02-17" });
    const element = await DayDetailPage({ params });
    const html = renderToStaticMarkup(element);

    expect(html).toContain("Lịch ngày 17/02/2026 — Thứ Ba");
    expect(html).toContain("Ngày 01 tháng 01 năm 2026");
    expect(html).toContain("Nghỉ Tết Âm lịch Bính Ngọ (Mùng 1 Tết)");
    expect(html).toContain("Chưa xác minh");
    expect(html).toContain('href="/gioi-thieu#van-hoa"');
    expect(html).toContain(CULTURAL_DISCLAIMER_TEXT);
    expect(html).not.toContain("<table");
    expect(html).toContain("Phiên bản quy tắc: v2026.1");
  });

  it("disables boundary navigation controls at 1901-01-01 and 2100-12-31", async () => {
    const minHtml = renderToStaticMarkup(
      await DayDetailPage({ params: Promise.resolve({ date: "1901-01-01" }) }),
    );
    expect(minHtml).toContain(
      'class="lv-date-nav__btn lv-date-nav__btn--prev lv-date-nav__btn--disabled"',
    );
    expect(minHtml).toContain('href="/lich-ngay/1901-01-02"');
    expect(minHtml).not.toContain('href="/lich-ngay/1900-12-31"');

    const maxHtml = renderToStaticMarkup(
      await DayDetailPage({ params: Promise.resolve({ date: "2100-12-31" }) }),
    );
    expect(maxHtml).toContain(
      'class="lv-date-nav__btn lv-date-nav__btn--next lv-date-nav__btn--disabled"',
    );
    expect(maxHtml).toContain('href="/lich-ngay/2100-12-30"');
    expect(maxHtml).not.toContain('href="/lich-ngay/2101-01-01"');
  });

  it("calls notFound() and returns noindex metadata for malformed and invalid-date params without normalizing", async () => {
    const invalidInputs = ["2026-02-29", "2026-02-30", "1900-02-29", "2026-2-5", "abc"];

    for (const badDate of invalidInputs) {
      mockNotFound.mockClear();
      const params = Promise.resolve({ date: badDate });
      const meta = await generateMetadata({ params });
      expect(meta.robots).toEqual({ index: false, follow: false });

      await expect(DayDetailPage({ params })).rejects.toThrow(NotFoundError);
      expect(mockNotFound).toHaveBeenCalledTimes(1);
    }

    // Verify DayNotFoundPage renders SCR-07 invalid-date UI cleanly without XSS reflection
    navigationState.pathname = "/lich-ngay/%3Cscript%3Ealert(1)%3C%2Fscript%3E";
    navigationState.params = { date: "<script>alert(1)</script>" };
    const invalidHtml = renderToStaticMarkup(await DayNotFoundPage());
    expect(invalidHtml).toContain('data-lv-error-kind="invalid-date"');
    expect(invalidHtml).toContain("404 · Ngày không hợp lệ");
    expect(invalidHtml).not.toContain('aria-label="Breadcrumb"');
    expect(invalidHtml).not.toContain("<script>alert(1)</script>");
    expect(invalidHtml).toContain('href="/"><span>Về Hôm nay</span></a>');
    expect(invalidHtml).toContain('href="/lich-thang/2026/12"><span>Xem Lịch tháng</span></a>');
    expect(invalidHtml).toContain('href="/doi-ngay-am-duong"');
  });

  it("handles out-of-range dates (1900-12-31, 2101-01-01) with HTTP 404 (D-S12-01), noindex metadata, and SCR-07 Out-of-Range UI", async () => {
    for (const oorDate of ["1900-12-31", "2101-01-01"]) {
      mockNotFound.mockClear();
      const params = Promise.resolve({ date: oorDate });
      const meta = await generateMetadata({ params });
      expect(meta.title).toContain("ngoài phạm vi hỗ trợ");
      expect(meta.robots).toEqual({ index: false, follow: false });

      await expect(DayDetailPage({ params })).rejects.toThrow(NotFoundError);
      expect(mockNotFound).toHaveBeenCalledTimes(1);

      navigationState.pathname = `/lich-ngay/${oorDate}`;
      navigationState.params = { date: oorDate };
      const oorHtml = renderToStaticMarkup(await DayNotFoundPage());

      expect(oorHtml).toContain('data-lv-screen="SCR-07"');
      expect(oorHtml).toContain('data-lv-error-kind="out-of-range"');
      expect(oorHtml).toContain("404 · Ngoài phạm vi hỗ trợ");
      expect(oorHtml).toContain("1901");
      expect(oorHtml).toContain("2100");
      expect(oorHtml).not.toContain('aria-label="Breadcrumb"');
      expect(oorHtml).toContain('href="/"><span>Về Hôm nay</span></a>');
      expect(oorHtml).toContain('href="/lich-thang/2026/12"><span>Xem Lịch tháng</span></a>');
      expect(oorHtml).toContain('href="/doi-ngay-am-duong"');
      expect(oorHtml).toContain("Chọn ngày trong phạm vi");
    }

    const directViewHtml = renderToStaticMarkup(
      <DayRouteErrorView
        kind="out-of-range"
        vnToday={{ year: 2026, month: 12, day: 18 }}
        supportedRange={{ minSolarYear: 1901, maxSolarYear: 2100 }}
      />,
    );
    expect(directViewHtml).toContain('data-lv-error-kind="out-of-range"');
    expect(directViewHtml.match(/<h1\b/g)).toHaveLength(1);
  });

  it("renders safe DATA_UNAVAILABLE (503) fallback without fabricating lunar or cultural data", async () => {
    activeServiceHolder.current = createFailingService();

    const params = Promise.resolve({ date: "2026-12-25" });
    const meta = await generateMetadata({ params });
    expect(meta.robots).toEqual({ index: false, follow: false });

    const element = await DayDetailPage({ params });
    const html = renderToStaticMarkup(element);

    expect(html).toContain('data-lv-day-state="unavailable"');
    expect(html).toContain('role="alert"');
    expect(html).toContain("503 · Tạm thời gián đoạn dữ liệu");
    expect(html).toContain("Chưa thể tải dữ liệu chi tiết ngày");
    expect(html).toContain('href="/lich-ngay/2026-12-25"');
    expect(html).toContain('href="/"><span>Về Hôm nay</span></a>');
    expect(html).toContain('href="/doi-ngay-am-duong"');
    expect(html).not.toContain('aria-label="Breadcrumb"');
    const mainHtml = html.match(/<main[\s\S]*?<\/main>/)?.[0] ?? "";
    expect(mainHtml).not.toContain("Âm lịch");
    expect(mainHtml).not.toContain("Can Chi");
  });

  it("keeps fixed day route immutable across midnight Asia/Ho_Chi_Minh (only updating isToday)", async () => {
    const fixedParams = Promise.resolve({ date: "2026-12-18" });

    // 16:59:59Z -> 2026-12-18 23:59:59 UTC+7 -> isToday = true
    const beforeTime = new Date("2026-12-18T16:59:59.000Z");
    vi.setSystemTime(beforeTime);
    activeServiceHolder.current = createServiceForVersion("v2026.2", () => beforeTime);

    const beforeHtml = renderToStaticMarkup(await DayDetailPage({ params: fixedParams }));
    expect(beforeHtml).toContain("Lịch ngày 18/12/2026 — Thứ Sáu");
    expect(beforeHtml).toContain('data-lv-day-iso="2026-12-18"');
    expect(beforeHtml).toContain('class="lv-day-hero__today-badge">Hôm nay</span>');

    // 17:00:00Z -> 2026-12-19 00:00:00 UTC+7 -> fixed URL stays 2026-12-18, isToday becomes false
    const afterTime = new Date("2026-12-18T17:00:00.000Z");
    vi.setSystemTime(afterTime);
    activeServiceHolder.current = createServiceForVersion("v2026.2", () => afterTime);

    const afterHtml = renderToStaticMarkup(await DayDetailPage({ params: fixedParams }));
    expect(afterHtml).toContain("Lịch ngày 18/12/2026 — Thứ Sáu");
    expect(afterHtml).toContain('data-lv-day-iso="2026-12-18"');
    expect(afterHtml).not.toContain('class="lv-day-hero__today-badge">Hôm nay</span>');
    expect(afterHtml).not.toContain("Lịch ngày 19/12/2026");

    // DayDetailPageView direct check for error fallback
    const emptyFallback = renderToStaticMarkup(
      <DayDetailPageView dayView={null} vnToday={{ year: 2026, month: 12, day: 19 }} />,
    );
    expect(emptyFallback).toContain('data-lv-day-state="unavailable"');
  });

  it("enforces selective SEO indexing policy (S12 §5.2 D-S12-04)", () => {
    const verifiedRange = { minSolarYear: 1901, maxSolarYear: 2100 };
    const publicHoliday = [
      {
        id: "occ-1",
        ruleKey: "vn-quoc-khanh",
        title: "Ngày Quốc khánh",
        solarDate: { year: 2026, month: 9, day: 2 },
        lunarDate: { year: 2026, month: 7, day: 21, isLeapMonth: false },
        category: "public-holiday" as const,
        dateBasis: "solar" as const,
        significance: "major" as const,
        isOfficialDayOff: true,
        isLeapMonthOccurrence: false,
        sourceIds: ["src-1"],
        rulesVersion: "v2026.2",
      },
    ];

    // Non-prod / staging -> noindex, nofollow
    expect(
      resolveDayRobotsMetadata({
        solar: { year: 2026, month: 9, day: 2 },
        holidays: publicHoliday,
        currentVnYear: 2026,
        verifiedRange,
        allowIndexing: false,
      }),
    ).toEqual({ index: false, follow: false });

    // Prod + notable holiday within [currentYear-1..currentYear+1] -> index, follow
    expect(
      resolveDayRobotsMetadata({
        solar: { year: 2026, month: 9, day: 2 },
        holidays: publicHoliday,
        currentVnYear: 2026,
        verifiedRange,
        allowIndexing: true,
      }),
    ).toEqual({ index: true, follow: true });

    // Prod + ordinary day -> noindex, follow
    expect(
      resolveDayRobotsMetadata({
        solar: { year: 2026, month: 12, day: 25 },
        holidays: [],
        currentVnYear: 2026,
        verifiedRange,
        allowIndexing: true,
      }),
    ).toEqual({ index: false, follow: true });

    // Prod + notable day outside [currentYear-1..currentYear+1] -> noindex, follow
    expect(
      resolveDayRobotsMetadata({
        solar: { year: 2030, month: 9, day: 2 },
        holidays: publicHoliday,
        currentVnYear: 2026,
        verifiedRange,
        allowIndexing: true,
      }),
    ).toEqual({ index: false, follow: true });
  });

  it("escapes '<' as \\u003c in serializeJsonLd to prevent </script> XSS break-out", () => {
    const serialized = serializeJsonLd({
      "@type": "BreadcrumbList",
      name: "</script><script>alert(1)</script>",
    });
    expect(serialized).not.toContain("<");
    expect(serialized).toContain("\\u003c/script>");
  });

  it("rewrites invalid/malformed/out-of-range /lich-ngay/* requests in proxy.ts with HTTP 404 + full SSR status route", async () => {
    // Valid date passes through
    const validRes = await proxy(new NextRequest("http://localhost:3000/lich-ngay/2026-12-25"));
    expect(validRes.headers.get("x-middleware-next")).toBe("1");

    // Trailing slash lets Next.js 308 redirect run
    const slashRes = await proxy(new NextRequest("http://localhost:3000/lich-ngay/2026-12-25/"));
    expect(slashRes.headers.get("x-middleware-next")).toBe("1");

    // Out-of-range rewrites with status 404 + noindex to trang-thai/out-of-range
    const oorRes = await proxy(new NextRequest("http://localhost:3000/lich-ngay/1900-12-31"));
    expect(oorRes.status).toBe(404);
    expect(oorRes.headers.get("X-Robots-Tag")).toBe("noindex, nofollow");
    expect(oorRes.headers.get("x-middleware-rewrite")).toContain(
      "/lich-ngay/trang-thai/out-of-range",
    );

    // Malformed / invalid-date / direct internal route access rewrite with status 404 to invalid-date
    for (const badPath of [
      "/lich-ngay/2026-02-29",
      "/lich-ngay/2026-2-5",
      "/lich-ngay/trang-thai/out-of-range",
    ]) {
      const badRes = await proxy(new NextRequest(`http://localhost:3000${badPath}`));
      expect(badRes.status).toBe(404);
      expect(badRes.headers.get("X-Robots-Tag")).toBe("noindex, nofollow");
      expect(badRes.headers.get("x-middleware-rewrite")).toContain(
        "/lich-ngay/trang-thai/invalid-date",
      );
    }

    // Verify SSR HTML produced by DayStatusRoutePage for both kinds
    const oorMeta = await generateStatusMetadata({
      params: Promise.resolve({ kind: "out-of-range" }),
    });
    expect(oorMeta.robots).toEqual({ index: false, follow: false });

    const oorHtml = renderToStaticMarkup(
      await DayStatusRoutePage({ params: Promise.resolve({ kind: "out-of-range" }) }),
    );
    expect(oorHtml).toContain("Ngày bạn yêu cầu nằm ngoài phạm vi hỗ trợ");
    expect(oorHtml).toContain("1901");
    expect(oorHtml).toContain("2100");
    expect(oorHtml).toContain('href="/"><span>Về Hôm nay</span></a>');
    expect(oorHtml).toContain('href="/lich-thang/2026/12"><span>Xem Lịch tháng</span></a>');
    expect(oorHtml).toContain('href="/doi-ngay-am-duong"');

    const invalidMeta = await generateStatusMetadata({
      params: Promise.resolve({ kind: "invalid-date" }),
    });
    expect(invalidMeta.robots).toEqual({ index: false, follow: false });

    const invalidHtml = renderToStaticMarkup(
      await DayStatusRoutePage({ params: Promise.resolve({ kind: "invalid-date" }) }),
    );
    expect(invalidHtml).toContain("Ngày hoặc đường dẫn không hợp lệ");
    expect(invalidHtml).toContain('href="/"><span>Về Hôm nay</span></a>');
  });
});

describe("W07 SCR-02 Responsive CSS Contract (360–1440px)", () => {
  it("defines 2-column desktop / 1-column mobile day grid and status page classes in globals.css", () => {
    const globalsCss = fs.readFileSync(path.join(WEB_ROOT, "src/styles/globals.css"), "utf8");

    expect(globalsCss).toMatch(
      /\.lv-day-page__grid\s*\{[^}]*grid-template-columns:\s*minmax\(0,\s*1fr\);/s,
    );
    expect(globalsCss).toMatch(
      /\.lv-day-page__grid\s*\{[^}]*grid-template-columns:\s*minmax\(0,\s*1fr\)\s+minmax\(0,\s*1fr\);/s,
    );
    expect(globalsCss).toContain(".lv-status-page__card");
    expect(globalsCss).toContain(".lv-status-page__actions");
  });
});

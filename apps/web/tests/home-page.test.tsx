import fs from "node:fs";
import path from "node:path";
import type { Result, RuleRepository, RuleSnapshot } from "@lich-viet/calendar-engine";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { HomeCompactMonthSection, HomePageView, UpcomingHolidaysCard } from "@/features/home";
import { formatLunarSubtitleVi, type HolidayOccurrenceDto } from "@/lib/calendar";
import type * as CalendarServerModule from "@/server/calendar";
import { createCalendarService, type CalendarService } from "@/server/calendar";
import { FileRuleRepository, resolveDefaultCalendarDataDir } from "@/server/db";

const { activeServiceHolder, createDefaultTestService } = vi.hoisted(() => {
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
    createDefaultTestService: {
      factory: null as null | (() => CalendarService),
    },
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

vi.mock("@/server/calendar", async (importOriginal) => {
  const actual = await importOriginal<typeof CalendarServerModule>();
  return {
    ...actual,
    getHomeView: (now?: Date) => activeServiceHolder.current.getHomeView(now),
    getMonthGridBySolar: (year: number, month: number) =>
      activeServiceHolder.current.getMonthGridBySolar(year, month),
    getUpcomingHolidays: (
      fromSolar?: Parameters<CalendarService["getUpcomingHolidays"]>[0],
      options?: Parameters<CalendarService["getUpcomingHolidays"]>[1],
    ) => activeServiceHolder.current.getUpcomingHolidays(fromSolar, options),
    getCalendarMeta: () => activeServiceHolder.current.getCalendarMeta(),
  };
});

import { GET as getMonthRoute } from "@/app/api/v1/calendar/month/route";
import HomePage, { dynamic as homeDynamic, generateMetadata } from "@/app/page";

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

describe("SCR-01 Homepage SSR & HomePageView", () => {
  beforeEach(() => {
    activeServiceHolder.current = createDefaultTestService.factory!();
  });

  afterEach(() => {
    activeServiceHolder.current = createDefaultTestService.factory!();
  });

  it("forces dynamic SSR on HomePage and renders complete SCR-01 with v2026.2 (FR-07 verified)", async () => {
    expect(homeDynamic).toBe("force-dynamic");

    const metadata = await generateMetadata();
    expect(metadata.title).toContain("18/12/2026");
    expect(metadata.alternates?.canonical).toBe("/");
    expect(metadata.description).toContain("Thứ Sáu");
    expect(metadata.description).toContain("18/12/2026");

    const element = await HomePage();
    const html = renderToStaticMarkup(element);

    // No Breadcrumb on /
    expect(html).not.toContain('aria-label="Breadcrumb"');
    // Exactly 1 <h1>
    expect(html.match(/<h1\b/g)).toHaveLength(1);
    expect(html).toContain("Hôm nay — Lịch Việt");

    // DayHero uses <h2> and displays verified FR-07 + shareable day URL
    expect(html).toContain('<h2 class="lv-day-hero__heading">Hôm nay — Thứ Sáu, 18/12/2026</h2>');
    expect(html).toContain('href="/lich-ngay/2026-12-18"');
    expect(html).toContain("Xem chi tiết ngày");
    expect(html).toContain("Asia/Ho_Chi_Minh (UTC+7)");
    expect(html).toContain("Phiên bản quy tắc: v2026.2");
    expect(html).not.toContain("Chưa xác minh");

    // DateNavigator mode="day" (prev/next links to /lich-ngay/YYYY-MM-DD, no redundant today btn)
    expect(html).toContain('href="/lich-ngay/2026-12-17"');
    expect(html).toContain('href="/lich-ngay/2026-12-19"');

    // CompactMonthGrid with lunar cells, independent month nav, and /lich-thang link
    expect(html).toContain('data-lv-home-section="compact-month"');
    expect(html).toContain('data-lv-compact-grid="true"');
    expect(html).toContain("Tháng 12 năm 2026");
    expect(html).toContain('href="/lich-thang/2026/12"');
    expect(html).toContain("Xem lịch tháng");

    // UpcomingHolidaysCard with real snapshot events (excludes monthly-observance, includes 2026-12-22 + early 2027)
    const upcomingSectionMatch = html.match(
      /<section[^>]*data-lv-home-section="upcoming-holidays".*?<\/section>/s,
    );
    expect(upcomingSectionMatch).not.toBeNull();
    const upcomingSectionHtml = upcomingSectionMatch?.[0] ?? "";
    expect(upcomingSectionHtml).toContain("Ngày lễ sắp tới");
    expect(upcomingSectionHtml).toContain("Ngày thành lập Quân đội nhân dân Việt Nam");
    expect(upcomingSectionHtml).toContain("Tết Dương lịch");
    expect(upcomingSectionHtml).toContain('href="/ngay-le/2026"');
    expect(upcomingSectionHtml).toContain("Xem tất cả ngày lễ");
    expect(upcomingSectionHtml).not.toContain("Ngày Mùng 1 âm lịch");
    expect(upcomingSectionHtml).not.toContain("Ngày Rằm âm lịch");
    expect(html).not.toContain("Giáng sinh");

    // WebSite JSON-LD
    expect(html).toContain('"@type":"WebSite"');
    expect(html).toContain('"inLanguage":"vi-VN"');
  });

  it("renders v2026.1 (FR-07 unavailable) cleanly while keeping core solar, lunar, grid, and holidays intact", async () => {
    activeServiceHolder.current = createServiceForVersion(
      "v2026.1",
      () => new Date("2026-12-18T10:00:00.000Z"),
    );

    const element = await HomePage();
    const html = renderToStaticMarkup(element);

    expect(html).not.toContain('aria-label="Breadcrumb"');
    expect(html.match(/<h1\b/g)).toHaveLength(1);
    expect(html).toContain("Hôm nay — Thứ Sáu, 18/12/2026");
    expect(html).toContain("Chưa xác minh");
    expect(html).toContain('href="/gioi-thieu#van-hoa"');
    expect(html).toContain("Phiên bản quy tắc: v2026.1");
    expect(html).toContain("Ngày thành lập Quân đội nhân dân Việt Nam");
  });

  it("renders safe DATA_UNAVAILABLE outage fallback without fabricating lunar dates", async () => {
    activeServiceHolder.current = createFailingService();

    const metadata = await generateMetadata();
    expect(metadata.robots).toEqual({ index: false, follow: false });

    const element = await HomePage();
    const html = renderToStaticMarkup(element);

    expect(html).toContain('data-lv-home-state="unavailable"');
    expect(html).toContain('role="alert"');
    expect(html).toContain("Chưa thể tải dữ liệu lịch hôm nay");
    expect(html).toContain('href="/doi-ngay-am-duong"');
    expect(html).toContain('href="/gioi-thieu#nguon-du-lieu"');
    expect(html).not.toContain("Âm lịch");
  });

  it("rolls over cleanly across midnight Asia/Ho_Chi_Minh (16:59:59Z -> 17:00:00Z)", async () => {
    const service = createServiceForVersion("v2026.2");

    const beforeRes = await service.getHomeView(new Date("2026-12-18T16:59:59.000Z"));
    expect(beforeRes.ok).toBe(true);
    if (!beforeRes.ok) return;
    expect(beforeRes.data.data.todaySolar).toEqual({ year: 2026, month: 12, day: 18 });
    expect(beforeRes.data.data.today.dayInfo.isToday).toBe(true);

    const beforeHtml = renderToStaticMarkup(<HomePageView homeView={beforeRes.data.data} />);
    expect(beforeHtml).toContain("Hôm nay — Thứ Sáu, 18/12/2026");
    expect(beforeHtml).toContain('href="/lich-ngay/2026-12-18"');

    const afterRes = await service.getHomeView(new Date("2026-12-18T17:00:00.000Z"));
    expect(afterRes.ok).toBe(true);
    if (!afterRes.ok) return;
    expect(afterRes.data.data.todaySolar).toEqual({ year: 2026, month: 12, day: 19 });
    expect(afterRes.data.data.today.dayInfo.isToday).toBe(true);
    expect(afterRes.data.data.monthGrid.todaySolar).toEqual({ year: 2026, month: 12, day: 19 });

    const afterHtml = renderToStaticMarkup(<HomePageView homeView={afterRes.data.data} />);
    expect(afterHtml).toContain("Hôm nay — Thứ Bảy, 19/12/2026");
    expect(afterHtml).toContain('href="/lich-ngay/2026-12-19"');
    // Ensure Saturday 19 is NOT muted as outside-month
    expect(afterHtml).not.toMatch(
      /data-lv-cell-state="outside-month"[^>]*data-lv-date="2026-12-19"/,
    );
  });
});

describe("UpcomingHolidaysCard & HomeCompactMonthSection", () => {
  it("distinguishes annotate-swap, official-day-off, and leap-month holidays without confusion", () => {
    const swapOcc: HolidayOccurrenceDto = {
      id: "occ-swap-2026",
      ruleKey: "vn-2026-swap",
      title: "Làm việc bù ngày 31/08",
      solarDate: { year: 2026, month: 8, day: 22 },
      lunarDate: { year: 2026, month: 7, day: 10, isLeapMonth: false },
      category: "public-holiday",
      dateBasis: "official-announcement",
      significance: "standard",
      isOfficialDayOff: false,
      isLeapMonthOccurrence: false,
      sourceIds: ["src-vn-bnv-2026-9441"],
      rulesVersion: "v2026.2",
    };

    const leapOcc: HolidayOccurrenceDto = {
      id: "occ-leap-2033",
      ruleKey: "vn-test-leap",
      title: "Sự kiện tháng nhuận",
      solarDate: { year: 2033, month: 12, day: 22 },
      lunarDate: { year: 2033, month: 11, day: 1, isLeapMonth: true },
      category: "tradition",
      dateBasis: "lunar",
      significance: "standard",
      isOfficialDayOff: false,
      isLeapMonthOccurrence: true,
      sourceIds: ["src-1"],
      rulesVersion: "v2026.2",
    };

    const html = renderToStaticMarkup(
      <UpcomingHolidaysCard
        upcomingHolidays={[swapOcc, leapOcc]}
        todaySolar={{ year: 2026, month: 8, day: 22 }}
      />,
    );

    expect(html).toContain("Ngày làm việc (Hoán đổi)");
    expect(html).toContain('data-holiday-variant="annotate-swap"');
    expect(html).toContain("Hôm nay");
    expect(html).toContain("Tháng nhuận");
    expect(html).toContain(formatLunarSubtitleVi(leapOcc.lunarDate));
    expect(html).toContain("22/12/2033");
    expect(html).toContain('href="/lich-ngay/2026-08-22"');
    expect(html).toContain('href="/lich-ngay/2033-12-22"');

    const emptyHtml = renderToStaticMarkup(
      <UpcomingHolidaysCard
        upcomingHolidays={[]}
        todaySolar={{ year: 2100, month: 12, day: 31 }}
      />,
    );
    expect(emptyHtml).toContain("Không có ngày lễ sắp tới trong thời gian gần.");
    expect(emptyHtml).toContain('href="/ngay-le/2100"');
  });

  it("renders HomeCompactMonthSection with CompactMonthGrid and day links", async () => {
    const service = createServiceForVersion("v2026.2");
    const gridRes = await service.getMonthGridBySolar(2026, 12);
    expect(gridRes.ok).toBe(true);
    if (!gridRes.ok) return;

    const html = renderToStaticMarkup(
      <HomeCompactMonthSection
        initialGrid={gridRes.data.data}
        todaySolar={{ year: 2026, month: 12, day: 18 }}
        supportedRange={{ minSolarYear: 1901, maxSolarYear: 2100 }}
      />,
    );

    expect(html).toContain('data-lv-home-section="compact-month"');
    expect(html).toContain("Tháng 12 năm 2026");
    expect(html).toContain('href="/lich-ngay/2026-12-18"');
    expect(html).toContain('href="/lich-thang/2026/12"');
  });
});

describe("GET /api/v1/calendar/month Route Handler (OpenAPI Parity & Error Handling)", () => {
  beforeEach(() => {
    activeServiceHolder.current = createServiceForVersion("v2026.2");
  });

  afterEach(() => {
    activeServiceHolder.current = createDefaultTestService.factory!();
  });

  it("returns 200 OK matching OpenAPI MonthGridSuccessResponse for valid year=2026&month=12", async () => {
    const response = await getMonthRoute(
      new Request("http://localhost:3000/api/v1/calendar/month?year=2026&month=12"),
    );

    expect(response.status).toBe(200);
    expect(response.headers.get("X-Robots-Tag")).toBe("noindex, nofollow");
    expect(response.headers.get("X-Request-Id")).toMatch(/^req-/);
    expect(response.headers.get("Cache-Control")).toBeTruthy();

    const body = (await response.json()) as {
      data: Record<string, unknown>;
      meta: Record<string, unknown>;
    };

    expect(Object.keys(body).sort()).toEqual(["data", "meta"]);
    expect(Object.keys(body.data).sort()).toEqual([
      "month",
      "rulesVersion",
      "weekStartsOn",
      "weeks",
      "year",
    ]);
    expect(body.data.year).toBe(2026);
    expect(body.data.month).toBe(12);
    expect(body.data.weekStartsOn).toBe(1);
    expect(body.data.rulesVersion).toBe("v2026.2");

    const weeks = body.data.weeks as Array<Array<Record<string, unknown>>>;
    expect(weeks.length).toBeGreaterThanOrEqual(4);
    expect(weeks.length).toBeLessThanOrEqual(6);
    for (const week of weeks) {
      expect(week).toHaveLength(7);
      for (const cell of week) {
        expect(Object.keys(cell).sort()).toEqual([
          "hasHoliday",
          "holidays",
          "isBoundaryDisabled",
          "isCurrentMonth",
          "isInSupportedRange",
          "lunar",
          "solar",
          "weekday",
        ]);
      }
    }

    expect(Object.keys(body.meta).sort()).toEqual([
      "engineVersion",
      "requestId",
      "rulesVersion",
      "supportedRange",
      "timezone",
      "verifiedRange",
    ]);
    expect(body.meta.timezone).toBe("Asia/Ho_Chi_Minh");
    expect(body.meta.rulesVersion).toBe("v2026.2");
  });

  it("rejects month=13 with 422 INVALID_DATE and no-store headers", async () => {
    const response = await getMonthRoute(
      new Request("http://localhost:3000/api/v1/calendar/month?year=2026&month=13"),
    );

    expect(response.status).toBe(422);
    expect(response.headers.get("Cache-Control")).toBe("no-store, must-revalidate");
    expect(response.headers.get("X-Robots-Tag")).toBe("noindex, nofollow");

    const body = (await response.json()) as {
      error: { code: string; message: string; fields?: Record<string, string> };
      meta: { requestId: string };
    };
    expect(body.error.code).toBe("INVALID_DATE");
    expect(body.error.fields?.month).toBeTruthy();
    expect(body.meta.requestId).toMatch(/^req-/);
  });

  it("rejects out-of-range year=1800 with 422 OUT_OF_SUPPORTED_RANGE", async () => {
    const response = await getMonthRoute(
      new Request("http://localhost:3000/api/v1/calendar/month?year=1800&month=12"),
    );

    expect(response.status).toBe(422);
    expect(response.headers.get("Cache-Control")).toBe("no-store, must-revalidate");

    const body = (await response.json()) as {
      error: { code: string; message: string; fields?: Record<string, string> };
      meta: { requestId: string };
    };
    expect(body.error.code).toBe("OUT_OF_SUPPORTED_RANGE");
    expect(body.error.fields?.year).toBeTruthy();
  });

  it("rejects missing or malformed query params with 422 INVALID_DATE", async () => {
    const response = await getMonthRoute(
      new Request("http://localhost:3000/api/v1/calendar/month?year=abc&month=0"),
    );
    expect(response.status).toBe(422);
    const body = (await response.json()) as { error: { code: string } };
    expect(body.error.code).toBe("INVALID_DATE");
  });

  it("returns 503 DATA_UNAVAILABLE when RuleRepository fails", async () => {
    activeServiceHolder.current = createFailingService();

    const response = await getMonthRoute(
      new Request("http://localhost:3000/api/v1/calendar/month?year=2026&month=12"),
    );

    expect(response.status).toBe(503);
    expect(response.headers.get("Cache-Control")).toBe("no-store, must-revalidate");
    expect(response.headers.get("X-Robots-Tag")).toBe("noindex, nofollow");

    const body = (await response.json()) as { error: { code: string } };
    expect(body.error.code).toBe("DATA_UNAVAILABLE");
  });
});

describe("W06 SCR-01 Responsive CSS Contract (360–1440px)", () => {
  it("defines 2-column desktop / 1-column mobile home grid and >=44px upcoming holiday targets in globals.css", () => {
    const globalsCss = fs.readFileSync(path.join(WEB_ROOT, "src/styles/globals.css"), "utf8");

    expect(globalsCss).toMatch(
      /\.lv-home-layout\s*\{[^}]*grid-template-columns:\s*minmax\(0,\s*1fr\);/s,
    );
    expect(globalsCss).toMatch(/\.lv-upcoming-item\s*\{[^}]*min-height:\s*var\(--lv-touch-min\);/s);
    expect(globalsCss).toMatch(
      /\.lv-upcoming-card__all-link\s*\{[^}]*min-height:\s*var\(--lv-touch-min\);/s,
    );
  });
});

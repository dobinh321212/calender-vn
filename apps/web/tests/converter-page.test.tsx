import fs from "node:fs";
import path from "node:path";
import type { Result, RuleRepository, RuleSnapshot } from "@lich-viet/calendar-engine";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  buildConverterBreadcrumbs,
  buildCopyResultSummary,
  ConverterInteractiveClient,
  ConverterPageView,
  ConverterResultCard,
  createInitialConverterState,
  getFirstErrorField,
  mapApiErrorToConverterState,
  type ConverterResultData,
  type ConverterWorkspaceState,
} from "@/features/converter";
import { CULTURAL_DISCLAIMER_TEXT } from "@/lib/calendar";
import { resolveStaticPageRobotsMetadata } from "@/lib/seo";
import type * as CalendarServerModule from "@/server/calendar";
import { createCalendarService, type CalendarService } from "@/server/calendar";
import { FileRuleRepository, resolveDefaultCalendarDataDir } from "@/server/db";

const { activeServiceHolder, createDefaultTestService, navigationState } = vi.hoisted(() => {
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
    navigationState: {
      pathname: "/doi-ngay-am-duong",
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
  usePathname: () => navigationState.pathname,
}));

vi.mock("@/server/calendar", async (importOriginal) => {
  const actual = await importOriginal<typeof CalendarServerModule>();
  return {
    ...actual,
    getCalendarMeta: () => activeServiceHolder.current.getCalendarMeta(),
    getLunarMonthOptionsView: (lunarYear: number) =>
      activeServiceHolder.current.getLunarMonthOptionsView(lunarYear),
  };
});

import DoiNgayAmDuongPage, {
  dynamic as converterDynamic,
  generateMetadata,
} from "@/app/doi-ngay-am-duong/page";

const WEB_ROOT = path.resolve(__dirname, "..");

function createServiceForVersion(
  version: "v2026.1" | "v2026.2" = "v2026.2",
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
      return { ok: false, code: "DATA_UNAVAILABLE", message: "DB unavailable" };
    },
    async getSnapshotByVersion(): Promise<Result<RuleSnapshot>> {
      return { ok: false, code: "DATA_UNAVAILABLE", message: "DB unavailable" };
    },
    async listPublishedVersions() {
      return { ok: false, code: "DATA_UNAVAILABLE", message: "DB unavailable" };
    },
    async healthCheck() {
      return { ok: false, mode: "mysql", errorCode: "DATA_UNAVAILABLE" };
    },
  };
  return createCalendarService({ repository: failingRepo });
}

createDefaultTestService.factory = () => createServiceForVersion("v2026.2");

async function loadRealSolarToLunar(solar: {
  readonly year: number;
  readonly month: number;
  readonly day: number;
}): Promise<ConverterResultData> {
  const res = await activeServiceHolder.current.convertSolarToLunarView(solar);
  expect(res.ok).toBe(true);
  if (!res.ok) {
    throw new Error(`Failed solarToLunar for ${JSON.stringify(solar)}`);
  }
  return {
    direction: "solar-to-lunar",
    data: res.data.data,
  };
}

async function loadRealLunarToSolar(lunar: {
  readonly year: number;
  readonly month: number;
  readonly day: number;
  readonly isLeapMonth: boolean;
}): Promise<ConverterResultData> {
  const res = await activeServiceHolder.current.convertLunarToSolarView(lunar);
  expect(res.ok).toBe(true);
  if (!res.ok) {
    throw new Error(`Failed lunarToSolar for ${JSON.stringify(lunar)}`);
  }
  return {
    direction: "lunar-to-solar",
    data: res.data.data,
  };
}

describe("SCR-05 Converter Result Page (W11)", () => {
  const originalEnv = {
    APP_ENV: process.env.APP_ENV,
    ALLOW_INDEXING: process.env.ALLOW_INDEXING,
    SITE_URL: process.env.SITE_URL,
  };

  beforeEach(() => {
    activeServiceHolder.current = createDefaultTestService.factory!();
    navigationState.pathname = "/doi-ngay-am-duong";
  });

  afterEach(() => {
    process.env.APP_ENV = originalEnv.APP_ENV;
    process.env.ALLOW_INDEXING = originalEnv.ALLOW_INDEXING;
    process.env.SITE_URL = originalEnv.SITE_URL;
  });

  it("renders ConverterPageView and DoiNgayAmDuongPage SSR with single <h1>, 2-level breadcrumb, activeNav='converter', AST-MOTIF-01, SourceNote, and methodology note without mockup placeholders", async () => {
    const metaRes = await activeServiceHolder.current.getCalendarMeta();
    const monthsRes = await activeServiceHolder.current.getLunarMonthOptionsView(2026);
    expect(metaRes.ok).toBe(true);
    expect(monthsRes.ok).toBe(true);
    if (!metaRes.ok || !monthsRes.ok) {
      return;
    }

    const viewHtml = renderToStaticMarkup(
      <ConverterPageView
        meta={metaRes.data.data}
        vnToday={{ year: 2026, month: 12, day: 18 }}
        initialLunarMonths={monthsRes.data.data}
      />,
    );

    const h1Matches = viewHtml.match(/<h1\b/g) ?? [];
    expect(h1Matches).toHaveLength(1);
    expect(viewHtml).toContain("Đổi ngày âm dương");
    expect(viewHtml).toContain('data-lv-screen="SCR-05"');

    // 2-level breadcrumb: Trang chủ / › Đổi ngày âm dương
    const breadcrumbs = buildConverterBreadcrumbs();
    expect(breadcrumbs).toEqual([
      { label: "Trang chủ", href: "/" },
      { label: "Đổi ngày âm dương" },
    ]);
    expect(viewHtml).toContain('href="/"');
    expect(viewHtml).toContain("Trang chủ");
    expect(viewHtml).toContain('aria-current="page"');

    // activeNav="converter"
    expect(viewHtml).toMatch(/aria-current="page"[^>]*href="\/doi-ngay-am-duong"/);

    // AST-MOTIF-01 decorative motif (CSS hides < 768px)
    expect(viewHtml).toContain("lv-motif lv-converter__motif");

    // No mockup placeholders or hardcoded 01/01/2026 -> 17/02/2026
    expect(viewHtml).not.toContain("Minh họa");
    expect(viewHtml).not.toContain("01/01/2026");

    // Methodology note & SourceNote
    expect(viewHtml).toContain("Ghi chú phương pháp tính");
    expect(viewHtml).toContain("Asia/Ho_Chi_Minh (UTC+7)");
    expect(viewHtml).toContain("astronomy-engine");
    expect(viewHtml).toContain("isLeapMonth");
    expect(viewHtml).toContain('href="/gioi-thieu#phuong-phap"');
    expect(viewHtml).toContain("Nguồn dữ liệu &amp; Quy chuẩn");
    expect(viewHtml).toContain("v2026.2");

    // Full route page renders JSON-LD BreadcrumbList + ConverterPageView
    const pageElement = await DoiNgayAmDuongPage();
    const pageHtml = renderToStaticMarkup(pageElement);
    expect(pageHtml).toContain('type="application/ld+json"');
    expect(pageHtml).toContain('"@type":"BreadcrumbList"');
    expect(pageHtml).toContain('"name":"Đổi ngày âm dương"');
    expect(pageHtml).toContain("Chưa có kết quả");
    expect(converterDynamic).toBe("force-dynamic");
  });

  it("produces accurate SEO metadata, canonical /doi-ngay-am-duong, robots policy, and 503 outage fallback", async () => {
    process.env.SITE_URL = "https://lichviet.example";
    process.env.APP_ENV = "production";
    process.env.ALLOW_INDEXING = "true";

    const prodMeta = await generateMetadata();
    expect(prodMeta.title).toBe("Đổi ngày âm dương (1901–2100) — Lịch Việt");
    expect(prodMeta.alternates?.canonical).toBe("/doi-ngay-am-duong");
    expect(prodMeta.robots).toEqual({ index: true, follow: true });
    expect(resolveStaticPageRobotsMetadata(true)).toEqual({ index: true, follow: true });
    expect(resolveStaticPageRobotsMetadata(false)).toEqual({ index: false, follow: false });

    process.env.APP_ENV = "staging";
    process.env.ALLOW_INDEXING = "false";
    const stagingMeta = await generateMetadata();
    expect(stagingMeta.robots).toEqual({ index: false, follow: false });

    // Outage 503 fallback
    activeServiceHolder.current = createFailingService();
    const outageMeta = await generateMetadata();
    expect(outageMeta.robots).toEqual({ index: false, follow: false });
    expect(outageMeta.alternates?.canonical).toBe("/doi-ngay-am-duong");

    const outageHtml = renderToStaticMarkup(await DoiNgayAmDuongPage());
    expect(outageHtml).toContain('data-lv-screen="SCR-07"');
    expect(outageHtml).toContain('data-lv-converter-state="unavailable"');
    expect(outageHtml).toContain("Chưa thể tải công cụ đổi ngày âm dương");
    expect(outageHtml).toContain('href="/doi-ngay-am-duong"');
    expect(outageHtml).toContain('href="/"');
    expect(outageHtml).not.toContain("17/02/2026");
  });

  it("renders all 6 ConverterResultCard states with persistent role='region' aria-live='polite' and disables actions unless success", () => {
    const baseState = createInitialConverterState("solar-to-lunar");

    // 1. Empty
    const emptyHtml = renderToStaticMarkup(<ConverterResultCard state={baseState} />);
    expect(emptyHtml).toContain('role="region"');
    expect(emptyHtml).toContain('aria-live="polite"');
    expect(emptyHtml).toContain('data-lv-converter-result="empty"');
    expect(emptyHtml).toContain("Chưa có kết quả");
    expect(emptyHtml).not.toContain('href="/lich-ngay/');
    expect(emptyHtml).toMatch(/disabled[^>]*>[\s\S]*Xem lịch ngày/);
    expect(emptyHtml).toMatch(/disabled[^>]*>[\s\S]*Sao chép kết quả/);

    // 2. Loading
    const loadingState: ConverterWorkspaceState = { ...baseState, requestState: "loading" };
    const loadingHtml = renderToStaticMarkup(<ConverterResultCard state={loadingState} />);
    expect(loadingHtml).toContain('aria-busy="true"');
    expect(loadingHtml).toContain('data-lv-result-skeleton="true"');
    expect(loadingHtml).toContain("Đang chuyển đổi ngày...");
    expect(loadingHtml).not.toContain('href="/lich-ngay/');

    // 3. Validation Error
    const validationState: ConverterWorkspaceState = {
      ...baseState,
      requestState: "validation-error",
      fieldErrors: { day: "Ngày 31 không tồn tại trong tháng 2 năm 2026." },
    };
    const validationHtml = renderToStaticMarkup(<ConverterResultCard state={validationState} />);
    expect(validationHtml).toContain('data-lv-converter-result="validation-error"');
    expect(validationHtml).toContain("Vui lòng kiểm tra ngày đã nhập");
    expect(validationHtml).not.toContain('href="/lich-ngay/');

    // 4. Out-of-Range
    const outOfRangeState: ConverterWorkspaceState = {
      ...baseState,
      requestState: "out-of-range",
      fieldErrors: { year: "Ngày nằm ngoài phạm vi năm hỗ trợ (1901–2100)." },
      formError: "Ngày nằm ngoài phạm vi năm hỗ trợ (1901–2100).",
    };
    const outOfRangeHtml = renderToStaticMarkup(
      <ConverterResultCard
        state={outOfRangeState}
        supportedRange={{ minSolarYear: 1901, maxSolarYear: 2100 }}
        onAdjustDate={() => {}}
      />,
    );
    expect(outOfRangeHtml).toContain('data-lv-converter-result="out-of-range"');
    expect(outOfRangeHtml).toContain("1901–2100");
    expect(outOfRangeHtml).toContain("Điều chỉnh lại ngày");
    expect(outOfRangeHtml).not.toContain('href="/lich-ngay/');

    // 5. API Error
    const apiErrorState: ConverterWorkspaceState = {
      ...baseState,
      requestState: "api-error",
      formError: "Chưa thể đổi ngày lúc này. Vui lòng thử lại.",
    };
    const apiErrorHtml = renderToStaticMarkup(
      <ConverterResultCard state={apiErrorState} onRetry={() => {}} />,
    );
    expect(apiErrorHtml).toContain('data-lv-converter-result="api-error"');
    expect(apiErrorHtml).toContain('role="alert"');
    expect(apiErrorHtml).toContain("Chưa thể đổi ngày lúc này. Vui lòng thử lại.");
    expect(apiErrorHtml).toContain("Thử lại");
    expect(apiErrorHtml).not.toContain('href="/lich-ngay/');
  });

  it("renders success state accurately in both directions for real calendar fixtures, leap months, day links, copy summaries, and FR-07 unavailable", async () => {
    const s2l2026 = await loadRealSolarToLunar({ year: 2026, month: 2, day: 17 });
    const l2s2026 = await loadRealLunarToSolar({
      year: 2026,
      month: 1,
      day: 1,
      isLeapMonth: false,
    });
    const s2l2033 = await loadRealSolarToLunar({ year: 2033, month: 12, day: 22 });
    const l2s2033 = await loadRealLunarToSolar({
      year: 2033,
      month: 11,
      day: 1,
      isLeapMonth: true,
    });
    const s2l2007 = await loadRealSolarToLunar({ year: 2007, month: 2, day: 17 });
    const l2s2007 = await loadRealLunarToSolar({
      year: 2007,
      month: 1,
      day: 1,
      isLeapMonth: false,
    });
    const s2l1985 = await loadRealSolarToLunar({ year: 1985, month: 1, day: 21 });
    const l2s1985 = await loadRealLunarToSolar({
      year: 1985,
      month: 1,
      day: 1,
      isLeapMonth: false,
    });

    // Assert fixture parity from engine (VN UTC+7: 1985-01-21 is Tết Ất Sửu 1985-01-01)
    expect(s2l2026.data.lunar).toEqual({ year: 2026, month: 1, day: 1, isLeapMonth: false });
    expect(l2s2026.data.solar).toEqual({ year: 2026, month: 2, day: 17 });
    expect(s2l2033.data.lunar).toEqual({ year: 2033, month: 11, day: 1, isLeapMonth: true });
    expect(l2s2033.data.solar).toEqual({ year: 2033, month: 12, day: 22 });
    expect(s2l2007.data.lunar).toEqual({ year: 2007, month: 1, day: 1, isLeapMonth: false });
    expect(l2s2007.data.solar).toEqual({ year: 2007, month: 2, day: 17 });
    expect(s2l1985.data.lunar).toEqual({ year: 1985, month: 1, day: 1, isLeapMonth: false });
    expect(l2s1985.data.solar).toEqual({ year: 1985, month: 1, day: 21 });

    // Solar -> Lunar card for 2026-02-17
    const successState2026: ConverterWorkspaceState = {
      ...createInitialConverterState("solar-to-lunar", { day: "17", month: "2", year: "2026" }),
      requestState: "success",
      result: s2l2026,
    };
    const html2026 = renderToStaticMarkup(<ConverterResultCard state={successState2026} />);
    expect(html2026).toContain('data-lv-converter-result="success"');
    expect(html2026).toContain("Dương lịch: 17/02/2026");
    expect(html2026).toContain("01/01/2026");
    expect(html2026).toContain('href="/lich-ngay/2026-02-17"');
    expect(html2026).toContain("Xem lịch ngày");
    expect(html2026).toContain("Sao chép kết quả");
    expect(html2026).not.toContain('disabled=""');
    expect(html2026).toContain("Can Chi (tham khảo):");
    expect(html2026).toContain(CULTURAL_DISCLAIMER_TEXT);

    // Lunar -> Solar leap month card for 2033-11-01 nhuận -> 2033-12-22
    const successState2033Leap: ConverterWorkspaceState = {
      ...createInitialConverterState("lunar-to-solar", {
        day: "1",
        month: "11",
        year: "2033",
        leapChoice: "leap",
      }),
      requestState: "success",
      result: l2s2033,
    };
    const html2033 = renderToStaticMarkup(<ConverterResultCard state={successState2033Leap} />);
    expect(html2033).toContain("Âm lịch: 01/11/2033 · Tháng nhuận");
    expect(html2033).toContain("22/12/2033");
    expect(html2033).toContain("Tháng nhuận");
    expect(html2033).toContain('href="/lich-ngay/2033-12-22"');
    expect(html2033).not.toContain("month=13");
    expect(html2033).not.toContain("/13/");

    // Copy summary helper checks
    const summary2026 = buildCopyResultSummary(s2l2026);
    expect(summary2026).toContain("17/02/2026");
    expect(summary2026).toContain("01/01/2026");
    expect(summary2026).toContain("/lich-ngay/2026-02-17");

    const summary2033Leap = buildCopyResultSummary(l2s2033, "https://lichviet.example");
    expect(summary2033Leap).toContain("01/11/2033");
    expect(summary2033Leap).toContain("Tháng nhuận");
    expect(summary2033Leap).toContain("22/12/2033");
    expect(summary2033Leap).toContain("https://lichviet.example/lich-ngay/2033-12-22");
    expect(summary2033Leap).not.toContain("13/2033");

    // Tết Ất Sửu 1985-01-21 <-> 1985-01-01 (VN UTC+7)
    const summary1985 = buildCopyResultSummary(s2l1985);
    expect(summary1985).toContain("21/01/1985");
    expect(summary1985).toContain("01/01/1985");
    expect(summary1985).toContain("/lich-ngay/1985-01-21");

    // 2007-02-17 <-> 2007-01-01
    const summary2007 = buildCopyResultSummary(l2s2007);
    expect(summary2007).toContain("17/02/2007");
    expect(summary2007).toContain("01/01/2007");
    expect(summary2007).toContain("/lich-ngay/2007-02-17");

    // v2026.1 FR-07 unavailable must keep conversion result & links intact
    activeServiceHolder.current = createServiceForVersion("v2026.1");
    const s2lV1 = await loadRealSolarToLunar({ year: 2026, month: 2, day: 17 });
    expect(s2lV1.data.canChi.status).toBe("unavailable");
    const htmlV1 = renderToStaticMarkup(
      <ConverterResultCard
        state={{
          ...createInitialConverterState("solar-to-lunar"),
          requestState: "success",
          result: s2lV1,
        }}
      />,
    );
    expect(htmlV1).toContain("01/01/2026");
    expect(htmlV1).toContain('href="/lich-ngay/2026-02-17"');
    expect(htmlV1).toContain('data-lv-cultural-status="unavailable"');
    expect(htmlV1).toContain('href="/gioi-thieu#van-hoa"');
  });

  it("fixes W10 Minor async 422 focus via pendingFocusFieldRef + useEffect and resolves server error focus fields", () => {
    const formSource = fs.readFileSync(
      path.join(WEB_ROOT, "src/features/converter/ConverterForm.tsx"),
      "utf8",
    );
    expect(formSource).toContain("pendingFocusFieldRef");
    expect(formSource).toContain("useEffect");
    expect(formSource).not.toContain("let firstServerErrorField");

    // Async 422 responses map to the exact first error field for focus management
    const baseState = createInitialConverterState("lunar-to-solar", {
      day: "30",
      month: "2",
      year: "2026",
      leapChoice: "regular",
    });

    const invalidLunarDay = mapApiErrorToConverterState(baseState, 422, {
      code: "INVALID_LUNAR_DAY",
      message: "Tháng 2 âm lịch chỉ có 29 ngày.",
      fields: { day: "Tháng 2 âm lịch chỉ có 29 ngày." },
    });
    expect(invalidLunarDay.requestState).toBe("validation-error");
    expect(getFirstErrorField(invalidLunarDay.fieldErrors)).toBe("day");

    const invalidLeap = mapApiErrorToConverterState(baseState, 422, {
      code: "INVALID_LEAP_MONTH",
      message: "Năm 2026 không có tháng 6 nhuận.",
      fields: { isLeapMonth: "Năm 2026 không có tháng 6 nhuận." },
    });
    expect(invalidLeap.requestState).toBe("validation-error");
    expect(getFirstErrorField(invalidLeap.fieldErrors)).toBe("isLeapMonth");

    const outOfRange = mapApiErrorToConverterState(baseState, 422, {
      code: "OUT_OF_SUPPORTED_RANGE",
      message: "Ngoài phạm vi năm hỗ trợ (1901–2100).",
      fields: { date: "Ngoài phạm vi năm hỗ trợ (1901–2100)." },
    });
    expect(outOfRange.requestState).toBe("out-of-range");
    expect(getFirstErrorField(outOfRange.fieldErrors)).toBe("year");

    // Interactive client SSR renders both ConverterForm and ConverterResultCard
    const interactiveHtml = renderToStaticMarkup(
      <ConverterInteractiveClient supportedRange={{ minSolarYear: 1901, maxSolarYear: 2100 }} />,
    );
    expect(interactiveHtml).toContain("Đổi ngày âm dương");
    expect(interactiveHtml).toContain("Kết quả chuyển đổi");
    expect(interactiveHtml).toContain("Chưa có kết quả");
  });
});

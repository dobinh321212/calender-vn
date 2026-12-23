import fs from "node:fs";
import path from "node:path";
import type { Result, RuleRepository, RuleSnapshot } from "@lich-viet/calendar-engine";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  FormField,
  getFormFieldAriaProps,
  resolveSegmentedToggleNextIndex,
  SegmentedToggle,
} from "@/components/form";
import {
  applyDirectionChange,
  applyInputFieldChange,
  ConverterForm,
  createConverterRequestCoordinator,
  createInitialConverterState,
  getLeapMonthNoteVi,
  mapApiErrorToConverterState,
  reconcileLoadedLunarMonths,
  resetConverterState,
  validateLunarInput,
  validateSolarInput,
  type ConverterResultData,
} from "@/features/converter";
import type { LunarMonthOptionDto } from "@/lib/calendar";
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

vi.mock("@/server/calendar", async (importOriginal) => {
  const actual = await importOriginal<typeof CalendarServerModule>();
  return {
    ...actual,
    convertSolarToLunar: (solar: Parameters<CalendarService["convertSolarToLunar"]>[0]) =>
      activeServiceHolder.current.convertSolarToLunar(solar),
    convertSolarToLunarView: (solar: Parameters<CalendarService["convertSolarToLunarView"]>[0]) =>
      activeServiceHolder.current.convertSolarToLunarView(solar),
    convertLunarToSolar: (lunar: Parameters<CalendarService["convertLunarToSolar"]>[0]) =>
      activeServiceHolder.current.convertLunarToSolar(lunar),
    convertLunarToSolarView: (lunar: Parameters<CalendarService["convertLunarToSolarView"]>[0]) =>
      activeServiceHolder.current.convertLunarToSolarView(lunar),
    getLunarMonthOptions: (lunarYear: number) =>
      activeServiceHolder.current.getLunarMonthOptions(lunarYear),
    getLunarMonthOptionsView: (lunarYear: number) =>
      activeServiceHolder.current.getLunarMonthOptionsView(lunarYear),
  };
});

import { GET as getLunarToSolarRoute } from "@/app/api/v1/calendar/convert/lunar-to-solar/route";
import { GET as getSolarToLunarRoute } from "@/app/api/v1/calendar/convert/solar-to-lunar/route";
import { GET as getLunarMonthsRoute } from "@/app/api/v1/calendar/lunar-months/[lunarYear]/route";

const WEB_ROOT = path.resolve(__dirname, "..");

function createServiceForVersion(version: "v2026.1" | "v2026.2" = "v2026.2"): CalendarService {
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
    nowProvider: () => new Date("2026-12-18T10:00:00.000Z"),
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

async function loadRealLunarMonths(lunarYear: number): Promise<readonly LunarMonthOptionDto[]> {
  const res = await activeServiceHolder.current.getLunarMonthOptionsView(lunarYear);
  expect(res.ok).toBe(true);
  if (!res.ok) {
    throw new Error(`Failed loading lunar months for ${lunarYear}`);
  }
  return res.data.data.months;
}

describe("Shared Form Components (FormField & SegmentedToggle)", () => {
  it("renders FormField with required asterisk, htmlFor, aria-invalid, aria-describedby, and role=alert error", () => {
    const aria = getFormFieldAriaProps({
      id: "test-day",
      required: true,
      hint: "Nhập ngày 1–31",
      error: "Ngày không hợp lệ.",
    });

    expect(aria).toEqual({
      id: "test-day",
      "aria-required": true,
      "aria-invalid": true,
      "aria-describedby": "test-day-hint test-day-error",
    });

    const html = renderToStaticMarkup(
      <FormField
        id="test-day"
        label="Ngày"
        required
        hint="Nhập ngày 1–31"
        error="Ngày không hợp lệ."
      >
        {(props) => <input {...props} type="text" defaultValue="30" />}
      </FormField>,
    );

    expect(html).toContain('for="test-day"');
    expect(html).toContain(">*</span>");
    expect(html).toContain('aria-required="true"');
    expect(html).toContain('aria-invalid="true"');
    expect(html).toContain('aria-describedby="test-day-hint test-day-error"');
    expect(html).toContain('id="test-day-error"');
    expect(html).toContain('role="alert"');
    expect(html).toContain("Ngày không hợp lệ.");
  });

  it("renders SegmentedToggle with WAI-ARIA tablist/tab attributes and keyboard index helper", () => {
    const html = renderToStaticMarkup(
      <SegmentedToggle
        options={[
          { value: "solar-to-lunar", label: "Dương → Âm" },
          { value: "lunar-to-solar", label: "Âm → Dương" },
        ]}
        value="lunar-to-solar"
        onChange={() => {}}
        ariaLabel="Chiều chuyển đổi lịch"
        controlsId="panel-1"
      />,
    );

    expect(html).toContain('role="tablist"');
    expect(html).toContain('aria-label="Chiều chuyển đổi lịch"');
    expect(html).toContain('role="tab"');
    expect(html).toContain('aria-selected="false"');
    expect(html).toContain('aria-selected="true"');
    expect(html).toContain('aria-controls="panel-1"');

    expect(resolveSegmentedToggleNextIndex("ArrowRight", 0, 2)).toBe(1);
    expect(resolveSegmentedToggleNextIndex("ArrowRight", 1, 2)).toBe(0);
    expect(resolveSegmentedToggleNextIndex("ArrowLeft", 0, 2)).toBe(1);
    expect(resolveSegmentedToggleNextIndex("Home", 1, 2)).toBe(0);
    expect(resolveSegmentedToggleNextIndex("End", 0, 2)).toBe(1);
    expect(resolveSegmentedToggleNextIndex("Enter", 0, 2)).toBeNull();
  });
});

describe("Converter State, Validation & Stale Clearing (converter-state.ts)", () => {
  beforeEach(() => {
    activeServiceHolder.current = createDefaultTestService.factory!();
  });

  it("rejects impossible solar dates (2026-02-30, 2026-02-29, 1900-02-29) without normalizing and accepts 2024-02-29", () => {
    const feb30 = validateSolarInput({ day: "30", month: "2", year: "2026" });
    expect(feb30.ok).toBe(false);
    if (!feb30.ok) {
      expect(feb30.requestState).toBe("validation-error");
      expect(feb30.firstErrorField).toBe("day");
      expect(feb30.fieldErrors.day).toContain("không tồn tại trong tháng 2 năm 2026");
    }

    const feb29NonLeap = validateSolarInput({ day: "29", month: "2", year: "2026" });
    expect(feb29NonLeap.ok).toBe(false);
    if (!feb29NonLeap.ok) {
      expect(feb29NonLeap.firstErrorField).toBe("day");
    }

    const feb29Century1900 = validateSolarInput({ day: "29", month: "2", year: "1900" });
    expect(feb29Century1900.ok).toBe(false);
    if (!feb29Century1900.ok) {
      expect(feb29Century1900.firstErrorField).toBe("day");
    }

    const feb29Leap = validateSolarInput({ day: "29", month: "2", year: "2024" });
    expect(feb29Leap).toEqual({
      ok: true,
      value: { year: 2024, month: 2, day: 29 },
    });

    const outOfRangeLow = validateSolarInput({ day: "31", month: "12", year: "1900" });
    expect(outOfRangeLow.ok).toBe(false);
    if (!outOfRangeLow.ok) {
      expect(outOfRangeLow.requestState).toBe("out-of-range");
      expect(outOfRangeLow.firstErrorField).toBe("year");
    }

    const outOfRangeHigh = validateSolarInput({ day: "1", month: "1", year: "2101" });
    expect(outOfRangeHigh.ok).toBe(false);
    if (!outOfRangeHigh.ok) {
      expect(outOfRangeHigh.requestState).toBe("out-of-range");
      expect(outOfRangeHigh.firstErrorField).toBe("year");
    }
  });

  it("validates lunar dates against real LunarMonthOptionDto[] (rejects day 31, month 13, day 30 in 29-day month, invalid leap months)", async () => {
    const months2026 = await loadRealLunarMonths(2026);
    const months2033 = await loadRealLunarMonths(2033);
    const months2025 = await loadRealLunarMonths(2025);

    expect(getLeapMonthNoteVi(months2025, 2025)).toBe("Năm 2025 có tháng 6 nhuận.");
    expect(getLeapMonthNoteVi(months2033, 2033)).toBe("Năm 2033 có tháng 11 nhuận.");
    expect(getLeapMonthNoteVi(months2026, 2026)).toBe("Năm âm lịch 2026 không có tháng nhuận.");

    // Day 31 lunar rejected
    const day31 = validateLunarInput(
      { day: "31", month: "1", year: "2026", leapChoice: "regular" },
      months2026,
    );
    expect(day31.ok).toBe(false);
    if (!day31.ok) {
      expect(day31.firstErrorField).toBe("day");
    }

    // Month 13 explicitly rejected
    const month13 = validateLunarInput(
      { day: "1", month: "13", year: "2026", leapChoice: "regular" },
      months2026,
    );
    expect(month13.ok).toBe(false);
    if (!month13.ok) {
      expect(month13.firstErrorField).toBe("month");
      expect(month13.fieldErrors.month).toContain("Không dùng tháng 13");
    }

    // Day 30 in an actual 29-day lunar month of 2026 rejected
    const shortMonth2026 = months2026.find((m) => m.daysInMonth === 29);
    expect(shortMonth2026).toBeDefined();
    if (shortMonth2026) {
      const day30InShortMonth = validateLunarInput(
        {
          day: "30",
          month: String(shortMonth2026.month),
          year: "2026",
          leapChoice: shortMonth2026.isLeapMonth ? "leap" : "regular",
        },
        months2026,
      );
      expect(day30InShortMonth.ok).toBe(false);
      if (!day30InShortMonth.ok) {
        expect(day30InShortMonth.firstErrorField).toBe("day");
        expect(day30InShortMonth.fieldErrors.day).toContain("chỉ có 29 ngày");
      }
    }

    // Day 30 in an actual 30-day lunar month of 2026 accepted
    const longMonth2026 = months2026.find((m) => m.daysInMonth === 30);
    expect(longMonth2026).toBeDefined();
    if (longMonth2026) {
      const day30InLongMonth = validateLunarInput(
        {
          day: "30",
          month: String(longMonth2026.month),
          year: "2026",
          leapChoice: longMonth2026.isLeapMonth ? "leap" : "regular",
        },
        months2026,
      );
      expect(day30InLongMonth.ok).toBe(true);
    }

    // Leap month in non-leap year 2026 rejected
    const leapIn2026 = validateLunarInput(
      { day: "15", month: "6", year: "2026", leapChoice: "leap" },
      months2026,
    );
    expect(leapIn2026.ok).toBe(false);
    if (!leapIn2026.ok) {
      expect(leapIn2026.firstErrorField).toBe("isLeapMonth");
      expect(leapIn2026.fieldErrors.isLeapMonth).toContain("2026 không có tháng 6 nhuận");
    }

    // 2033-11 leap accepted vs 2033-05 leap rejected
    const leap2033Month11 = validateLunarInput(
      { day: "1", month: "11", year: "2033", leapChoice: "leap" },
      months2033,
    );
    expect(leap2033Month11).toEqual({
      ok: true,
      value: { year: 2033, month: 11, day: 1, isLeapMonth: true },
    });

    const leap2033Month5 = validateLunarInput(
      { day: "1", month: "5", year: "2033", leapChoice: "leap" },
      months2033,
    );
    expect(leap2033Month5.ok).toBe(false);
    if (!leap2033Month5.ok) {
      expect(leap2033Month5.firstErrorField).toBe("isLeapMonth");
      expect(leap2033Month5.fieldErrors.isLeapMonth).toContain("2033 không có tháng 5 nhuận");
    }
  });

  it("clears stale result immediately on any field change or direction change, never silently resets leapChoice, and resets cleanly", async () => {
    const months2033 = await loadRealLunarMonths(2033);
    const months2026 = await loadRealLunarMonths(2026);

    const fakeResult: ConverterResultData = {
      direction: "lunar-to-solar",
      data: {
        lunar: { year: 2033, month: 11, day: 1, isLeapMonth: true },
        solar: { year: 2033, month: 12, day: 22 },
        weekday: 4,
        lunarLabelVi: "Ngày 01 Tháng 11 nhuận năm 2033",
        canChi: { status: "unavailable", reason: "unavailable" },
        holidays: [],
        dayDetailPath: "/lich-ngay/2033-12-22",
        rulesVersion: "v2026.2",
      },
    };

    const successState = {
      ...createInitialConverterState("lunar-to-solar", {
        day: "1",
        month: "11",
        year: "2033",
        leapChoice: "leap",
      }),
      requestState: "success" as const,
      result: fakeResult,
    };

    // Changing day clears stale result immediately
    const afterDayEdit = applyInputFieldChange(successState, "day", "2", months2033);
    expect(afterDayEdit.result).toBeNull();
    expect(afterDayEdit.requestState).toBe("empty");
    expect(afterDayEdit.values.day).toBe("2");

    // Changing month from 11 to 5 while leapChoice === "leap" invalidates leapChoice to null (NOT "regular")
    const afterMonthEdit = applyInputFieldChange(successState, "month", "5", months2033);
    expect(afterMonthEdit.result).toBeNull();
    expect(afterMonthEdit.values.leapChoice).toBeNull();
    expect(afterMonthEdit.fieldErrors.isLeapMonth).toContain("không có tháng 5 nhuận");

    // Changing year asynchronously to 2026 reconciles leapChoice === "leap" to null without silently flipping to regular
    const afterYearEditBeforeFetch = applyInputFieldChange(successState, "year", "2026", null);
    expect(afterYearEditBeforeFetch.result).toBeNull();
    const afterMonths2026Loaded = reconcileLoadedLunarMonths(
      afterYearEditBeforeFetch,
      2026,
      months2026,
    );
    expect(afterMonths2026Loaded.values.leapChoice).toBeNull();
    expect(afterMonths2026Loaded.fieldErrors.isLeapMonth).toContain("2026 không có tháng 11 nhuận");

    // Switching direction clears stale result and errors
    const afterDirChange = applyDirectionChange(successState, "solar-to-lunar");
    expect(afterDirChange.direction).toBe("solar-to-lunar");
    expect(afterDirChange.result).toBeNull();
    expect(afterDirChange.requestState).toBe("empty");
    expect(afterDirChange.fieldErrors).toEqual({});

    // Reset clears inputs, errors, and result
    const afterReset = resetConverterState("lunar-to-solar");
    expect(afterReset.values).toEqual({
      day: "",
      month: "",
      year: "",
      leapChoice: "regular",
    });
    expect(afterReset.result).toBeNull();
    expect(afterReset.requestState).toBe("empty");
  });

  it("prevents async race conditions for both convert and lunar-months requests using AbortController + requestId", async () => {
    const coordinator = createConverterRequestCoordinator();

    // 1. Out-of-order convert requests: request #1 resolves AFTER request #2 starts
    let resolveFirst!: (res: Response) => void;
    let resolveSecond!: (res: Response) => void;
    const signals: AbortSignal[] = [];

    const mockConvertFetch = vi.fn((_url: string, init?: RequestInit) => {
      if (init?.signal) {
        signals.push(init.signal);
      }
      if (mockConvertFetch.mock.calls.length === 1) {
        return new Promise<Response>((resolve) => {
          resolveFirst = resolve;
        });
      }
      return new Promise<Response>((resolve) => {
        resolveSecond = resolve;
      });
    });

    const p1 = coordinator.submitConvert(
      { direction: "solar-to-lunar", solar: { year: 2026, month: 2, day: 17 } },
      mockConvertFetch,
    );
    const p2 = coordinator.submitConvert(
      { direction: "solar-to-lunar", solar: { year: 2033, month: 12, day: 22 } },
      mockConvertFetch,
    );

    expect(signals[0]?.aborted).toBe(true);
    expect(signals[1]?.aborted).toBe(false);

    // Resolve request #2 first, then stale request #1 late
    resolveSecond(
      new Response(
        JSON.stringify({
          data: {
            solar: { year: 2033, month: 12, day: 22 },
            lunar: { year: 2033, month: 11, day: 1, isLeapMonth: true },
            weekday: 4,
            lunarLabelVi: "Ngày 01 Tháng 11 nhuận năm 2033",
            canChi: { status: "unavailable", reason: "test" },
            holidays: [],
            dayDetailPath: "/lich-ngay/2033-12-22",
            rulesVersion: "v2026.2",
          },
        }),
        { status: 200 },
      ),
    );
    resolveFirst(
      new Response(
        JSON.stringify({
          data: {
            solar: { year: 2026, month: 2, day: 17 },
            lunar: { year: 2026, month: 1, day: 1, isLeapMonth: false },
            weekday: 2,
            lunarLabelVi: "Ngày 01 Tháng 1 năm 2026",
            canChi: { status: "unavailable", reason: "test" },
            holidays: [],
            dayDetailPath: "/lich-ngay/2026-02-17",
            rulesVersion: "v2026.2",
          },
        }),
        { status: 200 },
      ),
    );

    const [outcome1, outcome2] = await Promise.all([p1, p2]);
    expect(outcome1).toEqual({ kind: "stale-ignored" });
    expect(outcome2.kind).toBe("applied");
    expect(outcome2.result?.data.solar).toEqual({ year: 2033, month: 12, day: 22 });

    // 2. Out-of-order lunar-months requests
    let resolveMonths1!: (res: Response) => void;
    let resolveMonths2!: (res: Response) => void;
    const monthSignals: AbortSignal[] = [];

    const mockMonthsFetch = vi.fn((_url: string, init?: RequestInit) => {
      if (init?.signal) {
        monthSignals.push(init.signal);
      }
      if (mockMonthsFetch.mock.calls.length === 1) {
        return new Promise<Response>((resolve) => {
          resolveMonths1 = resolve;
        });
      }
      return new Promise<Response>((resolve) => {
        resolveMonths2 = resolve;
      });
    });

    const m1 = coordinator.fetchLunarMonths(2026, mockMonthsFetch);
    const m2 = coordinator.fetchLunarMonths(2033, mockMonthsFetch);

    expect(monthSignals[0]?.aborted).toBe(true);
    expect(monthSignals[1]?.aborted).toBe(false);

    resolveMonths1(
      new Response(JSON.stringify({ data: { lunarYear: 2026, months: [] } }), { status: 200 }),
    );
    resolveMonths2(
      new Response(JSON.stringify({ data: { lunarYear: 2033, months: [] } }), { status: 200 }),
    );

    const [mOutcome1, mOutcome2] = await Promise.all([m1, m2]);
    expect(mOutcome1).toEqual({ kind: "stale-ignored" });
    expect(mOutcome2).toEqual({ kind: "applied", data: { lunarYear: 2033, months: [] } });

    // 3. mapApiErrorToConverterState maps 422 / 429 / 503 cleanly
    const baseState = createInitialConverterState("lunar-to-solar");
    const err422 = mapApiErrorToConverterState(baseState, 422, {
      code: "INVALID_LEAP_MONTH",
      message: "Năm 2026 không có tháng 6 nhuận.",
      fields: { isLeapMonth: "Năm 2026 không có tháng 6 nhuận." },
    });
    expect(err422.requestState).toBe("validation-error");
    expect(err422.fieldErrors.isLeapMonth).toContain("2026 không có tháng 6 nhuận");

    const err429 = mapApiErrorToConverterState(baseState, 429, {
      code: "RATE_LIMITED",
      message: "Too fast",
    });
    expect(err429.requestState).toBe("api-error");
    expect(err429.formError).toContain("quá nhanh");
  });
});

describe("ConverterForm SSR Markup, Accessibility & Responsive CSS Guardrails", () => {
  it("renders solar-to-lunar and lunar-to-solar forms without month=13 and with enabled submit button", () => {
    const solarHtml = renderToStaticMarkup(<ConverterForm />);
    expect(solarHtml).toContain('data-lv-screen="SCR-05"');
    expect(solarHtml).toContain('role="tablist"');
    expect(solarHtml).toContain("Dương → Âm");
    expect(solarHtml).toContain("Âm → Dương");
    expect(solarHtml).toContain('name="day"');
    expect(solarHtml).toContain('name="month"');
    expect(solarHtml).toContain('name="year"');
    expect(solarHtml).not.toContain('value="13"');
    expect(solarHtml).not.toContain("Loại tháng");
    expect(solarHtml).toContain(">Đổi ngày</span>");
    expect(solarHtml).toContain(">Đặt lại</span>");
    // Submit button must NOT be disabled before submitting
    expect(solarHtml).not.toMatch(/<button[^>]*class="lv-converter__submit"[^>]*disabled/);

    const lunarHtml = renderToStaticMarkup(<ConverterForm initialDirection="lunar-to-solar" />);
    expect(lunarHtml).toContain("Loại tháng");
    expect(lunarHtml).toContain("Tháng thường");
    expect(lunarHtml).toContain("Tháng nhuận");
    expect(lunarHtml).not.toContain('value="13"');
  });

  it("defines 16px inputs, >=44px touch targets, and 360-1440px overflow-safe converter CSS", () => {
    const css = fs.readFileSync(path.join(WEB_ROOT, "src/styles/globals.css"), "utf8");
    expect(css).toContain(".lv-form-input,");
    expect(css).toContain("font-size: 1rem;");
    expect(css).toContain("min-height: var(--lv-touch-min);");
    expect(css).toContain(".lv-segmented__tab");
    expect(css).toContain(".lv-converter__fields");
    expect(css).toContain("grid-template-columns: repeat(3, minmax(0, 1fr));");
  });
});

describe("OpenAPI Route Handlers (/api/v1/calendar/convert/* & /lunar-months/[lunarYear])", () => {
  beforeEach(() => {
    activeServiceHolder.current = createDefaultTestService.factory!();
  });

  afterEach(() => {
    activeServiceHolder.current = createDefaultTestService.factory!();
  });

  it("converts solar-to-lunar accurately with v2026.2 fixtures and headers", async () => {
    const res2026 = await getSolarToLunarRoute(
      new Request("http://localhost/api/v1/calendar/convert/solar-to-lunar?date=2026-02-17"),
    );
    expect(res2026.status).toBe(200);
    expect(res2026.headers.get("X-Robots-Tag")).toBe("noindex, nofollow");
    expect(res2026.headers.get("Cache-Control")).toBe("no-store");

    const body2026 = (await res2026.json()) as {
      data: {
        solar: { year: number; month: number; day: number };
        lunar: { year: number; month: number; day: number; isLeapMonth: boolean };
        dayDetailPath: string;
      };
      meta: { rulesVersion: string; requestId: string };
    };
    expect(body2026.data.solar).toEqual({ year: 2026, month: 2, day: 17 });
    expect(body2026.data.lunar).toEqual({ year: 2026, month: 1, day: 1, isLeapMonth: false });
    expect(body2026.data.dayDetailPath).toBe("/lich-ngay/2026-02-17");
    expect(body2026.meta.rulesVersion).toBe("v2026.2");

    const res2033 = await getSolarToLunarRoute(
      new Request("http://localhost/api/v1/calendar/convert/solar-to-lunar?date=2033-12-22"),
    );
    expect(res2033.status).toBe(200);
    const body2033 = (await res2033.json()) as typeof body2026;
    expect(body2033.data.lunar).toEqual({ year: 2033, month: 11, day: 1, isLeapMonth: true });

    const res2007 = await getSolarToLunarRoute(
      new Request("http://localhost/api/v1/calendar/convert/solar-to-lunar?date=2007-02-17"),
    );
    expect(res2007.status).toBe(200);
    const body2007 = (await res2007.json()) as typeof body2026;
    expect(body2007.data.lunar).toEqual({ year: 2007, month: 1, day: 1, isLeapMonth: false });
  });

  it("converts lunar-to-solar accurately for regular and leap months", async () => {
    const resTet2026 = await getLunarToSolarRoute(
      new Request(
        "http://localhost/api/v1/calendar/convert/lunar-to-solar?year=2026&month=1&day=1&isLeapMonth=0",
      ),
    );
    expect(resTet2026.status).toBe(200);
    expect(resTet2026.headers.get("X-Robots-Tag")).toBe("noindex, nofollow");
    expect(resTet2026.headers.get("Cache-Control")).toBe("no-store");

    const bodyTet2026 = (await resTet2026.json()) as {
      data: {
        solar: { year: number; month: number; day: number };
        lunar: { year: number; month: number; day: number; isLeapMonth: boolean };
        lunarLabelVi: string;
        dayDetailPath: string;
      };
    };
    expect(bodyTet2026.data.solar).toEqual({ year: 2026, month: 2, day: 17 });
    expect(bodyTet2026.data.dayDetailPath).toBe("/lich-ngay/2026-02-17");

    const resLeap2033 = await getLunarToSolarRoute(
      new Request(
        "http://localhost/api/v1/calendar/convert/lunar-to-solar?year=2033&month=11&day=1&isLeapMonth=1",
      ),
    );
    expect(resLeap2033.status).toBe(200);
    const bodyLeap2033 = (await resLeap2033.json()) as typeof bodyTet2026;
    expect(bodyLeap2033.data.solar).toEqual({ year: 2033, month: 12, day: 22 });
    expect(bodyLeap2033.data.lunar.isLeapMonth).toBe(true);
    expect(bodyLeap2033.data.lunarLabelVi).toContain("nhuận");

    const resTet2007 = await getLunarToSolarRoute(
      new Request(
        "http://localhost/api/v1/calendar/convert/lunar-to-solar?year=2007&month=1&day=1&isLeapMonth=0",
      ),
    );
    expect(resTet2007.status).toBe(200);
    const bodyTet2007 = (await resTet2007.json()) as typeof bodyTet2026;
    expect(bodyTet2007.data.solar).toEqual({ year: 2007, month: 2, day: 17 });
  });

  it("returns 422 for invalid solar/lunar inputs (month=13, INVALID_LEAP_MONTH, INVALID_LUNAR_DAY, OUT_OF_SUPPORTED_RANGE) and 503 on outage", async () => {
    // Solar invalid date (2026-02-30)
    const s2lFeb30 = await getSolarToLunarRoute(
      new Request("http://localhost/api/v1/calendar/convert/solar-to-lunar?date=2026-02-30"),
    );
    expect(s2lFeb30.status).toBe(422);
    expect(await s2lFeb30.json()).toMatchObject({
      error: { code: "INVALID_DATE", fields: { day: expect.any(String) } },
    });

    // Solar out of range (1900-12-31)
    const s2lOutRange = await getSolarToLunarRoute(
      new Request("http://localhost/api/v1/calendar/convert/solar-to-lunar?date=1900-12-31"),
    );
    expect(s2lOutRange.status).toBe(422);
    expect(await s2lOutRange.json()).toMatchObject({
      error: { code: "OUT_OF_SUPPORTED_RANGE", fields: { year: expect.any(String) } },
    });

    // Lunar month = 13 rejected
    const l2sMonth13 = await getLunarToSolarRoute(
      new Request(
        "http://localhost/api/v1/calendar/convert/lunar-to-solar?year=2026&month=13&day=1&isLeapMonth=0",
      ),
    );
    expect(l2sMonth13.status).toBe(422);
    expect(await l2sMonth13.json()).toMatchObject({
      error: { code: "INVALID_DATE", fields: { month: expect.any(String) } },
    });

    // Lunar invalid leap month (2026-06 leap)
    const l2sInvalidLeap = await getLunarToSolarRoute(
      new Request(
        "http://localhost/api/v1/calendar/convert/lunar-to-solar?year=2026&month=6&day=15&isLeapMonth=1",
      ),
    );
    expect(l2sInvalidLeap.status).toBe(422);
    expect(await l2sInvalidLeap.json()).toMatchObject({
      error: { code: "INVALID_LEAP_MONTH", fields: { isLeapMonth: expect.any(String) } },
    });

    // Lunar day 30 in an actual 29-day month -> INVALID_LUNAR_DAY
    const months2026 = await loadRealLunarMonths(2026);
    const shortMonth = months2026.find((m) => m.daysInMonth === 29)!;
    const l2sShortDay30 = await getLunarToSolarRoute(
      new Request(
        `http://localhost/api/v1/calendar/convert/lunar-to-solar?year=2026&month=${shortMonth.month}&day=30&isLeapMonth=${shortMonth.isLeapMonth ? "1" : "0"}`,
      ),
    );
    expect(l2sShortDay30.status).toBe(422);
    expect(await l2sShortDay30.json()).toMatchObject({
      error: { code: "INVALID_LUNAR_DAY", fields: { day: expect.any(String) } },
    });

    // Lunar out of range (1899)
    const l2sOutRange = await getLunarToSolarRoute(
      new Request(
        "http://localhost/api/v1/calendar/convert/lunar-to-solar?year=1899&month=1&day=1&isLeapMonth=0",
      ),
    );
    expect(l2sOutRange.status).toBe(422);
    expect(await l2sOutRange.json()).toMatchObject({
      error: { code: "OUT_OF_SUPPORTED_RANGE", fields: { year: expect.any(String) } },
    });

    // 503 DATA_UNAVAILABLE
    activeServiceHolder.current = createFailingService();
    const s2l503 = await getSolarToLunarRoute(
      new Request("http://localhost/api/v1/calendar/convert/solar-to-lunar?date=2026-02-17"),
    );
    expect(s2l503.status).toBe(503);
    expect(await s2l503.json()).toMatchObject({
      error: { code: "DATA_UNAVAILABLE" },
    });
  });

  it("returns LunarMonthOptionDto[] for valid lunarYears and 422 outside 1900..2100", async () => {
    const res2033 = await getLunarMonthsRoute(
      new Request("http://localhost/api/v1/calendar/lunar-months/2033"),
      { params: Promise.resolve({ lunarYear: "2033" }) },
    );
    expect(res2033.status).toBe(200);
    expect(res2033.headers.get("X-Robots-Tag")).toBe("noindex, nofollow");
    expect(res2033.headers.get("Cache-Control")).toContain("max-age=300");

    const body2033 = (await res2033.json()) as {
      data: { lunarYear: number; months: readonly LunarMonthOptionDto[] };
    };
    expect(body2033.data.lunarYear).toBe(2033);
    expect(body2033.data.months).toHaveLength(13);
    expect(body2033.data.months.some((m) => m.month === 11 && m.isLeapMonth)).toBe(true);
    expect(body2033.data.months.every((m) => m.month >= 1 && m.month <= 12)).toBe(true);

    const res2025 = await getLunarMonthsRoute(
      new Request("http://localhost/api/v1/calendar/lunar-months/2025"),
      { params: Promise.resolve({ lunarYear: "2025" }) },
    );
    expect(res2025.status).toBe(200);
    const body2025 = (await res2025.json()) as typeof body2033;
    expect(body2025.data.months).toHaveLength(13);
    expect(body2025.data.months.some((m) => m.month === 6 && m.isLeapMonth)).toBe(true);

    // Boundary 1900 allowed for lunar months
    const res1900 = await getLunarMonthsRoute(
      new Request("http://localhost/api/v1/calendar/lunar-months/1900"),
      { params: Promise.resolve({ lunarYear: "1900" }) },
    );
    expect(res1900.status).toBe(200);

    // 1899 & 2101 rejected with 422 OUT_OF_SUPPORTED_RANGE
    const res1899 = await getLunarMonthsRoute(
      new Request("http://localhost/api/v1/calendar/lunar-months/1899"),
      { params: Promise.resolve({ lunarYear: "1899" }) },
    );
    expect(res1899.status).toBe(422);
    expect(await res1899.json()).toMatchObject({
      error: { code: "OUT_OF_SUPPORTED_RANGE" },
    });

    const res2101 = await getLunarMonthsRoute(
      new Request("http://localhost/api/v1/calendar/lunar-months/2101"),
      { params: Promise.resolve({ lunarYear: "2101" }) },
    );
    expect(res2101.status).toBe(422);
    expect(await res2101.json()).toMatchObject({
      error: { code: "OUT_OF_SUPPORTED_RANGE" },
    });

    // Non-4-digit rejected with 422 INVALID_DATE
    const resBad = await getLunarMonthsRoute(
      new Request("http://localhost/api/v1/calendar/lunar-months/abc"),
      { params: Promise.resolve({ lunarYear: "abc" }) },
    );
    expect(resBad.status).toBe(422);
    expect(await resBad.json()).toMatchObject({
      error: { code: "INVALID_DATE" },
    });
  });
});

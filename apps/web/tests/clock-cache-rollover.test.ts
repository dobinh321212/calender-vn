import fs from "node:fs";
import path from "node:path";
import type { RuleRepository } from "@lich-viet/calendar-engine";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  createVietnamClockAdapter,
  getSafeEdgeTtlUntilVietnamMidnight,
  getSecondsUntilVietnamMidnight,
  getVietnamClockSnapshot,
  getVietnamToday,
} from "@/lib/date";
import { buildDateDependentCacheControl, buildTodayApiCacheControl } from "@/lib/seo";
import type * as CalendarServerModule from "@/server/calendar";
import { createCalendarService, type CalendarService } from "@/server/calendar";
import { FileRuleRepository, resolveDefaultCalendarDataDir } from "@/server/db";

interface ClockFixtureCase {
  readonly id: string;
  readonly operation: string;
  readonly input: {
    readonly utcInstantIso: string;
    readonly hostTimezones: readonly string[];
  };
  readonly expected: {
    readonly ok: true;
    readonly data: {
      readonly year: number;
      readonly month: number;
      readonly day: number;
    };
  };
  readonly sourceIds: readonly string[];
  readonly status: string;
}

interface GridYearClockFixtureFile {
  readonly group: string;
  readonly cases: readonly unknown[];
}

const FIXTURE_FILE_PATH = path.resolve(
  __dirname,
  "../../../packages/calendar-engine/tests/fixtures/grid-year-clock.json",
);

function isTargetClockFixture(
  entry: unknown,
  targetIds: ReadonlySet<string>,
): entry is ClockFixtureCase {
  return (
    typeof entry === "object" &&
    entry !== null &&
    "id" in entry &&
    typeof (entry as { id?: unknown }).id === "string" &&
    targetIds.has((entry as { id: string }).id)
  );
}

function loadClockRolloverFixtures(): readonly ClockFixtureCase[] {
  const raw = fs.readFileSync(FIXTURE_FILE_PATH, "utf8");
  const parsed = JSON.parse(raw) as GridYearClockFixtureFile;
  const targetIds = new Set([
    "FIX-CLOCK-ROLLOVER-BEFORE",
    "FIX-CLOCK-ROLLOVER-AFTER",
    "FIX-CLOCK-ROLLOVER-NEWYEAR",
  ]);
  const matched = parsed.cases.filter((entry): entry is ClockFixtureCase =>
    isTargetClockFixture(entry, targetIds),
  );
  if (matched.length !== 3) {
    throw new Error(
      `Expected 3 clock rollover fixtures in ${FIXTURE_FILE_PATH}, got ${matched.length}`,
    );
  }
  return matched;
}

const { activeServiceHolder } = vi.hoisted(() => {
  let service: CalendarService | null = null;
  return {
    activeServiceHolder: {
      get current(): CalendarService {
        if (!service) {
          throw new Error("Test CalendarService not initialized");
        }
        return service;
      },
      set current(next: CalendarService) {
        service = next;
      },
    },
  };
});

vi.mock("@/server/calendar", async (importOriginal) => {
  const actual = await importOriginal<typeof CalendarServerModule>();
  return {
    ...actual,
    getDayInfoForToday: () => activeServiceHolder.current.getDayInfoForToday(),
    getDayInfoBySolar: (solar: Parameters<CalendarService["getDayInfoBySolar"]>[0]) =>
      activeServiceHolder.current.getDayInfoBySolar(solar),
    getMonthGridBySolar: (year: number, month: number) =>
      activeServiceHolder.current.getMonthGridBySolar(year, month),
    getYearOverviewByYear: (year: number) =>
      activeServiceHolder.current.getYearOverviewByYear(year),
    getHolidaysByYear: (
      year: number,
      query?: Parameters<CalendarService["getHolidaysByYear"]>[1],
    ) => activeServiceHolder.current.getHolidaysByYear(year, query),
  };
});

import { GET as getDayRoute } from "@/app/api/v1/calendar/days/[date]/route";
import { GET as getHolidaysRoute } from "@/app/api/v1/calendar/holidays/[year]/route";
import { GET as getMonthAliasRoute } from "@/app/api/v1/calendar/month/route";
import { GET as getMonthsRoute } from "@/app/api/v1/calendar/months/[year]/[month]/route";
import { GET as getTodayRoute } from "@/app/api/v1/calendar/today/route";
import { GET as getYearsRoute } from "@/app/api/v1/calendar/years/[year]/route";

function createPinnedFileService(
  version: "v2026.1" | "v2026.2",
  nowProvider: () => Date,
): CalendarService {
  const fileRepo = new FileRuleRepository(resolveDefaultCalendarDataDir());
  const pinnedRepo: RuleRepository = {
    getActivePublishedSnapshot: () => fileRepo.getSnapshotByVersion(version),
    getSnapshotByVersion: (v) => fileRepo.getSnapshotByVersion(v),
    listPublishedVersions: () => fileRepo.listPublishedVersions(),
    healthCheck: async () => ({ ok: true, mode: "file", activeVersion: version }),
  };

  return createCalendarService({
    repository: pinnedRepo,
    clock: createVietnamClockAdapter(nowProvider),
    nowProvider,
  });
}

describe("Q04 — Independent Clock Rollover Fixtures & Server TZ Invariance (TC-001 / TC-021)", () => {
  const fixtures = loadClockRolloverFixtures();

  it("matches all 3 independent fixtures (FIX-CLOCK-ROLLOVER-BEFORE/AFTER/NEWYEAR) regardless of process.env.TZ", async () => {
    for (const fixture of fixtures) {
      expect(fixture.status).toBe("verified");
      expect(fixture.sourceIds.length).toBeGreaterThan(0);

      const instant = new Date(fixture.input.utcInstantIso);
      expect(getVietnamToday(instant)).toEqual(fixture.expected.data);

      const service = createPinnedFileService("v2026.2", () => instant);
      const [todayRes, homeRes] = await Promise.all([
        service.getDayInfoForToday(),
        service.getHomeView(instant),
      ]);

      expect(todayRes.ok).toBe(true);
      expect(homeRes.ok).toBe(true);
      if (!todayRes.ok || !homeRes.ok) {
        continue;
      }

      expect(todayRes.data.data.solar).toEqual(fixture.expected.data);
      expect(todayRes.data.data.isToday).toBe(true);
      expect(homeRes.data.data.todaySolar).toEqual(fixture.expected.data);
      expect(homeRes.data.data.today.dayInfo.solar).toEqual(fixture.expected.data);
      expect(homeRes.data.data.monthGrid.todaySolar).toEqual(fixture.expected.data);
    }

    const beforeFixture = fixtures.find((f) => f.id === "FIX-CLOCK-ROLLOVER-BEFORE")!;
    const afterFixture = fixtures.find((f) => f.id === "FIX-CLOCK-ROLLOVER-AFTER")!;
    const newYearFixture = fixtures.find((f) => f.id === "FIX-CLOCK-ROLLOVER-NEWYEAR")!;

    // 23:59:50 VN -> 10s remaining -> safeEdgeTtl = 8s -> never crosses 00:00:00 VN
    const beforeInstant = new Date(beforeFixture.input.utcInstantIso);
    expect(getSecondsUntilVietnamMidnight(beforeInstant)).toBe(10);
    expect(getSafeEdgeTtlUntilVietnamMidnight(beforeInstant, 300)).toBe(8);
    expect(buildTodayApiCacheControl(beforeInstant)).toBe(
      "public, max-age=0, s-maxage=8, must-revalidate",
    );

    // 00:00:05 VN -> 86395s remaining -> capped at 300s
    const afterInstant = new Date(afterFixture.input.utcInstantIso);
    expect(getSecondsUntilVietnamMidnight(afterInstant)).toBe(86_395);
    expect(buildTodayApiCacheControl(afterInstant)).toBe(
      "public, max-age=0, s-maxage=300, must-revalidate",
    );
    expect(getVietnamClockSnapshot(beforeInstant).nextMidnightUtcMs).toBe(
      Date.parse("2026-12-17T17:00:00.000Z"),
    );

    // 2027-01-01 00:00:00 VN -> 86400s remaining
    const newYearInstant = new Date(newYearFixture.input.utcInstantIso);
    expect(getSecondsUntilVietnamMidnight(newYearInstant)).toBe(86_400);
    expect(getVietnamClockSnapshot(newYearInstant).isoString).toBe("2027-01-01T00:00:00+07:00");
  });
});

describe("Q04 — API Route Cache-Control Rollover Regression Guards (S13 §6.3)", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("caps both max-age and s-maxage strictly before 00:00:00 VN on /month, /months, /days, /years, /holidays, and /today", async () => {
    // 2026-12-31 23:59:40 Asia/Ho_Chi_Minh = 2026-12-31T16:59:40.000Z
    // secondsUntilMidnight = 20s -> safeEdgeTtl = 18s (browser max-age MUST be 18, NOT 60!)
    const twentySecsBeforeNewYear = new Date("2026-12-31T16:59:40.000Z");
    vi.setSystemTime(twentySecsBeforeNewYear);
    activeServiceHolder.current = createPinnedFileService("v2026.2", () => new Date());

    const todayRes = await getTodayRoute(
      new Request("http://localhost:3000/api/v1/calendar/today"),
    );
    expect(todayRes.status).toBe(200);
    expect(todayRes.headers.get("Cache-Control")).toBe(
      "public, max-age=0, s-maxage=18, must-revalidate",
    );

    // Regression: /api/v1/calendar/month MUST cap max-age to min(60, safeEdgeTtl) = 18, never 60
    const monthAliasRes = await getMonthAliasRoute(
      new Request("http://localhost:3000/api/v1/calendar/month?year=2026&month=12"),
    );
    expect(monthAliasRes.status).toBe(200);
    expect(monthAliasRes.headers.get("Cache-Control")).toBe(
      "public, max-age=18, s-maxage=18, must-revalidate",
    );

    const monthPathRes = await getMonthsRoute(
      new Request("http://localhost:3000/api/v1/calendar/months/2027/01"),
      { params: Promise.resolve({ year: "2027", month: "01" }) },
    );
    expect(monthPathRes.status).toBe(200);
    expect(monthPathRes.headers.get("Cache-Control")).toBe(
      "public, max-age=18, s-maxage=18, must-revalidate",
    );

    // Regression: future year (2027) on 2026-12-31 23:59:40 VN MUST NOT receive historical s-maxage=3600
    const futureYearRes = await getYearsRoute(
      new Request("http://localhost:3000/api/v1/calendar/years/2027"),
      { params: Promise.resolve({ year: "2027" }) },
    );
    expect(futureYearRes.status).toBe(200);
    expect(futureYearRes.headers.get("Cache-Control")).toBe(
      "public, max-age=18, s-maxage=18, must-revalidate",
    );

    const futureHolidaysRes = await getHolidaysRoute(
      new Request("http://localhost:3000/api/v1/calendar/holidays/2027"),
      { params: Promise.resolve({ year: "2027" }) },
    );
    expect(futureHolidaysRes.status).toBe(200);
    expect(futureHolidaysRes.headers.get("Cache-Control")).toBe(
      "public, max-age=18, s-maxage=18, must-revalidate",
    );

    // Historical year (2025) & historical day (2026-02-17) remain immutable per rulesVersion
    const pastYearRes = await getYearsRoute(
      new Request("http://localhost:3000/api/v1/calendar/years/2025"),
      { params: Promise.resolve({ year: "2025" }) },
    );
    expect(pastYearRes.status).toBe(200);
    expect(pastYearRes.headers.get("Cache-Control")).toBe(
      "public, max-age=300, s-maxage=3600, stale-while-revalidate=60",
    );

    const pastDayRes = await getDayRoute(
      new Request("http://localhost:3000/api/v1/calendar/days/2026-02-17"),
      { params: Promise.resolve({ date: "2026-02-17" }) },
    );
    expect(pastDayRes.status).toBe(200);
    expect(pastDayRes.headers.get("Cache-Control")).toBe(
      "public, max-age=300, s-maxage=3600, stale-while-revalidate=60",
    );

    // Future day (2027-01-01) is capped at 18s before VN midnight
    const futureDayRes = await getDayRoute(
      new Request("http://localhost:3000/api/v1/calendar/days/2027-01-01"),
      { params: Promise.resolve({ date: "2027-01-01" }) },
    );
    expect(futureDayRes.status).toBe(200);
    expect(futureDayRes.headers.get("Cache-Control")).toBe(
      "public, max-age=18, s-maxage=18, must-revalidate",
    );

    // Within <= 5s cutoff before VN midnight (23:59:56 VN) -> all current/future routes return no-store
    vi.setSystemTime(new Date("2026-12-31T16:59:56.000Z"));
    for (const res of await Promise.all([
      getTodayRoute(new Request("http://localhost:3000/api/v1/calendar/today")),
      getMonthAliasRoute(
        new Request("http://localhost:3000/api/v1/calendar/month?year=2026&month=12"),
      ),
      getYearsRoute(new Request("http://localhost:3000/api/v1/calendar/years/2027"), {
        params: Promise.resolve({ year: "2027" }),
      }),
      getHolidaysRoute(new Request("http://localhost:3000/api/v1/calendar/holidays/2027"), {
        params: Promise.resolve({ year: "2027" }),
      }),
    ])) {
      expect(res.status).toBe(200);
      expect(res.headers.get("Cache-Control")).toBe("no-store, must-revalidate");
    }

    // Helper sanity check
    expect(buildDateDependentCacheControl(false, new Date("2026-12-31T16:59:40.000Z"), 3600)).toBe(
      "public, max-age=18, s-maxage=18, must-revalidate",
    );
  });
});

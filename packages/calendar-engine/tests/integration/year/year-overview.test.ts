import { describe, expect, it, vi } from "vitest";
import {
  ASTRONOMY_ENGINE_PROVIDER_ID,
  CULTURAL_DISCLAIMER_VI,
  DEFAULT_ASTRONOMY_PROVIDER,
  DEFAULT_CALENDAR_CONFIG,
  SUPPORTED_AUSPICIOUS_HOURS_CONVENTION_ID,
  SUPPORTED_CAN_CHI_CONVENTION_ID,
  createCalendarConfig,
  getYearOverview,
  type AstronomyProvider,
  type RuleSnapshot,
  type RuleSourceRecord,
  type Weekday,
} from "../../../src";
import * as canChiModule from "../../../src/can-chi";
import * as cultureModule from "../../../src/culture";
import * as dayModule from "../../../src/day";
import * as solarTermsModule from "../../../src/solar-terms";
import gridYearClockRaw from "../../fixtures/grid-year-clock.json?raw";
import { V2026_1_CULTURAL_RULES, createV2026Snapshot } from "../../unit/holidays/v2026-snapshot";

interface YearFixtureMonth {
  readonly month: number;
  readonly firstWeekday: Weekday;
  readonly daysInMonth: 28 | 29 | 30 | 31;
}

interface YearFixtureCase {
  readonly id: string;
  readonly operation: string;
  readonly input: { readonly year: number };
  readonly expected: {
    readonly ok: true;
    readonly year: number;
    readonly isSolarLeapYear: boolean;
    readonly monthCount: 12;
    readonly totalDaysInYear: 365 | 366;
    readonly months: readonly YearFixtureMonth[];
  };
}

interface YearFixtureFile {
  readonly cases: readonly YearFixtureCase[];
}

describe("year integration — YearOverview 12 months, leap years & C03 fixtures", () => {
  const snapshot = createV2026Snapshot();
  const fixtureFile = JSON.parse(gridYearClockRaw) as YearFixtureFile;
  const yearFixtures = fixtureFile.cases.filter((c) => c.operation === "getYearOverview");

  for (const fx of yearFixtures) {
    it(`verifies ${fx.id} against live getYearOverview`, () => {
      const res = getYearOverview(fx.input.year, snapshot);
      expect(res.ok).toBe(true);
      if (!res.ok) return;

      expect(Object.isFrozen(res.data)).toBe(true);
      expect(Object.isFrozen(res.data.months)).toBe(true);
      expect(Object.isFrozen(res.data.majorHolidays)).toBe(true);
      expect(res.data.year).toBe(fx.expected.year);
      expect(res.data.isSolarLeapYear).toBe(fx.expected.isSolarLeapYear);
      expect(res.data.rulesVersion).toBe("v2026.1");
      expect(res.data.months).toHaveLength(fx.expected.monthCount);

      let totalDays = 0;
      for (let i = 0; i < 12; i += 1) {
        const expectedMonth = fx.expected.months[i]!;
        const actualMonth = res.data.months[i]!;
        expect(Object.isFrozen(actualMonth)).toBe(true);
        expect(actualMonth.month).toBe(expectedMonth.month);
        expect(actualMonth.firstWeekday).toBe(expectedMonth.firstWeekday);
        expect(actualMonth.daysInMonth).toBe(expectedMonth.daysInMonth);
        totalDays += actualMonth.daysInMonth;

        for (const hDate of actualMonth.holidayDates) {
          expect(hDate.year).toBe(fx.expected.year);
          expect(hDate.month).toBe(expectedMonth.month);
        }
      }

      expect(totalDays).toBe(fx.expected.totalDaysInYear);
    });
  }

  it("handles century leap and non-leap years (1900, 2000, 2100) accurately", () => {
    const res2000 = getYearOverview(2000, snapshot);
    expect(res2000.ok).toBe(true);
    if (res2000.ok) {
      expect(res2000.data.isSolarLeapYear).toBe(true);
      expect(res2000.data.months[1]?.daysInMonth).toBe(29);
      const total2000 = res2000.data.months.reduce((sum, m) => sum + m.daysInMonth, 0);
      expect(total2000).toBe(366);
    }

    const res2100 = getYearOverview(2100, snapshot);
    expect(res2100.ok).toBe(true);
    if (res2100.ok) {
      expect(res2100.data.isSolarLeapYear).toBe(false);
      expect(res2100.data.months[1]?.daysInMonth).toBe(28);
      const total2100 = res2100.data.months.reduce((sum, m) => sum + m.daysInMonth, 0);
      expect(total2100).toBe(365);
    }

    const cfg1900 = createCalendarConfig({ minSolarYear: 1900, maxSolarYear: 2100 });
    expect(cfg1900.ok).toBe(true);
    if (cfg1900.ok) {
      const res1900 = getYearOverview(1900, snapshot, { config: cfg1900.data });
      expect(res1900.ok).toBe(true);
      if (res1900.ok) {
        expect(res1900.data.isSolarLeapYear).toBe(false);
        expect(res1900.data.months[1]?.daysInMonth).toBe(28);
        const total1900 = res1900.data.months.reduce((sum, m) => sum + m.daysInMonth, 0);
        expect(total1900).toBe(365);
      }
    }
  });

  it("separates majorHolidays from monthly observances & non-day-off swaps while deduplicating month holidayDates", () => {
    const res2026 = getYearOverview(2026, snapshot);
    expect(res2026.ok).toBe(true);
    if (!res2026.ok) return;

    const majorKeys = res2026.data.majorHolidays.map((h) => h.ruleKey);
    // Contains official public holidays and major traditional holidays
    expect(majorKeys).toContain("vn-tet-duong-lich");
    expect(majorKeys).toContain("vn-ong-cong-ong-tao");
    expect(majorKeys).toContain("vn-2026-tet-29-chap");
    expect(majorKeys).toContain("vn-tet-nguyen-dan");
    expect(majorKeys).toContain("vn-gio-to-hung-vuong");
    expect(majorKeys).toContain("vn-ngay-chien-thang-30-4");
    expect(majorKeys).toContain("vn-quoc-te-lao-dong");
    expect(majorKeys).toContain("vn-le-vu-lan");
    expect(majorKeys).toContain("vn-quoc-khanh");
    expect(majorKeys).toContain("vn-tet-trung-thu");

    // Excludes monthly observances (Mùng 1 / Rằm) and working day swap (22/08)
    expect(majorKeys).not.toContain("vn-ngay-mung-1-hang-thang");
    expect(majorKeys).not.toContain("vn-ngay-ram-hang-thang");
    expect(majorKeys).not.toContain("vn-2026-swap-22-08");
    // Excludes standard commemorations from majorHolidays
    expect(majorKeys).not.toContain("vn-ngay-nha-giao");

    // Month 8 (August 2026) holidayDates contains 22/08 (swap note), 27/08 (Vu Lan), 31/08 (Nghỉ lễ Quốc khánh) without duplicates
    const augDates = res2026.data.months[7]?.holidayDates ?? [];
    expect(augDates).toEqual([
      { year: 2026, month: 8, day: 22 },
      { year: 2026, month: 8, day: 27 },
      { year: 2026, month: 8, day: 31 },
    ]);

    // When two annual holidays fall on the same date (e.g. 2012-04-30 has both 30/4 and 10/3 âm = Giỗ Tổ Hùng Vương? Let's check 2026-06-01 or add overlapping rule)
    const overlappingSnapshot = createV2026Snapshot({
      holidayRules: [
        ...snapshot.holidayRules,
        {
          id: "test-overlap-30-4",
          ruleKey: "test-overlap-30-4",
          title: "Sự kiện trùng ngày 30/4",
          basis: "solar",
          recurrence: "annual",
          month: 4,
          day: 30,
          category: "commemoration",
          leapMonthPolicy: "regular-only",
          significance: "standard",
          isOfficialDayOff: false,
          sourceIds: ["src-vn-editorial-commemorations"],
          status: "published",
        },
      ],
    });
    const overlapRes = getYearOverview(2026, overlappingSnapshot);
    expect(overlapRes.ok).toBe(true);
    if (overlapRes.ok) {
      const aprilDates = overlapRes.data.months[3]?.holidayDates ?? [];
      const apr30Count = aprilDates.filter((d) => d.day === 30).length;
      expect(apr30Count).toBe(1);
    }

    // Explicit includeMonthlyObservances: true includes Mùng 1 / Rằm in holidayDates but keeps majorHolidays clean
    const withMonthly = getYearOverview(2026, snapshot, {
      holidayOptions: { includeMonthlyObservances: true },
    });
    expect(withMonthly.ok).toBe(true);
    if (withMonthly.ok) {
      expect(
        withMonthly.data.majorHolidays.some((h) => h.significance === "monthly-observance"),
      ).toBe(false);
      // July 2026 has Mùng 1 (14/07), 27/07, Rằm (28/07) -> at least 3 holiday dates
      expect(withMonthly.data.months[6]?.holidayDates.length ?? 0).toBeGreaterThanOrEqual(3);
    }
  });
});

describe("year integration — zero N+1 (never calls getDayInfo / CanChi / SolarTerm / AuspiciousHours)", () => {
  it("computes YearOverview without calling getDayInfo or FR-07 cultural resolvers per day", () => {
    const base = createV2026Snapshot();
    const extraSources: readonly RuleSourceRecord[] = [
      ...base.sources,
      {
        id: "src-le-thanh-lan",
        sourceKey: "src-le-thanh-lan",
        title: "Lịch hai mươi mốt thế kỷ",
        publisher: "PGS.TS. Lê Thành Lân",
        sourceType: "editorial-reference",
        version: "21st-century",
        license: "Reference",
        accessedAt: "2026-12-17",
        status: "published",
      },
      {
        id: "src-astronomy-engine",
        sourceKey: "src-astronomy-engine",
        title: "astronomy-engine",
        publisher: "Don Cross",
        sourceType: "astronomical-ephemeris",
        version: "2.1.19",
        license: "MIT",
        accessedAt: "2026-12-17",
        status: "published",
      },
      {
        id: "src-truyen-thong-hoang-dao",
        sourceKey: "src-truyen-thong-hoang-dao",
        title: "12 Thần Sát Hoàng đạo",
        publisher: "Truyền thống",
        sourceType: "editorial-reference",
        version: "h1",
        license: "Public",
        accessedAt: "2026-12-17",
        status: "published",
      },
    ];

    const culturalEnabledSnapshot = createV2026Snapshot({
      sources: extraSources,
      culturalRuleSet: {
        version: base.rulesVersion,
        status: "published",
        canChi: {
          ...V2026_1_CULTURAL_RULES.canChi,
          enabled: true,
          availability: "verified",
          conventionId: SUPPORTED_CAN_CHI_CONVENTION_ID,
          sourceIds: ["src-le-thanh-lan"],
        },
        solarTerm: {
          ...V2026_1_CULTURAL_RULES.solarTerm,
          enabled: true,
          availability: "verified",
          astronomyProviderId: ASTRONOMY_ENGINE_PROVIDER_ID,
          sourceIds: ["src-astronomy-engine"],
        },
        auspiciousHours: {
          ...V2026_1_CULTURAL_RULES.auspiciousHours,
          enabled: true,
          availability: "verified",
          midnightConvention: SUPPORTED_AUSPICIOUS_HOURS_CONVENTION_ID,
          disclaimer: CULTURAL_DISCLAIMER_VI,
          sourceIds: ["src-truyen-thong-hoang-dao"],
        },
      },
    });

    const getDayInfoSpy = vi.spyOn(dayModule, "getDayInfo");
    const resolveCanChiSpy = vi.spyOn(canChiModule, "resolveCanChi");
    const resolveSolarTermSpy = vi.spyOn(solarTermsModule, "resolveSolarTerm");
    const resolveHoursSpy = vi.spyOn(cultureModule, "resolveAuspiciousHours");
    const findSolarTermsSpy = vi.fn(() => []);

    const trackedProvider: AstronomyProvider = {
      providerId: ASTRONOMY_ENGINE_PROVIDER_ID,
      findNewMoons: (s, e) => DEFAULT_ASTRONOMY_PROVIDER.findNewMoons(s, e),
      findMajorSolarTerms: (s, e) => DEFAULT_ASTRONOMY_PROVIDER.findMajorSolarTerms(s, e),
      findSolarTerms: findSolarTermsSpy,
      getSunEclipticLongitude: (i) => DEFAULT_ASTRONOMY_PROVIDER.getSunEclipticLongitude(i),
    };

    try {
      const res = getYearOverview(2026, culturalEnabledSnapshot, { provider: trackedProvider });
      expect(res.ok).toBe(true);
      expect(getDayInfoSpy).not.toHaveBeenCalled();
      expect(resolveCanChiSpy).not.toHaveBeenCalled();
      expect(resolveSolarTermSpy).not.toHaveBeenCalled();
      expect(resolveHoursSpy).not.toHaveBeenCalled();
      expect(findSolarTermsSpy).not.toHaveBeenCalled();
    } finally {
      vi.restoreAllMocks();
    }
  });
});

describe("year integration — validation & error propagation", () => {
  const snapshot = createV2026Snapshot();

  it("rejects non-integer years with INVALID_DATE and out-of-range years with OUT_OF_SUPPORTED_RANGE", () => {
    for (const badYear of [
      2026.5,
      Number.NaN,
      Number.POSITIVE_INFINITY,
      "2026" as unknown as number,
    ]) {
      const res = getYearOverview(badYear, snapshot);
      expect(res.ok).toBe(false);
      if (!res.ok) {
        expect(res.code).toBe("INVALID_DATE");
      }
    }

    for (const outYear of [1900, 2101]) {
      const res = getYearOverview(outYear, snapshot);
      expect(res.ok).toBe(false);
      if (!res.ok) {
        expect(res.code).toBe("OUT_OF_SUPPORTED_RANGE");
      }
    }

    const narrowSnapshot = createV2026Snapshot({
      supportedSolarRange: { minSolarYear: 2025, maxSolarYear: 2026 },
    });
    const outNarrow = getYearOverview(2024, narrowSnapshot);
    expect(outNarrow.ok).toBe(false);
    if (!outNarrow.ok) {
      expect(outNarrow.code).toBe("OUT_OF_SUPPORTED_RANGE");
    }
  });

  it("rejects invalid/non-published/mismatched snapshots and broken providers with DATA_UNAVAILABLE", () => {
    const badSnapshots: readonly RuleSnapshot[] = [
      null as unknown as RuleSnapshot,
      createV2026Snapshot({ status: "draft" }),
      createV2026Snapshot({ status: "retired" }),
      createV2026Snapshot({ rulesVersion: "  " }),
      createV2026Snapshot({ supportedSolarRange: { minSolarYear: 2030, maxSolarYear: 2020 } }),
    ];

    for (const bad of badSnapshots) {
      const res = getYearOverview(2026, bad);
      expect(res.ok).toBe(false);
      if (!res.ok) {
        expect(res.code).toBe("DATA_UNAVAILABLE");
      }
    }

    const configV2 = createCalendarConfig({ rulesVersion: "v2026.2" });
    expect(configV2.ok).toBe(true);
    if (configV2.ok) {
      const mismatchRes = getYearOverview(2026, snapshot, { config: configV2.data });
      expect(mismatchRes.ok).toBe(false);
      if (!mismatchRes.ok) {
        expect(mismatchRes.code).toBe("DATA_UNAVAILABLE");
      }
    }

    const badConfig = {
      ...DEFAULT_CALENDAR_CONFIG,
      weekStartsOn: 7,
    } as unknown as typeof DEFAULT_CALENDAR_CONFIG;
    const badCfgRes = getYearOverview(2026, snapshot, { config: badConfig });
    expect(badCfgRes.ok).toBe(false);
    if (!badCfgRes.ok) {
      expect(badCfgRes.code).toBe("DATA_UNAVAILABLE");
    }

    const brokenProvider: AstronomyProvider = {
      providerId: ASTRONOMY_ENGINE_PROVIDER_ID,
      findNewMoons: () => [],
      findMajorSolarTerms: () => [],
      getSunEclipticLongitude: () => 0,
    };
    const brokenRes = getYearOverview(2026, snapshot, { provider: brokenProvider });
    expect(brokenRes.ok).toBe(false);
    if (!brokenRes.ok) {
      expect(brokenRes.code).toBe("DATA_UNAVAILABLE");
    }
  });
});

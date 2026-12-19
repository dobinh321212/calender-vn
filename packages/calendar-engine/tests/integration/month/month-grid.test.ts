import { describe, expect, it } from "vitest";
import {
  ASTRONOMY_ENGINE_PROVIDER_ID,
  DEFAULT_CALENDAR_CONFIG,
  createCalendarConfig,
  getDaysInSolarMonth,
  getMonthGrid,
  solarToJdn,
  type AstronomyProvider,
  type MonthGrid,
  type RuleSnapshot,
  type Weekday,
} from "../../../src";
import gridYearClockRaw from "../../fixtures/grid-year-clock.json?raw";
import { createV2026Snapshot } from "../../unit/holidays/v2026-snapshot";

interface GridFixtureBoundaryCell {
  readonly solar: { readonly year: number; readonly month: number; readonly day: number };
  readonly weekday: Weekday;
  readonly lunar: {
    readonly year: number;
    readonly month: number;
    readonly day: number;
    readonly isLeapMonth: boolean;
  } | null;
  readonly isCurrentMonth: boolean;
  readonly isInSupportedRange: boolean;
  readonly isBoundaryDisabled: boolean;
}

interface GridFixtureCase {
  readonly id: string;
  readonly operation: string;
  readonly input: { readonly year: number; readonly month: number };
  readonly expected: {
    readonly ok: true;
    readonly weekStartsOn: 1;
    readonly weekCount: number;
    readonly totalCells: number;
    readonly firstCellSolar?: {
      readonly year: number;
      readonly month: number;
      readonly day: number;
    };
    readonly firstCellWeekday?: Weekday;
    readonly firstCellIsCurrentMonth?: boolean;
    readonly monthFirstDayWeekday?: Weekday;
    readonly lastCellSolar?: {
      readonly year: number;
      readonly month: number;
      readonly day: number;
    };
    readonly lastCellWeekday?: Weekday;
    readonly lastCellIsCurrentMonth?: boolean;
    readonly boundaryCells?: readonly GridFixtureBoundaryCell[];
  };
}

interface GridFixtureFile {
  readonly cases: readonly GridFixtureCase[];
}

function flattenCells(grid: Readonly<MonthGrid>) {
  return grid.weeks.flat();
}

function assertMonthGridInvariants(
  grid: Readonly<MonthGrid>,
  expectedYear: number,
  expectedMonth: number,
  expectedWeekCount = 6,
): void {
  expect(Object.isFrozen(grid)).toBe(true);
  expect(Object.isFrozen(grid.weeks)).toBe(true);
  expect(grid.year).toBe(expectedYear);
  expect(grid.month).toBe(expectedMonth);
  expect(grid.weekStartsOn).toBe(1);
  expect(grid.weeks).toHaveLength(expectedWeekCount);

  const cells = flattenCells(grid);
  expect(cells).toHaveLength(expectedWeekCount * 7);

  const seenIsoDates = new Set<string>();
  const startJdn = solarToJdn(cells[0]!.solar);
  let currentMonthCount = 0;

  for (let w = 0; w < grid.weeks.length; w += 1) {
    const week = grid.weeks[w]!;
    expect(Object.isFrozen(week)).toBe(true);
    expect(week).toHaveLength(7);

    for (let d = 0; d < 7; d += 1) {
      const cell = week[d]!;
      const index = w * 7 + d;
      expect(Object.isFrozen(cell)).toBe(true);
      expect(cell.weekday).toBe((d + 1) as Weekday);

      const expectedJdn = startJdn + index;
      expect(solarToJdn(cell.solar)).toBe(expectedJdn);

      const iso = `${cell.solar.year}-${String(cell.solar.month).padStart(2, "0")}-${String(cell.solar.day).padStart(2, "0")}`;
      expect(seenIsoDates.has(iso)).toBe(false);
      seenIsoDates.add(iso);

      const expectedIsCurrent =
        cell.solar.year === expectedYear && cell.solar.month === expectedMonth;
      expect(cell.isCurrentMonth).toBe(expectedIsCurrent);
      if (expectedIsCurrent) {
        currentMonthCount += 1;
      }

      if (cell.isInSupportedRange) {
        expect(cell.isBoundaryDisabled).toBe(false);
        expect(cell.lunar).not.toBeNull();
        if (cell.lunar !== null) {
          expect(cell.lunar.month).not.toBe(13);
          expect(cell.lunar.month).toBeGreaterThanOrEqual(1);
          expect(cell.lunar.month).toBeLessThanOrEqual(12);
          expect(typeof cell.lunar.isLeapMonth).toBe("boolean");
        }
        expect(cell.hasHoliday).toBe(cell.holidays.length > 0);
      } else {
        expect(cell.isBoundaryDisabled).toBe(true);
        expect(cell.lunar).toBeNull();
        expect(cell.holidays).toEqual([]);
        expect(cell.hasHoliday).toBe(false);
      }
    }
  }

  expect(seenIsoDates.size).toBe(expectedWeekCount * 7);
  expect(currentMonthCount).toBe(getDaysInSolarMonth(expectedYear, expectedMonth));
}

describe("month integration — fixed 6x7 grid, offsets 0..6, month lengths & invariants", () => {
  const snapshot = createV2026Snapshot();

  it("covers all Monday-start leading offsets (0..6) on a fixed 6x7 (42-cell) grid", () => {
    // All 7 ISO starting weekdays occur in 2026:
    const cases: readonly { month: number; firstWeekday: Weekday; expectedLeading: number }[] = [
      { month: 6, firstWeekday: 1, expectedLeading: 0 }, // 2026-06-01 Monday
      { month: 9, firstWeekday: 2, expectedLeading: 1 }, // 2026-09-01 Tuesday
      { month: 4, firstWeekday: 3, expectedLeading: 2 }, // 2026-04-01 Wednesday
      { month: 1, firstWeekday: 4, expectedLeading: 3 }, // 2026-01-01 Thursday
      { month: 5, firstWeekday: 5, expectedLeading: 4 }, // 2026-05-01 Friday
      { month: 8, firstWeekday: 6, expectedLeading: 5 }, // 2026-08-01 Saturday
      { month: 3, firstWeekday: 7, expectedLeading: 6 }, // 2026-03-01 Sunday
    ];

    for (const testCase of cases) {
      const res = getMonthGrid(2026, testCase.month, snapshot);
      expect(res.ok).toBe(true);
      if (!res.ok) continue;

      assertMonthGridInvariants(res.data, 2026, testCase.month, 6);
      const cells = flattenCells(res.data);

      for (let i = 0; i < testCase.expectedLeading; i += 1) {
        expect(cells[i]?.isCurrentMonth).toBe(false);
      }

      const firstCurrentCell = cells[testCase.expectedLeading]!;
      expect(firstCurrentCell.solar).toEqual({ year: 2026, month: testCase.month, day: 1 });
      expect(firstCurrentCell.weekday).toBe(testCase.firstWeekday);
      expect(firstCurrentCell.isCurrentMonth).toBe(true);
    }
  });

  it("handles 28, 29 (leap), 30, and 31-day months including century leap/non-leap rules", () => {
    const targets: readonly { year: number; month: number; expectedDays: number }[] = [
      { year: 2021, month: 2, expectedDays: 28 }, // 28-day Feb starting Monday
      { year: 2026, month: 2, expectedDays: 28 }, // 28-day Feb starting Sunday
      { year: 2100, month: 2, expectedDays: 28 }, // Century non-leap
      { year: 2024, month: 2, expectedDays: 29 }, // Standard leap Feb
      { year: 2000, month: 2, expectedDays: 29 }, // Century leap Feb (divisible by 400)
      { year: 2026, month: 4, expectedDays: 30 }, // 30-day month
      { year: 2026, month: 3, expectedDays: 31 }, // 31-day month
    ];

    for (const target of targets) {
      const res = getMonthGrid(target.year, target.month, snapshot);
      expect(res.ok).toBe(true);
      if (!res.ok) continue;

      assertMonthGridInvariants(res.data, target.year, target.month, 6);
      const currentMonthDays = flattenCells(res.data).filter((c) => c.isCurrentMonth);
      expect(currentMonthDays).toHaveLength(target.expectedDays);
      expect(currentMonthDays[currentMonthDays.length - 1]?.solar.day).toBe(target.expectedDays);
    }

    // Also test 1900-02 non-leap century via expanded minSolarYear config
    const cfg1900 = createCalendarConfig({ minSolarYear: 1900, maxSolarYear: 2100 });
    expect(cfg1900.ok).toBe(true);
    if (cfg1900.ok) {
      const res1900 = getMonthGrid(1900, 2, snapshot, { config: cfg1900.data });
      expect(res1900.ok).toBe(true);
      if (res1900.ok) {
        assertMonthGridInvariants(res1900.data, 1900, 2, 6);
        const feb1900Days = flattenCells(res1900.data).filter((c) => c.isCurrentMonth);
        expect(feb1900Days).toHaveLength(28);
      }
    }
  });

  it("handles year boundary transitions (12->01 and 01->12) with lunar & holiday accuracy", () => {
    const jan2026 = getMonthGrid(2026, 1, snapshot);
    expect(jan2026.ok).toBe(true);
    if (jan2026.ok) {
      assertMonthGridInvariants(jan2026.data, 2026, 1, 6);
      const cells = flattenCells(jan2026.data);
      // 2026-01-01 is Thursday -> leading 3 days from 2025-12-29..31
      expect(cells[0]?.solar).toEqual({ year: 2025, month: 12, day: 29 });
      expect(cells[2]?.solar).toEqual({ year: 2025, month: 12, day: 31 });
      expect(cells[2]?.isInSupportedRange).toBe(true);
      expect(cells[2]?.isBoundaryDisabled).toBe(false);
      expect(cells[2]?.lunar).not.toBeNull();
      // 2026-01-01 has Tết Dương lịch
      expect(cells[3]?.solar).toEqual({ year: 2026, month: 1, day: 1 });
      expect(cells[3]?.hasHoliday).toBe(true);
      expect(cells[3]?.holidays.some((h) => h.ruleKey === "vn-tet-duong-lich")).toBe(true);
    }

    const dec2026 = getMonthGrid(2026, 12, snapshot);
    expect(dec2026.ok).toBe(true);
    if (dec2026.ok) {
      assertMonthGridInvariants(dec2026.data, 2026, 12, 6);
      const cells = flattenCells(dec2026.data);
      // 2026-12-01 is Tuesday -> leading 1 day (2026-11-30), 31 days in Dec, trailing 10 days in 2027-01
      const jan1Cell = cells.find(
        (c) => c.solar.year === 2027 && c.solar.month === 1 && c.solar.day === 1,
      );
      expect(jan1Cell).toBeDefined();
      expect(jan1Cell?.isCurrentMonth).toBe(false);
      expect(jan1Cell?.isInSupportedRange).toBe(true);
      expect(jan1Cell?.isBoundaryDisabled).toBe(false);
      expect(jan1Cell?.hasHoliday).toBe(true);
      expect(jan1Cell?.holidays.some((h) => h.ruleKey === "vn-tet-duong-lich")).toBe(true);
      expect(cells[41]?.solar).toEqual({ year: 2027, month: 1, day: 10 });
    }
  });

  it("handles supported range boundary months (1901-01 and 2100-12) without failing or fabricating OOR cells", () => {
    const minBoundary = getMonthGrid(1901, 1, snapshot);
    expect(minBoundary.ok).toBe(true);
    if (minBoundary.ok) {
      assertMonthGridInvariants(minBoundary.data, 1901, 1, 6);
      const cells = flattenCells(minBoundary.data);
      // 1900-12-31 is adjacent leading out-of-range
      expect(cells[0]).toEqual({
        solar: { year: 1900, month: 12, day: 31 },
        lunar: null,
        weekday: 1,
        isCurrentMonth: false,
        isInSupportedRange: false,
        isBoundaryDisabled: true,
        holidays: [],
        hasHoliday: false,
      });
      // 1901-01-01 is in range
      expect(cells[1]?.solar).toEqual({ year: 1901, month: 1, day: 1 });
      expect(cells[1]?.lunar).toEqual({ year: 1900, month: 11, day: 11, isLeapMonth: false });
      expect(cells[1]?.isInSupportedRange).toBe(true);
      expect(cells[1]?.isBoundaryDisabled).toBe(false);
    }

    const maxBoundary = getMonthGrid(2100, 12, snapshot);
    expect(maxBoundary.ok).toBe(true);
    if (maxBoundary.ok) {
      assertMonthGridInvariants(maxBoundary.data, 2100, 12, 6);
      const cells = flattenCells(maxBoundary.data);
      const oorCells = cells.filter((c) => c.solar.year === 2101);
      expect(oorCells.length).toBeGreaterThan(0);
      for (const oor of oorCells) {
        expect(oor.isCurrentMonth).toBe(false);
        expect(oor.isInSupportedRange).toBe(false);
        expect(oor.isBoundaryDisabled).toBe(true);
        expect(oor.lunar).toBeNull();
        expect(oor.holidays).toEqual([]);
        expect(oor.hasHoliday).toBe(false);
      }
      const dec31 = cells.find(
        (c) => c.solar.year === 2100 && c.solar.month === 12 && c.solar.day === 31,
      );
      expect(dec31?.lunar).toEqual({ year: 2100, month: 12, day: 1, isLeapMonth: false });
      expect(dec31?.isInSupportedRange).toBe(true);
      expect(dec31?.isBoundaryDisabled).toBe(false);
      expect(dec31?.hasHoliday).toBe(true);
    }
  });

  it("preserves leap lunar months via isLeapMonth: true and applies holidayOptions filters", () => {
    const jul2025 = getMonthGrid(2025, 7, snapshot);
    expect(jul2025.ok).toBe(true);
    if (jul2025.ok) {
      assertMonthGridInvariants(jul2025.data, 2025, 7, 6);
      const leapFirst = flattenCells(jul2025.data).find(
        (c) => c.solar.year === 2025 && c.solar.month === 7 && c.solar.day === 25,
      );
      expect(leapFirst?.lunar).toEqual({ year: 2025, month: 6, day: 1, isLeapMonth: true });
      expect(leapFirst?.hasHoliday).toBe(true);
      expect(leapFirst?.holidays.some((h) => h.ruleKey === "vn-ngay-mung-1-hang-thang")).toBe(true);
    }

    const jul2025NoMonthly = getMonthGrid(2025, 7, snapshot, {
      holidayOptions: { includeMonthlyObservances: false },
    });
    expect(jul2025NoMonthly.ok).toBe(true);
    if (jul2025NoMonthly.ok) {
      const leapFirst = flattenCells(jul2025NoMonthly.data).find(
        (c) => c.solar.year === 2025 && c.solar.month === 7 && c.solar.day === 25,
      );
      expect(leapFirst?.lunar?.isLeapMonth).toBe(true);
      expect(leapFirst?.holidays).toHaveLength(0);
      expect(leapFirst?.hasHoliday).toBe(false);
    }

    // 2026-02 with 9441/TB-BNV Tet overrides & category filter
    const feb2026PublicOnly = getMonthGrid(2026, 2, snapshot, {
      holidayOptions: { category: "public-holiday" },
    });
    expect(feb2026PublicOnly.ok).toBe(true);
    if (feb2026PublicOnly.ok) {
      const tetDay = flattenCells(feb2026PublicOnly.data).find(
        (c) => c.solar.year === 2026 && c.solar.month === 2 && c.solar.day === 17,
      );
      expect(tetDay?.holidays.every((h) => h.category === "public-holiday")).toBe(true);
      expect(tetDay?.holidays.some((h) => h.ruleKey === "vn-tet-nguyen-dan")).toBe(true);
    }
  });
});

describe("month integration — C03 grid-year-clock.json fixtures & error validation", () => {
  const snapshot = createV2026Snapshot();
  const fixtureFile = JSON.parse(gridYearClockRaw) as GridFixtureFile;
  const gridFixtures = fixtureFile.cases.filter((c) => c.operation === "getMonthGrid");

  for (const fx of gridFixtures) {
    it(`verifies ${fx.id} in both fixed 6-week default and minimal week-count mode`, () => {
      // 1) Minimal 4-6 week mode (fixedSixWeeks: false) matches exact weekCount/totalCells/first/last in fixture
      const minimalRes = getMonthGrid(fx.input.year, fx.input.month, snapshot, {
        fixedSixWeeks: false,
      });
      expect(minimalRes.ok).toBe(true);
      if (minimalRes.ok) {
        assertMonthGridInvariants(
          minimalRes.data,
          fx.input.year,
          fx.input.month,
          fx.expected.weekCount,
        );
        const cells = flattenCells(minimalRes.data);
        expect(cells).toHaveLength(fx.expected.totalCells);

        if (fx.expected.firstCellSolar !== undefined) {
          expect(cells[0]?.solar).toEqual(fx.expected.firstCellSolar);
          expect(cells[0]?.weekday).toBe(fx.expected.firstCellWeekday);
          expect(cells[0]?.isCurrentMonth).toBe(fx.expected.firstCellIsCurrentMonth);
        }
        if (fx.expected.lastCellSolar !== undefined) {
          const last = cells[cells.length - 1]!;
          expect(last.solar).toEqual(fx.expected.lastCellSolar);
          expect(last.weekday).toBe(fx.expected.lastCellWeekday);
          expect(last.isCurrentMonth).toBe(fx.expected.lastCellIsCurrentMonth);
        }
        if (fx.expected.boundaryCells !== undefined) {
          for (const expectedCell of fx.expected.boundaryCells) {
            const actual = cells.find(
              (c) =>
                c.solar.year === expectedCell.solar.year &&
                c.solar.month === expectedCell.solar.month &&
                c.solar.day === expectedCell.solar.day,
            );
            expect(actual).toBeDefined();
            expect(actual?.weekday).toBe(expectedCell.weekday);
            expect(actual?.lunar).toEqual(expectedCell.lunar);
            expect(actual?.isCurrentMonth).toBe(expectedCell.isCurrentMonth);
            expect(actual?.isInSupportedRange).toBe(expectedCell.isInSupportedRange);
            expect(actual?.isBoundaryDisabled).toBe(expectedCell.isBoundaryDisabled);
          }
        }
      }

      // 2) Default fixed 6-week mode (42 cells) matches SCR-03 / DEF-G02-05 and preserves firstCell & boundaryCells
      const fixedRes = getMonthGrid(fx.input.year, fx.input.month, snapshot);
      expect(fixedRes.ok).toBe(true);
      if (fixedRes.ok) {
        assertMonthGridInvariants(fixedRes.data, fx.input.year, fx.input.month, 6);
        const cells = flattenCells(fixedRes.data);
        if (fx.expected.firstCellSolar !== undefined) {
          expect(cells[0]?.solar).toEqual(fx.expected.firstCellSolar);
          expect(cells[0]?.weekday).toBe(fx.expected.firstCellWeekday);
          expect(cells[0]?.isCurrentMonth).toBe(fx.expected.firstCellIsCurrentMonth);
        }
        if (fx.expected.monthFirstDayWeekday !== undefined) {
          const firstDay = cells.find(
            (c) =>
              c.solar.year === fx.input.year &&
              c.solar.month === fx.input.month &&
              c.solar.day === 1,
          );
          expect(firstDay?.weekday).toBe(fx.expected.monthFirstDayWeekday);
        }
        if (fx.expected.boundaryCells !== undefined) {
          for (const expectedCell of fx.expected.boundaryCells) {
            const actual = cells.find(
              (c) =>
                c.solar.year === expectedCell.solar.year &&
                c.solar.month === expectedCell.solar.month &&
                c.solar.day === expectedCell.solar.day,
            );
            expect(actual).toBeDefined();
            expect(actual?.weekday).toBe(expectedCell.weekday);
            expect(actual?.lunar).toEqual(expectedCell.lunar);
            expect(actual?.isCurrentMonth).toBe(expectedCell.isCurrentMonth);
            expect(actual?.isInSupportedRange).toBe(expectedCell.isInSupportedRange);
            expect(actual?.isBoundaryDisabled).toBe(expectedCell.isBoundaryDisabled);
          }
        }
      }
    });
  }

  it("rejects invalid (year, month) inputs with INVALID_DATE before OUT_OF_SUPPORTED_RANGE", () => {
    const invalidPairs: readonly [number, number][] = [
      [2026, 0],
      [2026, 13],
      [2026, -1],
      [2026, 2.5],
      [2026, Number.NaN],
      [1800, 13],
      [2026.5, 1],
      [Number.NaN, 1],
    ];

    for (const [y, m] of invalidPairs) {
      const res = getMonthGrid(y, m, snapshot);
      expect(res.ok).toBe(false);
      if (!res.ok) {
        expect(res.code).toBe("INVALID_DATE");
      }
    }
  });

  it("rejects out-of-range years with OUT_OF_SUPPORTED_RANGE", () => {
    for (const [y, m] of [
      [1900, 12],
      [2101, 1],
    ] as const) {
      const res = getMonthGrid(y, m, snapshot);
      expect(res.ok).toBe(false);
      if (!res.ok) {
        expect(res.code).toBe("OUT_OF_SUPPORTED_RANGE");
      }
    }

    const narrowSnapshot = createV2026Snapshot({
      supportedSolarRange: { minSolarYear: 2026, maxSolarYear: 2026 },
    });
    const outRes = getMonthGrid(2025, 12, narrowSnapshot);
    expect(outRes.ok).toBe(false);
    if (!outRes.ok) {
      expect(outRes.code).toBe("OUT_OF_SUPPORTED_RANGE");
    }
  });

  it("rejects invalid/non-published/mismatched snapshots and broken astronomy providers with DATA_UNAVAILABLE", () => {
    const badSnapshots: readonly RuleSnapshot[] = [
      null as unknown as RuleSnapshot,
      createV2026Snapshot({ status: "draft" }),
      createV2026Snapshot({ status: "retired" }),
      createV2026Snapshot({ rulesVersion: "   " }),
      createV2026Snapshot({ supportedSolarRange: { minSolarYear: 2030, maxSolarYear: 2020 } }),
    ];

    for (const bad of badSnapshots) {
      const res = getMonthGrid(2026, 2, bad);
      expect(res.ok).toBe(false);
      if (!res.ok) {
        expect(res.code).toBe("DATA_UNAVAILABLE");
      }
    }

    const configV2 = createCalendarConfig({ rulesVersion: "v2026.2" });
    expect(configV2.ok).toBe(true);
    if (configV2.ok) {
      const mismatchRes = getMonthGrid(2026, 2, snapshot, { config: configV2.data });
      expect(mismatchRes.ok).toBe(false);
      if (!mismatchRes.ok) {
        expect(mismatchRes.code).toBe("DATA_UNAVAILABLE");
      }
    }

    const badConfig = {
      ...DEFAULT_CALENDAR_CONFIG,
      timezone: "UTC",
    } as unknown as typeof DEFAULT_CALENDAR_CONFIG;
    const badCfgRes = getMonthGrid(2026, 2, snapshot, { config: badConfig });
    expect(badCfgRes.ok).toBe(false);
    if (!badCfgRes.ok) {
      expect(badCfgRes.code).toBe("DATA_UNAVAILABLE");
    }

    // Broken provider fails cleanly without fabricating lunar/holiday cells
    const brokenProvider: AstronomyProvider = {
      providerId: ASTRONOMY_ENGINE_PROVIDER_ID,
      findNewMoons: () => [],
      findMajorSolarTerms: () => [],
      getSunEclipticLongitude: () => 0,
    };
    const brokenRes = getMonthGrid(2026, 2, snapshot, { provider: brokenProvider });
    expect(brokenRes.ok).toBe(false);
    if (!brokenRes.ok) {
      expect(brokenRes.code).toBe("DATA_UNAVAILABLE");
    }

    // Provider failing on lunar conversion after empty holiday resolution
    const emptyHolidaySnapshot = createV2026Snapshot({
      holidayRules: [],
      holidayOverrides: [],
    });
    const brokenSolarToLunarRes = getMonthGrid(2026, 2, emptyHolidaySnapshot, {
      provider: brokenProvider,
    });
    expect(brokenSolarToLunarRes.ok).toBe(false);
    if (!brokenSolarToLunarRes.ok) {
      expect(brokenSolarToLunarRes.code).toBe("DATA_UNAVAILABLE");
    }
  });
});

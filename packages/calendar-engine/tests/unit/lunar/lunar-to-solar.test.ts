import { describe, expect, it } from "vitest";
import {
  DEFAULT_CALENDAR_CONFIG,
  createCalendarConfig,
  formatLunarMonthLabelVi,
  getLunarMonthOptions,
  jdnToSolar,
  lunarToSolar,
  lunarToSolarUnbounded,
  solarToJdn,
  solarToLunar,
  solarToLunarUnbounded,
  validateLunarDate,
  type AstronomyProvider,
  type LunarDate,
  type LunarMonthOption,
  type RangeCoverage,
  type SolarDate,
} from "../../../src";

import lunarBoundaryRaw from "../../fixtures/lunar-boundary.json?raw";
import lunarLeapMonthsRaw from "../../fixtures/lunar-leap-months.json?raw";
import lunarVnVsCnRaw from "../../fixtures/lunar-vn-vs-cn.json?raw";

interface FixtureCase {
  readonly id: string;
  readonly operation: string;
  readonly input: Record<string, unknown>;
  readonly expected: Record<string, unknown>;
}

interface FixtureFile {
  readonly cases: readonly FixtureCase[];
}

interface ExpectedMonthOptionSubset {
  readonly lunarYear: number;
  readonly month: number;
  readonly isLeapMonth: boolean;
  readonly daysInMonth: 29 | 30;
  readonly solarStart: SolarDate;
  readonly solarEnd: SolarDate;
  readonly rangeCoverage: RangeCoverage;
}

function loadCases(raw: string): readonly FixtureCase[] {
  return (JSON.parse(raw) as FixtureFile).cases;
}

function assertLunarToSolarFixtureCase(item: FixtureCase): void {
  const convRes = lunarToSolar(item.input);
  const valRes = validateLunarDate(item.input);

  if (item.expected.ok === true) {
    expect(convRes, `${item.id} lunarToSolar`).toEqual(item.expected);
    expect(valRes, `${item.id} validateLunarDate`).toEqual({
      ok: true,
      data: item.input,
    });
    if (convRes.ok) {
      expect(Object.isFrozen(convRes.data), `${item.id} frozen solarDate`).toBe(true);
    }
    if (valRes.ok) {
      expect(Object.isFrozen(valRes.data), `${item.id} frozen lunarDate`).toBe(true);
    }
  } else {
    expect(convRes.ok, `${item.id} lunarToSolar expected error`).toBe(false);
    expect(valRes.ok, `${item.id} validateLunarDate expected error`).toBe(false);
    if (!convRes.ok && !valRes.ok) {
      expect(convRes.code, `${item.id} lunarToSolar code`).toBe(item.expected.code);
      expect(valRes.code, `${item.id} validateLunarDate code`).toBe(item.expected.code);
      expect(convRes.field, `${item.id} consistent field`).toBe(valRes.field);
    }
  }
}

describe("lunar/lunar-to-solar", () => {
  describe("C03 Golden Fixtures — Nhóm B (lunar-boundary.json)", () => {
    const cases = loadCases(lunarBoundaryRaw);

    it("passes 100% of lunarToSolar boundary cases (1900-11-11, 1900-11-10, 2100-12-01, 2100-12-02, OOR years)", () => {
      const l2sCases = cases.filter((c) => c.operation === "lunarToSolar");
      expect(l2sCases).toHaveLength(8);

      for (const item of l2sCases) {
        assertLunarToSolarFixtureCase(item);
      }
    });

    it("passes 100% of getLunarMonthOptions boundary cases (1900 & 2100 with rangeCoverage)", () => {
      const optionCases = cases.filter((c) => c.operation === "getLunarMonthOptions");
      expect(optionCases).toHaveLength(2);

      for (const item of optionCases) {
        const lunarYear = item.input.lunarYear as number;
        const res = getLunarMonthOptions(lunarYear);
        expect(res.ok, item.id).toBe(true);
        if (!res.ok) {
          continue;
        }

        const options = res.data;
        expect(Object.isFrozen(options), `${item.id} frozen array`).toBe(true);

        if (typeof item.expected.totalMonths === "number") {
          expect(options, `${item.id} totalMonths`).toHaveLength(item.expected.totalMonths);
        }

        if (typeof item.expected.hasLeapMonth === "boolean") {
          expect(
            options.some((opt) => opt.isLeapMonth),
            `${item.id} hasLeapMonth`,
          ).toBe(item.expected.hasLeapMonth);
        }

        const subsets = item.expected.expectedOptionsSubset as
          readonly ExpectedMonthOptionSubset[] | undefined;
        expect(subsets).toBeDefined();
        if (subsets !== undefined) {
          for (const expectedOpt of subsets) {
            const matched = options.find(
              (opt) =>
                opt.month === expectedOpt.month && opt.isLeapMonth === expectedOpt.isLeapMonth,
            );
            expect(matched, `${item.id} month ${expectedOpt.month}`).toBeDefined();
            if (matched !== undefined) {
              expect(matched).toEqual({
                ...expectedOpt,
                label: formatLunarMonthLabelVi(expectedOpt.month, expectedOpt.isLeapMonth),
              });
              expect(Object.isFrozen(matched)).toBe(true);
              expect(Object.isFrozen(matched.solarStart)).toBe(true);
              expect(Object.isFrozen(matched.solarEnd)).toBe(true);
            }
          }
        }

        if (typeof item.expected.allMonthsBefore11Coverage === "string") {
          const before11 = options.filter((opt) => opt.month < 11);
          expect(before11.length).toBeGreaterThanOrEqual(10);
          for (const opt of before11) {
            expect(opt.rangeCoverage, `${item.id} month ${opt.month}`).toBe(
              item.expected.allMonthsBefore11Coverage,
            );
          }
        }
      }
    });
  });

  describe("C03 Golden Fixtures — Nhóm C (lunar-vn-vs-cn.json)", () => {
    const cases = loadCases(lunarVnVsCnRaw);

    it("passes 100% of VN vs CN lunarToSolar cases (1985 Tết, 1984 no leap-10, 2007 Tết)", () => {
      const l2sCases = cases.filter((c) => c.operation === "lunarToSolar");
      expect(l2sCases).toHaveLength(3);

      for (const item of l2sCases) {
        assertLunarToSolarFixtureCase(item);
      }

      const opts1984 = getLunarMonthOptions(1984);
      expect(opts1984.ok).toBe(true);
      if (opts1984.ok) {
        expect(opts1984.data).toHaveLength(12);
        expect(opts1984.data.some((m) => m.isLeapMonth)).toBe(false);
      }

      const opts1985 = getLunarMonthOptions(1985);
      expect(opts1985.ok).toBe(true);
      if (opts1985.ok) {
        expect(opts1985.data).toHaveLength(13);
        const m2Idx = opts1985.data.findIndex((m) => m.month === 2 && !m.isLeapMonth);
        expect(m2Idx).toBe(1);
        const leapM2 = opts1985.data[m2Idx + 1];
        expect(leapM2?.month).toBe(2);
        expect(leapM2?.isLeapMonth).toBe(true);
        expect(leapM2?.label).toBe("Tháng 2 nhuận");
      }
    });
  });

  describe("C03 Golden Fixtures — Nhóm E (lunar-leap-months.json)", () => {
    const cases = loadCases(lunarLeapMonthsRaw);

    it("passes 100% of all 42 lunarToSolar cases (2033-11 nhuận, 16 leap years, INVALID_LEAP_MONTH, INVALID_LUNAR_DAY)", () => {
      const l2sCases = cases.filter((c) => c.operation === "lunarToSolar");
      expect(l2sCases).toHaveLength(42);

      for (const item of l2sCases) {
        assertLunarToSolarFixtureCase(item);
      }
    });

    it("distinguishes regular vs leap month (different SolarDates separated by 29 or 30 days) for all 16 leap year pairs", () => {
      const regCases = cases.filter(
        (c) => c.operation === "lunarToSolar" && c.id.endsWith("-REG") && c.expected.ok === true,
      );
      expect(regCases).toHaveLength(16);

      for (const regCase of regCases) {
        const leapId = regCase.id.replace(/-REG$/, "-LEAP");
        const leapCase = cases.find((c) => c.id === leapId);
        expect(leapCase, `missing pair ${leapId}`).toBeDefined();
        if (leapCase === undefined) {
          continue;
        }

        const regRes = lunarToSolar(regCase.input);
        const leapRes = lunarToSolar(leapCase.input);
        expect(regRes.ok, regCase.id).toBe(true);
        expect(leapRes.ok, leapId).toBe(true);

        if (regRes.ok && leapRes.ok) {
          expect(regRes.data).not.toEqual(leapRes.data);
          const diffDays = solarToJdn(leapRes.data) - solarToJdn(regRes.data);
          expect([29, 30], `${regCase.id} -> ${leapId} span`).toContain(diffDays);
        }
      }
    });
  });

  describe("Exhaustive Property Tests P1–P4 across 1901–2100 (73,049 days & 201 lunar years)", () => {
    const minSolarJdn = solarToJdn({ year: 1901, month: 1, day: 1 });
    const maxSolarJdn = solarToJdn({ year: 2100, month: 12, day: 31 });

    it("P1: lunarToSolar(solarToLunar(s)) === s for all 73,049 days in 1901-01-01..2100-12-31", () => {
      const totalDays = maxSolarJdn - minSolarJdn + 1;
      expect(totalDays).toBe(73049);

      for (let jdn = minSolarJdn; jdn <= maxSolarJdn; jdn += 1) {
        const solar = jdnToSolar(jdn);
        const lunarRes = solarToLunar(solar);
        if (!lunarRes.ok) {
          throw new Error(
            `solarToLunar failed at ${solar.year}-${solar.month}-${solar.day}: ${lunarRes.code}`,
          );
        }

        const backRes = lunarToSolar(lunarRes.data);
        if (!backRes.ok) {
          throw new Error(
            `lunarToSolar failed for ${JSON.stringify(lunarRes.data)}: ${backRes.code}`,
          );
        }

        if (
          backRes.data.year !== solar.year ||
          backRes.data.month !== solar.month ||
          backRes.data.day !== solar.day
        ) {
          throw new Error(
            `P1 round-trip mismatch at ${JSON.stringify(solar)} -> ${JSON.stringify(lunarRes.data)} -> ${JSON.stringify(backRes.data)}`,
          );
        }
      }
    }, 30_000);

    it("P2: solarToLunar(lunarToSolar(l)) === l for every valid day across lunar years 1900..2100 (exact 73,049 bijection + boundary OOR)", () => {
      let inRangeDayCount = 0;
      let outOfRangeDayCount = 0;

      for (let lunarYear = 1900; lunarYear <= 2100; lunarYear += 1) {
        const optsRes = getLunarMonthOptions(lunarYear);
        if (!optsRes.ok) {
          throw new Error(`getLunarMonthOptions(${lunarYear}) failed: ${optsRes.code}`);
        }

        for (const opt of optsRes.data) {
          const monthStartJdn = solarToJdn(opt.solarStart);
          let monthInRangeDays = 0;

          for (let day = 1; day <= opt.daysInMonth; day += 1) {
            const lunar: LunarDate = {
              year: lunarYear,
              month: opt.month,
              day,
              isLeapMonth: opt.isLeapMonth,
            };
            const expectedJdn = monthStartJdn + (day - 1);
            const expectedSolar = jdnToSolar(expectedJdn);
            const isInRange = expectedJdn >= minSolarJdn && expectedJdn <= maxSolarJdn;

            if (isInRange) {
              inRangeDayCount += 1;
              monthInRangeDays += 1;

              const solarRes = lunarToSolar(lunar);
              if (!solarRes.ok) {
                throw new Error(
                  `P2 lunarToSolar failed for ${JSON.stringify(lunar)}: ${solarRes.code}`,
                );
              }
              if (
                solarRes.data.year !== expectedSolar.year ||
                solarRes.data.month !== expectedSolar.month ||
                solarRes.data.day !== expectedSolar.day
              ) {
                throw new Error(
                  `P2 solar mismatch for ${JSON.stringify(lunar)}: got ${JSON.stringify(solarRes.data)} expected ${JSON.stringify(expectedSolar)}`,
                );
              }

              const backLunarRes = solarToLunar(solarRes.data);
              if (!backLunarRes.ok) {
                throw new Error(
                  `P2 reverse solarToLunar failed for ${JSON.stringify(solarRes.data)}: ${backLunarRes.code}`,
                );
              }
              if (
                backLunarRes.data.year !== lunar.year ||
                backLunarRes.data.month !== lunar.month ||
                backLunarRes.data.day !== lunar.day ||
                backLunarRes.data.isLeapMonth !== lunar.isLeapMonth
              ) {
                throw new Error(
                  `P2 round-trip mismatch: ${JSON.stringify(lunar)} -> ${JSON.stringify(solarRes.data)} -> ${JSON.stringify(backLunarRes.data)}`,
                );
              }
            } else {
              outOfRangeDayCount += 1;

              const boundedRes = lunarToSolar(lunar);
              if (boundedRes.ok || boundedRes.code !== "OUT_OF_SUPPORTED_RANGE") {
                throw new Error(
                  `P2 expected OUT_OF_SUPPORTED_RANGE for ${JSON.stringify(lunar)}, got ${JSON.stringify(boundedRes)}`,
                );
              }

              const valRes = validateLunarDate(lunar);
              if (valRes.ok || valRes.code !== "OUT_OF_SUPPORTED_RANGE") {
                throw new Error(
                  `P2 validateLunarDate expected OUT_OF_SUPPORTED_RANGE for ${JSON.stringify(lunar)}, got ${JSON.stringify(valRes)}`,
                );
              }

              const unboundedRes = lunarToSolarUnbounded(lunar);
              if (!unboundedRes.ok) {
                throw new Error(
                  `P2 lunarToSolarUnbounded failed for ${JSON.stringify(lunar)}: ${unboundedRes.code}`,
                );
              }
              const unboundedBack = solarToLunarUnbounded(unboundedRes.data);
              if (
                !unboundedBack.ok ||
                unboundedBack.data.year !== lunar.year ||
                unboundedBack.data.month !== lunar.month ||
                unboundedBack.data.day !== lunar.day ||
                unboundedBack.data.isLeapMonth !== lunar.isLeapMonth
              ) {
                throw new Error(`P2 unbounded round-trip failed for ${JSON.stringify(lunar)}`);
              }
            }
          }

          const expectedCoverage: RangeCoverage =
            monthInRangeDays === opt.daysInMonth
              ? "full-in-range"
              : monthInRangeDays === 0
                ? "out-of-range"
                : "partial-in-range";
          expect(opt.rangeCoverage, `${lunarYear}-${opt.month}L=${opt.isLeapMonth}`).toBe(
            expectedCoverage,
          );
        }
      }

      expect(inRangeDayCount).toBe(73049);
      expect(outOfRangeDayCount).toBeGreaterThan(300);
    }, 30_000);

    it("P3: getLunarMonthOptions invariants hold across all 201 lunar years (1900..2100)", () => {
      let leapYearCount = 0;
      let prevYearLastEndJdn: number | null = null;

      for (let lunarYear = 1900; lunarYear <= 2100; lunarYear += 1) {
        const res = getLunarMonthOptions(lunarYear);
        expect(res.ok, `year ${lunarYear}`).toBe(true);
        if (!res.ok) {
          continue;
        }

        const options = res.data;
        expect([12, 13], `year ${lunarYear} length`).toContain(options.length);
        expect(Object.isFrozen(options)).toBe(true);

        const leapMonths = options.filter((opt) => opt.isLeapMonth);
        expect(leapMonths.length, `year ${lunarYear} leap count`).toBe(
          options.length === 13 ? 1 : 0,
        );
        if (leapMonths.length === 1) {
          leapYearCount += 1;
        }

        let expectedRegularMonth = 1;
        let prevEndJdn: number | null = prevYearLastEndJdn;

        for (let i = 0; i < options.length; i += 1) {
          const opt = options[i] as Readonly<LunarMonthOption>;
          expect(opt.lunarYear).toBe(lunarYear);
          expect(opt.month).toBeGreaterThanOrEqual(1);
          expect(opt.month).toBeLessThanOrEqual(12);
          expect(opt.month).not.toBe(13);
          expect([29, 30]).toContain(opt.daysInMonth);
          expect(opt.label).toBe(formatLunarMonthLabelVi(opt.month, opt.isLeapMonth));

          const startJdn = solarToJdn(opt.solarStart);
          const endJdn = solarToJdn(opt.solarEnd);
          expect(endJdn - startJdn + 1).toBe(opt.daysInMonth);

          if (prevEndJdn !== null) {
            expect(startJdn, `contiguity at ${lunarYear}-${opt.month}`).toBe(prevEndJdn + 1);
          }

          if (opt.isLeapMonth) {
            const prevOpt = options[i - 1];
            expect(prevOpt, `leap month cannot be first in ${lunarYear}`).toBeDefined();
            if (prevOpt !== undefined) {
              expect(prevOpt.isLeapMonth).toBe(false);
              expect(opt.month).toBe(prevOpt.month);
            }
          } else {
            expect(opt.month).toBe(expectedRegularMonth);
            expectedRegularMonth += 1;
          }

          prevEndJdn = endJdn;
        }

        expect(expectedRegularMonth).toBe(13);
        prevYearLastEndJdn = prevEndJdn;
      }

      // In 201 lunar years (~19-year Metonic cycle => 7/19 * 201 ≈ 74 leap years)
      expect(leapYearCount).toBeGreaterThanOrEqual(70);
      expect(leapYearCount).toBeLessThanOrEqual(78);
    }, 30_000);

    it("P4: rejects day 30 in every 29-day month and rejects every non-existent leap month across 1900..2100", () => {
      let shortMonthCount = 0;
      let nonLeapSlotCount = 0;

      for (let lunarYear = 1900; lunarYear <= 2100; lunarYear += 1) {
        const optsRes = getLunarMonthOptions(lunarYear);
        expect(optsRes.ok).toBe(true);
        if (!optsRes.ok) {
          continue;
        }

        const leapMonthNumber = optsRes.data.find((o) => o.isLeapMonth)?.month ?? null;

        // Every 29-day month must reject day 30 with INVALID_LUNAR_DAY
        for (const opt of optsRes.data) {
          if (opt.daysInMonth === 29) {
            shortMonthCount += 1;
            const badDay30: LunarDate = {
              year: lunarYear,
              month: opt.month,
              day: 30,
              isLeapMonth: opt.isLeapMonth,
            };
            const conv = lunarToSolar(badDay30);
            const val = validateLunarDate(badDay30);
            expect(conv.ok, `${lunarYear}-${opt.month}L=${opt.isLeapMonth} day 30`).toBe(false);
            expect(val.ok).toBe(false);
            if (!conv.ok && !val.ok) {
              expect(conv.code).toBe("INVALID_LUNAR_DAY");
              expect(conv.field).toBe("day");
              expect(val.code).toBe("INVALID_LUNAR_DAY");
              expect(val.field).toBe("day");
            }
          }
        }

        // Every non-existent leap month must reject with INVALID_LEAP_MONTH
        for (let month = 1; month <= 12; month += 1) {
          if (month === leapMonthNumber) {
            continue;
          }
          nonLeapSlotCount += 1;
          const badLeap: LunarDate = {
            year: lunarYear,
            month,
            day: 1,
            isLeapMonth: true,
          };
          const conv = lunarToSolar(badLeap);
          const val = validateLunarDate(badLeap);
          expect(conv.ok, `${lunarYear}-${month} leap reject`).toBe(false);
          expect(val.ok).toBe(false);
          if (!conv.ok && !val.ok) {
            expect(conv.code).toBe("INVALID_LEAP_MONTH");
            expect(conv.field).toBe("isLeapMonth");
            expect(val.code).toBe("INVALID_LEAP_MONTH");
            expect(val.field).toBe("isLeapMonth");
          }
        }
      }

      expect(shortMonthCount).toBeGreaterThan(1000);
      expect(nonLeapSlotCount).toBeGreaterThan(2300);
    }, 30_000);
  });

  describe("strict validation, precedence, custom config, unbounded API & provider fault tolerance", () => {
    it("rejects month = 13, missing isLeapMonth, malformed shapes, and enforces shape precedence before OUT_OF_SUPPORTED_RANGE", () => {
      // month = 13 even for an out-of-range year -> INVALID_DATE (not OUT_OF_SUPPORTED_RANGE)
      const month13Oor = lunarToSolar({ year: 1800, month: 13, day: 1, isLeapMonth: false });
      expect(month13Oor.ok).toBe(false);
      if (!month13Oor.ok) {
        expect(month13Oor.code).toBe("INVALID_DATE");
        expect(month13Oor.field).toBe("month");
      }

      const month13InRange = validateLunarDate({
        year: 2033,
        month: 13,
        day: 1,
        isLeapMonth: false,
      });
      expect(month13InRange.ok).toBe(false);
      if (!month13InRange.ok) {
        expect(month13InRange.code).toBe("INVALID_DATE");
        expect(month13InRange.field).toBe("month");
      }

      // Missing isLeapMonth -> INVALID_LEAP_MONTH
      const missingLeap = lunarToSolar({ year: 2026, month: 1, day: 1 });
      expect(missingLeap.ok).toBe(false);
      if (!missingLeap.ok) {
        expect(missingLeap.code).toBe("INVALID_LEAP_MONTH");
        expect(missingLeap.field).toBe("isLeapMonth");
      }

      // Non-boolean isLeapMonth -> INVALID_LEAP_MONTH
      const stringLeap = validateLunarDate({ year: 2026, month: 1, day: 1, isLeapMonth: "0" });
      expect(stringLeap.ok).toBe(false);
      if (!stringLeap.ok) {
        expect(stringLeap.code).toBe("INVALID_LEAP_MONTH");
        expect(stringLeap.field).toBe("isLeapMonth");
      }

      // Day 0, Day 31, float day -> INVALID_LUNAR_DAY
      for (const badDay of [0, 31, 15.5, Number.NaN]) {
        const res = lunarToSolar({ year: 1800, month: 1, day: badDay, isLeapMonth: false });
        expect(res.ok).toBe(false);
        if (!res.ok) {
          expect(res.code).toBe("INVALID_LUNAR_DAY");
          expect(res.field).toBe("day");
        }
      }

      // Null / array / non-integer year -> INVALID_DATE
      for (const badInput of [
        null,
        undefined,
        [],
        "2026-01-01",
        { year: 2026.5, month: 1, day: 1, isLeapMonth: false },
      ]) {
        const res = lunarToSolar(badInput);
        expect(res.ok).toBe(false);
        if (!res.ok) {
          expect(res.code).toBe("INVALID_DATE");
        }
      }
    });

    it("validates getLunarMonthOptions input (non-integer & out-of-range lunarYear)", () => {
      for (const badYear of [Number.NaN, 2026.5, Number.POSITIVE_INFINITY]) {
        const res = getLunarMonthOptions(badYear);
        expect(res.ok).toBe(false);
        if (!res.ok) {
          expect(res.code).toBe("INVALID_DATE");
          expect(res.field).toBe("year");
        }
      }

      for (const oorYear of [1899, 2101]) {
        const res = getLunarMonthOptions(oorYear);
        expect(res.ok).toBe(false);
        if (!res.ok) {
          expect(res.code).toBe("OUT_OF_SUPPORTED_RANGE");
          expect(res.field).toBe("year");
        }
      }
    });

    it("respects custom CalendarConfig bounds for getLunarMonthOptions, validateLunarDate, and lunarToSolar", () => {
      const cfgRes = createCalendarConfig({ minSolarYear: 2025, maxSolarYear: 2026 });
      expect(cfgRes.ok).toBe(true);
      if (!cfgRes.ok) {
        return;
      }

      const cfg = cfgRes.data;

      // lunarYear 2023 is below minSolarYear - 1 (2024)
      const opt2023 = getLunarMonthOptions(2023, cfg);
      expect(opt2023.ok).toBe(false);
      if (!opt2023.ok) {
        expect(opt2023.code).toBe("OUT_OF_SUPPORTED_RANGE");
      }

      // lunarYear 2024 is allowed (minSolarYear - 1): month 12 starts 2024-12-31..2025-01-28 => partial-in-range
      const opt2024 = getLunarMonthOptions(2024, cfg);
      expect(opt2024.ok).toBe(true);
      if (opt2024.ok) {
        const m12 = opt2024.data.find((m) => m.month === 12 && !m.isLeapMonth);
        expect(m12?.rangeCoverage).toBe("partial-in-range");
        expect(m12?.solarStart).toEqual({ year: 2024, month: 12, day: 31 });
        expect(m12?.solarEnd).toEqual({ year: 2025, month: 1, day: 28 });

        const m1 = opt2024.data.find((m) => m.month === 1 && !m.isLeapMonth);
        expect(m1?.rangeCoverage).toBe("out-of-range");
      }

      // 2024-12-01 lunar = 2024-12-31 solar (< 2025-01-01) -> OUT_OF_SUPPORTED_RANGE
      const beforeMin = lunarToSolar({ year: 2024, month: 12, day: 1, isLeapMonth: false }, cfg);
      expect(beforeMin.ok).toBe(false);
      if (!beforeMin.ok) {
        expect(beforeMin.code).toBe("OUT_OF_SUPPORTED_RANGE");
      }

      // 2024-12-02 lunar = 2025-01-01 solar (exact minSolarYear-01-01) -> ok
      const atMin = lunarToSolar({ year: 2024, month: 12, day: 2, isLeapMonth: false }, cfg);
      expect(atMin).toEqual({ ok: true, data: { year: 2025, month: 1, day: 1 } });

      // 2026-01-01 lunar = 2026-02-17 solar -> ok
      const tet2026 = validateLunarDate({ year: 2026, month: 1, day: 1, isLeapMonth: false }, cfg);
      expect(tet2026).toEqual({
        ok: true,
        data: { year: 2026, month: 1, day: 1, isLeapMonth: false },
      });
    });

    it("supports internal ±2 buffer via lunarToSolarUnbounded while keeping strict lunar validation", () => {
      expect(lunarToSolarUnbounded({ year: 1900, month: 11, day: 10, isLeapMonth: false })).toEqual(
        {
          ok: true,
          data: { year: 1900, month: 12, day: 31 },
        },
      );

      expect(lunarToSolarUnbounded({ year: 2100, month: 12, day: 2, isLeapMonth: false })).toEqual({
        ok: true,
        data: { year: 2101, month: 1, day: 1 },
      });

      const badShape = lunarToSolarUnbounded({ year: 2026, month: 13, day: 1, isLeapMonth: false });
      expect(badShape.ok).toBe(false);
      if (!badShape.ok) {
        expect(badShape.code).toBe("INVALID_DATE");
      }

      const badLeap = lunarToSolarUnbounded({ year: 2026, month: 6, day: 1, isLeapMonth: true });
      expect(badLeap.ok).toBe(false);
      if (!badLeap.ok) {
        expect(badLeap.code).toBe("INVALID_LEAP_MONTH");
      }

      const badDay = lunarToSolarUnbounded({ year: 2025, month: 12, day: 30, isLeapMonth: false });
      expect(badDay.ok).toBe(false);
      if (!badDay.ok) {
        expect(badDay.code).toBe("INVALID_LUNAR_DAY");
      }
    });

    it("returns DATA_UNAVAILABLE when AstronomyProvider throws or returns invalid data", () => {
      const brokenProvider: AstronomyProvider = {
        providerId: "mock-broken-provider",
        findNewMoons: () => {
          throw new Error("ephemeris offline");
        },
        findMajorSolarTerms: () => {
          throw new Error("ephemeris offline");
        },
        getSunEclipticLongitude: () => 270,
      };

      const optsRes = getLunarMonthOptions(2026, DEFAULT_CALENDAR_CONFIG, brokenProvider);
      expect(optsRes.ok).toBe(false);
      if (!optsRes.ok) {
        expect(optsRes.code).toBe("DATA_UNAVAILABLE");
      }

      const valRes = validateLunarDate(
        { year: 2026, month: 1, day: 1, isLeapMonth: false },
        DEFAULT_CALENDAR_CONFIG,
        brokenProvider,
      );
      expect(valRes.ok).toBe(false);
      if (!valRes.ok) {
        expect(valRes.code).toBe("DATA_UNAVAILABLE");
      }

      const convRes = lunarToSolar(
        { year: 2026, month: 1, day: 1, isLeapMonth: false },
        DEFAULT_CALENDAR_CONFIG,
        brokenProvider,
      );
      expect(convRes.ok).toBe(false);
      if (!convRes.ok) {
        expect(convRes.code).toBe("DATA_UNAVAILABLE");
      }

      const unboundedRes = lunarToSolarUnbounded(
        { year: 2026, month: 1, day: 1, isLeapMonth: false },
        brokenProvider,
      );
      expect(unboundedRes.ok).toBe(false);
      if (!unboundedRes.ok) {
        expect(unboundedRes.code).toBe("DATA_UNAVAILABLE");
      }
    });
  });
});
